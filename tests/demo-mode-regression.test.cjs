const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, html } = require('./helpers.cjs');

const demoSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'demo-mode.js'), 'utf8');

function storage() {
  const m = new Map();
  return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}

function runDemo(search, flagged = false) {
  const realLocal = storage(), realSession = storage();
  if (flagged) realSession.setItem('shaah_demo_mode', '1');
  const sdk = { createClient: () => 'real-client' };
  const window = { supabase: sdk, localStorage: realLocal, sessionStorage: realSession,
    location: { search, pathname: '/shaah/' }, document: null };
  window.window = window;
  const context = vm.createContext({ window, URLSearchParams, Map, JSON, Promise, Math, Date, Object, String, setTimeout,
    location: window.location, sessionStorage: realSession,
    document: { documentElement: { setAttribute() {} }, body: null, addEventListener() {} } });
  Object.defineProperty(context, 'localStorage', { configurable: true, get: () => window.localStorage });
  vm.runInContext(demoSource, context);
  return { window, sdk, realLocal, realSession, context };
}

test('demo mode does nothing without ?demo or the tab flag', () => {
  const { window, sdk, realSession } = runDemo('');
  assert.equal(window.supabase, sdk);
  assert.equal(realSession.getItem('shaah_demo_mode'), null);
});

test('?demo swaps in a local client and in-memory storage', async () => {
  const { window, sdk, realLocal, realSession } = runDemo('?demo');
  assert.notEqual(window.supabase, sdk);
  assert.equal(realSession.getItem('shaah_demo_mode'), '1');
  assert.notEqual(window.localStorage, realLocal);
  window.localStorage.setItem('x', '1');
  assert.equal(realLocal.map.size, 0, 'nothing reaches the real localStorage');
  const client = window.supabase.createClient();
  const { data } = await client.auth.getSession();
  assert.equal(data.session.user.id, 'demo-user');
});

test('the tab flag keeps the demo after the app removes ?demo from the URL', () => {
  const { window, sdk } = runDemo('', true);
  assert.notEqual(window.supabase, sdk);
});

test('demo history is generated from the app defaults and stays in memory', async () => {
  const app = loadApp(undefined, { now: '2026-12-20T12:00:00Z' });
  const { window, context } = runDemo('?demo');
  const client = window.supabase.createClient();
  // The client reads the app's own globals lazily, as it does in the browser.
  for (const name of ['starterBuild', 'todayKey', 'dayShift']) context[name] = app.run(name);
  {
    const { data, count } = await client.from('day_logs').select('*', { count: 'exact' }).eq('user_id', 'demo-user').order('date').range(0, 499);
    assert.ok(count > 100, 'months of history');
    const settings = data.find(r => r.date === 'settings');
    assert.ok(settings.data._cfg.people.length >= 3);
    assert.equal(settings.data._cfg.starter.template, 'full', 'same plan a new account gets');
    const days = data.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date));
    assert.ok(days.some(r => Object.keys(r.data._checks).length > 4));
    assert.ok(days.every(r => r.user_id === 'demo-user'));
    const again = await client.from('day_logs').select('*').eq('user_id', 'demo-user').eq('date', days[5].date);
    assert.deepEqual(again.data[0], days[5], 'stable data within a session');
    await client.from('day_logs').upsert({ user_id: 'demo-user', date: days[5].date, data: { _checks: {} } });
    const edited = await client.from('day_logs').select('*').eq('date', days[5].date);
    assert.deepEqual(edited.data[0].data, { _checks: {} }, 'edits stay in memory');
  }
});

test('the page loads the demo script after the SDK and before the app, with SRI', () => {
  const sdk = html.indexOf('supabase-2.118.0.js'), demo = html.indexOf('demo-mode.js?v='), app = html.indexOf('data-shaah-app');
  assert.ok(sdk > 0 && demo > sdk && app > demo);
  assert.match(html, /demo-mode\.js\?v=[a-f0-9]{16}" integrity="sha384-/);
});
