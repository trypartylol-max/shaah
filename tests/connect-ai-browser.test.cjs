const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const {chromium}=require('playwright');const {openApp}=require('./browser-helpers.cjs');
const ADDRESS='https://llpyxktcfubhmthqujpa.supabase.co/functions/v1/shaah-mcp',root=path.join(__dirname,'..'),ID='auth_request_1234567890';
// ── Settings ──
async function open(t,opts={}){
 const p=await openApp(t,undefined,{width:390,height:844},{stayOnToday:true});
 await p.evaluate(o=>{window.__ai=[];window.__copied=[];const rpc=sb.rpc.bind(sb);
  sb.rpc=async(name,args)=>{if(!name.startsWith('shaah_mcp_'))return rpc(name,args);window.__ai.push(name);return{data:1,error:null}};
  sb.auth.oauth={listGrants:async()=>o.grantsError?{data:null,error:{status:500}}:{data:[{client:{id:'c1',name:'Claude'}},{client:{id:'c2',name:'X'}}],error:null},revokeGrant:async a=>{window.__ai.push(a.clientId);return{data:{},error:null}}};
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{if(window.__noClipboard)throw Error('no');window.__copied.push(v)}}});
  openSettings();secOpen={ai:true};render()},opts);
 return p;
}
test('shows and copies the same public address, with no secret and no request',async t=>{
 const p=await open(t);assert.equal(await p.locator('[data-ai-link]').innerText(),ADDRESS);
 assert.match(await p.locator('.ai-setting').innerText(),/read and change your days/);
 await p.locator('.ai-main').click();await p.waitForFunction(()=>window.__copied.length===1);
 assert.deepEqual(await p.evaluate(()=>window.__copied),[ADDRESS]);assert.deepEqual(await p.evaluate(()=>window.__ai),[]);
 const a=p.locator('.ai-steps a');assert.equal(await a.getAttribute('href'),'https://claude.ai/customize/connectors');assert.match(await a.getAttribute('rel'),/noreferrer/);
 await p.evaluate(()=>{window.__noClipboard=true});await p.locator('.ai-main').click();await p.locator('.ai-status.is-error').waitFor();
});
test('disconnecting asks first, then removes old links and every allowed AI',async t=>{
 const p=await open(t);await p.evaluate(()=>{window.confirm=()=>false});await p.locator('.ai-revoke').click();assert.deepEqual(await p.evaluate(()=>window.__ai),[]);
 await p.evaluate(()=>{window.confirm=()=>true});await p.locator('.ai-revoke').click();
 await p.waitForFunction(()=>/No AI has access/.test(document.querySelector('.ai-status').textContent));
 assert.deepEqual(await p.evaluate(()=>window.__ai),['shaah_mcp_revoke_links','c1','c2']);
});
test('never claims success when an AI could not be disconnected',async t=>{
 const p=await open(t,{grantsError:true});await p.evaluate(()=>{window.confirm=()=>true});await p.locator('.ai-revoke').click();
 await p.locator('.ai-status.is-error').waitFor();assert.doesNotMatch(await p.locator('.ai-status').innerText(),/No AI has access/);
});
test('every OAuth method the app calls exists in the real Supabase SDK',()=>{
 const sdk=fs.readFileSync(path.join(root,'assets/supabase-2.118.0.js'),'utf8'),api=sdk.match(/this\.oauth=\{(getAuthorizationDetails:[^}]*)\}/)[1];
 const code=['source/app.js','assets/connect-ai.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
 const used=new Set([...code.matchAll(/auth\.oauth\.(\w+)/g)].map(m=>m[1]));assert.ok(used.has('listGrants')&&used.has('revokeGrant'));
 for(const name of used)assert.match(api,new RegExp('\\b'+name+':'),name);
});
test('is not offered in the demo',async t=>{
 const p=await open(t);assert.equal(await p.evaluate(()=>{const u=USER;USER={...u,id:AI_DEMO_USER};const v=aiAvailable();USER=u;return v}),false);
});
test('a pending connection resumes once after signing in, and only while fresh',async t=>{
 const p=await open(t);
 assert.deepEqual(await p.evaluate(id=>{const k='shaah_connect_ai',set=v=>sessionStorage.setItem(k,JSON.stringify(v)),r=[];
  set({id,at:Date.now()-11*60000});r.push(connectAiResume(USER));set({id:'../x?y=1',at:Date.now()});r.push(connectAiResume(USER));
  r.push(connectAiResume(USER));set({id,at:Date.now()});r.push(connectAiResume(null),sessionStorage.getItem(k)!==null);return r},ID),[false,false,false,false,true]);
 await p.route('**/connect-ai.html*',r=>r.fulfill({contentType:'text/html',body:'ok'}));
 await p.evaluate(()=>{connectAiResume(USER)});await p.waitForURL('**/connect-ai.html?authorization_id='+ID);
});
// ── Consent page: the real files and CSP; only the SDK is replaced ──
let browser;
async function consent(t,mock={},query='?authorization_id='+ID,locale='en-US'){
 browser??=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const c=await browser.newContext({viewport:{width:390,height:844},locale});t.after(()=>c.close());const visited=[];
 const sdk=`window.__calls=[];const m=${JSON.stringify(mock)};window.supabase={createClient:(u,k,o)=>({auth:{getSession:async()=>({data:{session:m.signedOut?null:{}}}),oauth:{
  getAuthorizationDetails:async id=>m.details??{data:{authorization_id:id,redirect_uri:m.redirect??'https://claude.ai/api/mcp/auth_callback',client:{name:m.name??'Claude'},user:{email:'a@example.com'}},error:null},
  approveAuthorization:async(id,o)=>{window.__calls.push(['allow',id,o]);return m.reply??{data:{redirect_url:'https://claude.ai/api/mcp/auth_callback?code=1'},error:null}},
  denyAuthorization:async(id,o)=>{window.__calls.push(['deny',id,o]);return{data:{redirect_url:'https://claude.ai/api/mcp/auth_callback?error=access_denied'},error:null}}}}})};`;
 await c.route('**/*',r=>{const u=new URL(r.request().url());
  if(u.origin!=='https://shaah.test'){visited.push(u.href);return r.fulfill({contentType:'text/html',body:'arrived'});}
  if(u.pathname.startsWith('/assets/supabase-'))return r.fulfill({contentType:'application/javascript',body:sdk});
  if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'app'});
  let body=fs.readFileSync(path.join(root,u.pathname),'utf8');if(u.pathname.endsWith('.html'))body=body.replace(/ integrity="[^"]+"/,'');
  return r.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body});});
 const p=await c.newPage();p.visited=visited;await p.goto('https://shaah.test/connect-ai.html'+query);return p;
}
test.after(()=>browser?.close());
test('asks before connecting, shows account and destination, and returns to the AI',async t=>{
 const p=await consent(t);await p.getByRole('button',{name:'Allow',exact:true}).waitFor();const text=await p.locator('main').innerText();
 assert.match(text,/Allow Claude to use your SHAAH/);assert.match(text,/a@example\.com/);assert.match(text,/claude\.ai/);assert.equal(await p.locator('.warn').count(),0);assert.equal(p.visited.length,0,'nothing leaves before Allow');
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 await p.getByRole('button',{name:'Allow',exact:true}).click();await p.waitForURL('https://claude.ai/**');assert.match(p.url(),/code=1$/);
});
test('refusing returns without access',async t=>{
 const p=await consent(t);await p.getByRole('button',{name:'Don’t allow'}).click();await p.waitForURL('https://claude.ai/**');assert.match(p.url(),/access_denied/);
});
test('warns about unknown destinations and treats the AI name as text',async t=>{
 const p=await consent(t,{name:'<img src=x onerror=alert(1)>Claude',redirect:'https://claude.ai.evil.example/cb'});await p.locator('.warn').waitFor();
 assert.equal(await p.locator('img').count(),0);assert.match(await p.locator('.facts').innerText(),/claude\.ai\.evil\.example/);
 const l=await consent(t,{redirect:'http://localhost:3118/callback'});assert.match(await l.locator('.warn').innerText(),/this device/);
});
test('never sends the code to an unsafe address',async t=>{
 for(const redirect of ['javascript:alert(1)','http://claude.ai/cb','https://claude.ai@evil.example/cb']){
  const p=await consent(t,{redirect});await p.getByText('It didn’t work').waitFor();assert.equal(await p.getByRole('button',{name:'Allow',exact:true}).count(),0);}
 const p=await consent(t,{reply:{data:{redirect_url:'http://evil.example/?code=1'},error:null}});await p.getByRole('button',{name:'Allow',exact:true}).click();await p.getByText('It didn’t work').waitFor();assert.equal(p.visited.length,0);
});
test('signed out: keeps the request and goes to the app to sign in (Spanish)',async t=>{
 const p=await consent(t,{signedOut:true},undefined,'es-ES');await p.getByRole('link',{name:'Entrar en SHAAH'}).click();await p.waitForURL('https://shaah.test/');
 assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('shaah_connect_ai')).id),ID);
});
test('expired, missing and already allowed requests',async t=>{
 const a=await consent(t,{details:{data:null,error:{status:404}}});await a.getByText('has expired').waitFor();
 const b=await consent(t,{},'');await b.getByText('has expired').waitFor();
 const c=await consent(t,{details:{data:{redirect_url:'https://claude.ai/api/mcp/auth_callback?code=2'},error:null}});await c.waitForURL('https://claude.ai/**');
});
