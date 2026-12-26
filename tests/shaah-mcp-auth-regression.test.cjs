const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..'),load=()=>import(path.join(root,'supabase/functions/shaah-mcp/auth.ts'));
const URL0='https://x.supabase.co/functions/v1/shaah-mcp',LINK='shm_'+'ab12'.repeat(12);
const jwt=claims=>['e30',Buffer.from(JSON.stringify(claims)).toString('base64url'),'sig'].join('.');
test('tells personal links and account tokens apart',async()=>{
 const {credentialOf:c}=await load(),t=jwt({client_id:'c'});
 assert.deepEqual(c(`${URL0}/${LINK}`,null),{kind:'link',token:LINK});
 assert.deepEqual(c(URL0,'Bearer '+LINK),{kind:'link',token:LINK});
 assert.deepEqual(c('http://edge/shaah-mcp','Bearer '+t),{kind:'oauth',token:t});
 assert.deepEqual(c(URL0,null),{kind:'none'});assert.deepEqual(c(URL0,'Bearer nope'),{kind:'none'});
 assert.deepEqual(c(URL0+'/shm_bad','Bearer '+t),{kind:'none'},'a broken link never becomes an account sign-in');
});
test('reads the OAuth client and rejects app sessions',async()=>{
 const {oauthClientOf:f}=await load();
 assert.equal(f(jwt({sub:'u',client_id:'abc'})),'abc');assert.equal(f(jwt({sub:'u',n:'ñ'})),null);assert.equal(f('a.b.c'),null);
});
test('metadata names the exact address and the 401 points to it',async()=>{
 const m=await load(),b='https://x.supabase.co',d=m.resourceMetadata(b);
 assert.equal(d.resource,URL0);assert.deepEqual(d.authorization_servers,[b+'/auth/v1']);assert.ok(!d.scopes_supported.includes('openid'));
 assert.match(m.challenge(b,false),/^Bearer scope="email", resource_metadata="https:\/\/x\.supabase\.co\/functions\/v1\/shaah-mcp\/oauth-protected-resource"$/);
 assert.match(m.challenge(b,true),/invalid_token/);
});
test('consent page uses the project and integrity hash of the app',()=>{
 const js=fs.readFileSync(path.join(root,'assets/connect-ai.js'),'utf8'),app=fs.readFileSync(path.join(root,'source/app.js'),'utf8');
 for(const re of [/SUPABASE_URL=["']([^"']+)/,/SUPABASE_KEY=["']([^"']+)/])assert.equal(js.match(re)[1],app.match(re)[1]);
 const sri=f=>fs.readFileSync(path.join(root,f),'utf8').match(/supabase-[\d.]+\.js" integrity="[^"]+"/)[0];assert.equal(sri('connect-ai.html'),sri('index.html'));
});
