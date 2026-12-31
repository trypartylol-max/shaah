const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadApp,fixture,serverRows}=require('./helpers.cjs');
const {syncBackend}=require('./sync-backend.cjs');
const settle=()=>new Promise(r=>setImmediate(r));
function device(remoteBak){
  const data=fixture(),rows=serverRows(data).map(r=>({...r,user_id:'synthetic-A'}));
  rows.push({user_id:'synthetic-A',date:'cfgbak',data:{_bak:remoteBak}});
  const server=syncBackend(rows),app=loadApp(data,{client:server.clientFor('synthetic-A')});
  app.run("USER={id:'synthetic-A'};runShaahSocialCoreMigration=()=>false;");
  return {app,server};
}
test('account load skips the backup row and fetches it apart when this device has none',async()=>{
  const remote=[{t:'2026-01-02T00:00:00.000Z',cfg:'{"remote":1}'}];
  const {app,server}=device(remote),selects=[];
  server.beforeSelect=({filters})=>{selects.push(filters);};
  await app.run('loadAll()');await settle();await settle();
  const account=selects.find(f=>f.some(([k,v,op])=>k==='date'&&v==='cfgbak'&&op==='neq'));
  assert.ok(account,'the account read excludes cfgbak');
  assert.ok(selects.some(f=>f.some(([k,v,op])=>k==='date'&&v==='cfgbak'&&!op)),'backups are read on their own');
  assert.ok(app.read('_bak').some(b=>b.cfg==='{"remote":1}'),'remote backups are merged on a new device');
});
test('uploading a backup keeps the versions another device saved',async()=>{
  const {app,server}=device([]);
  await app.run('loadAll()');await settle();
  server.rows.find(r=>r.date==='cfgbak').data._bak=[{t:'2026-01-03T00:00:00.000Z',cfg:'{"other":1}'}];
  app.run('navigator.onLine=true;bakBefore({changed:true});');
  const timer=[...app.timers.values()].find(t=>t.ms===2000);assert.ok(timer,'upload scheduled');
  timer.fn();for(let i=0;i<5;i++)await settle();
  const saved=server.rows.find(r=>r.date==='cfgbak').data._bak.map(b=>b.cfg);
  assert.ok(saved.includes('{"other":1}'),'other device backup kept');
  assert.ok(saved.includes('{"changed":true}'),'new backup uploaded');
});
