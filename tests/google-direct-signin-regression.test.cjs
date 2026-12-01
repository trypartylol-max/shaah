// Google sign-in straight to Google (id_token) and handed to Supabase: synthetic client, no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadApp } = require('./helpers.cjs');

function harness() {
  const calls = [];
  const client = {
    auth: {
      onAuthStateChange() {},
      signInWithIdToken: async args => { calls.push(args); return { data: {}, error: null }; },
      signInWithOAuth: async () => { calls.push('oauth'); return { error: null }; }
    },
    from: () => ({ upsert: () => Promise.resolve({ error: null }) })
  };
  const app = loadApp(undefined, { client });
  app.run(`location={origin:'https://trypartylol-max.github.io',pathname:'/shaah/index.html',assign(u){globalThis.__assigned=u;}};`);
  return { app, calls };
}

test('signIn sends the browser to Google with a hashed nonce and our own page as redirect', async () => {
  const { app, calls } = harness();
  await app.run('signIn()');
  const url = new URL(app.read('globalThis.__assigned'));
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('redirect_uri'), 'https://trypartylol-max.github.io/shaah/');
  assert.equal(url.searchParams.get('response_type'), 'id_token');
  assert.match(url.searchParams.get('client_id'), /\.apps\.googleusercontent\.com$/);
  const pending = JSON.parse(app.values.get('shaah:google-direct:v1'));
  assert.equal(url.searchParams.get('state'), pending.state);
  assert.equal(url.searchParams.get('nonce'), crypto.createHash('sha256').update(pending.nonce).digest('hex'));
  assert.deepEqual(calls, []);
});

test('the returned id_token goes to Supabase with the raw nonce, once', async () => {
  const { app, calls } = harness();
  await app.run('signIn()');
  const pending = JSON.parse(app.values.get('shaah:google-direct:v1'));
  const err = await app.run(`finishGoogleDirect(new URLSearchParams('id_token=tok&state=${pending.state}'))`);
  assert.equal(err, null);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{ provider: 'google', token: 'tok', nonce: pending.nonce }]);
  assert.equal(app.values.has('shaah:google-direct:v1'), false);
});

test('a token with the wrong state is refused and never reaches Supabase', async () => {
  const { app, calls } = harness();
  await app.run('signIn()');
  const err = await app.run(`finishGoogleDirect(new URLSearchParams('id_token=tok&state=forged'))`);
  assert.match(err, /expired/);
  assert.deepEqual(calls, []);
});

test('an origin without a registered redirect URI keeps the Supabase flow', async () => {
  const { app, calls } = harness();
  app.run(`location={origin:'http://127.0.0.1:8080',pathname:'/',assign(u){globalThis.__assigned=u;}};`);
  await app.run('signIn()');
  assert.equal(app.read('globalThis.__assigned===undefined'), true);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), ['oauth']);
});
