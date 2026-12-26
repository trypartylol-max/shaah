const {test}=require('node:test');const assert=require('node:assert/strict');const {openApp}=require('./browser-helpers.cjs');
const TOKEN='shm_'+'ab12'.repeat(12);
async function open(t,reply={data:TOKEN,error:null}){
 const p=await openApp(t,undefined,{width:390,height:844},{stayOnToday:true});
 await p.evaluate(r=>{window.__ai=[];window.__copied=[];window.__reply=r;const rpc=sb.rpc.bind(sb);
  sb.rpc=async(name,args)=>{if(!name.startsWith('shaah_mcp_'))return rpc(name,args);window.__ai.push([name,args]);return name==='shaah_mcp_revoke_links'?{data:1,error:null}:window.__reply};
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{if(window.__noClipboard)throw Error('no');window.__copied.push(v)}}});
  openSettings();secOpen={ai:true};render()},reply);
 return p;
}
test('creates one link, hides most of it, copies it whole and never stores it',async t=>{
 const p=await open(t);assert.deepEqual(await p.evaluate(()=>window.__ai),[],'nothing is created on open');
 assert.match(await p.locator('.ai-setting').innerText(),/read and change your days/,'says what the AI can do before creating');
 await p.locator('.ai-setting .ai-main').click();await p.locator('[data-ai-link]').waitFor();
 assert.deepEqual(await p.evaluate(()=>window.__ai),[['shaah_mcp_create_link',{p_label:'Claude'}]]);
 assert.ok(!(await p.content()).includes(TOKEN),'full token is not in the page');
 await p.locator('.ai-setting .ai-main').click();
 await p.waitForFunction(()=>window.__copied.length===1);
 const [link]=await p.evaluate(()=>window.__copied);assert.equal(link,'https://llpyxktcfubhmthqujpa.supabase.co/functions/v1/shaah-mcp/'+TOKEN);
 assert.ok(!(await p.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}))).includes('shm_'),'not stored on the device');
 const a=p.locator('.ai-steps a');assert.equal(await a.getAttribute('href'),'https://claude.ai/customize/connectors');assert.match(await a.getAttribute('rel'),/noreferrer/);
 await p.evaluate(()=>{closeSettings();openSettings();secOpen={ai:true};render()});assert.equal(await p.locator('[data-ai-link]').count(),0,'dropped when Settings closes');
});
test('shows the whole link only when copying fails',async t=>{
 const p=await open(t);await p.locator('.ai-main').click();await p.locator('[data-ai-link]').waitFor();
 await p.evaluate(()=>{window.__noClipboard=true});await p.locator('.ai-main').click();await p.locator('.ai-status.is-error').waitFor();
 assert.ok((await p.locator('[data-ai-link]').innerText()).endsWith(TOKEN));
});
test('explains the five-link limit and a bad reply',async t=>{
 const p=await open(t,{data:null,error:{code:'54000'}});await p.locator('.ai-main').click();await p.locator('.ai-status.is-error').waitFor();
 assert.match(await p.locator('.ai-status').innerText(),/5 links/);
 await p.evaluate(()=>{window.__reply={data:'nope',error:null}});await p.locator('.ai-main').click();
 await p.waitForFunction(()=>/didn't work/.test(document.querySelector('.ai-status').textContent));assert.equal(await p.locator('[data-ai-link]').count(),0);
});
test('disconnecting asks first and removes the shown link',async t=>{
 const p=await open(t);await p.locator('.ai-main').click();await p.locator('[data-ai-link]').waitFor();
 await p.evaluate(()=>{window.confirm=()=>false});await p.locator('.ai-revoke').click();assert.equal(await p.evaluate(()=>window.__ai.length),1);
 await p.evaluate(()=>{window.confirm=()=>true});await p.locator('.ai-revoke').click();
 await p.waitForFunction(()=>/No AI has access/.test(document.querySelector('.ai-status').textContent));
 assert.equal(await p.locator('[data-ai-link]').count(),0);assert.equal((await p.evaluate(()=>window.__ai.at(-1)))[0],'shaah_mcp_revoke_links');
});
test('a link that arrives after closing Settings or changing account is discarded',async t=>{
 const p=await open(t);
 const left=await p.evaluate(async()=>{let go;const old=sb.rpc;sb.rpc=()=>new Promise(r=>go=r);const w=aiCreate();closeSettings();go(window.__reply);await w;sb.rpc=old;return _ai.link});
 assert.equal(left,'');
});
test('is not offered in the demo',async t=>{
 const p=await open(t);assert.equal(await p.evaluate(()=>{const u=USER;USER={...u,id:AI_DEMO_USER};const v=aiAvailable();USER=u;return v}),false);
});
