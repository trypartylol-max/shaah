const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadApp,fixture,serverRows}=require('./helpers.cjs');
const {syncBackend}=require('./sync-backend.cjs');
const owner='synthetic-A';
function device(){
 const data=fixture(),server=syncBackend(serverRows(data).map(r=>({...r,user_id:owner})));
 const app=loadApp(data,{client:server.clientFor(owner)});
 app.run("USER={id:'synthetic-A'};_cfgReady=true;selectOfflineOwner();runShaahSocialCoreMigration=()=>false;");
 return {app,server};
}
test('Work extra is saved with the day, counts in the pay period and does not change the score',async()=>{
 const {app,server}=device(),day=app.read('todayKey()');
 const before=app.read('calcScore(todayKey()).score'),week=app.read('workWeeklyCash(todayKey()).total');
 app.run("setWorkCash(todayKey(),'200')");
 assert.equal(app.read('getWorkCash(todayKey())'),200);
 assert.equal(app.read('calcScore(todayKey()).score'),before);
 assert.equal(app.read('workWeeklyCash(todayKey()).total'),week+200);
 await app.timers.get(app.run('_pending[todayKey()].timer')).fn();
 assert.equal(server.rows.find(r=>r.user_id===owner&&r.date===day).data._workCash,200);
 // Clearing removes the field instead of storing 0.
 app.run("setWorkCash(todayKey(),'')");
 assert.equal(app.read('getWorkCash(todayKey())'),0);
 assert.equal(app.read("queueOfflineDay(todayKey()).data?._workCash??null"),null);
});
test('incoming rows read _workCash and reject invalid values',()=>{
 const {app}=device();
 assert.deepEqual(app.read('workCashField(150)'),{workCash:150});
 for(const bad of ['-5','0','"abc"','1e9'])assert.deepEqual(app.read(`workCashField(${bad})`),{});
 app.run("rowToState({date:'2026-01-05',data:{_checks:{},_workCash:300}})");
 assert.equal(app.read("getWorkCash('2026-01-05')"),300);
});
