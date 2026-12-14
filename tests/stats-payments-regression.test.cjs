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
test('Stats › Payments lists pay periods newest first with the same totals as This payment',()=>{
 const {app}=device();
 // 2026-10-16 is "today" in the fixture: current period is 16–22; the previous ones are 8–15 and 1–7.
 app.run("setWorkCash('2026-10-16','120');setWorkCash('2026-10-09','300');setWorkCash('2026-10-02','50')");
 const rows=app.read('statsPayRows(12)');
 assert.deepEqual(rows.slice(0,3).map(r=>[r.from,r.to,r.current]),[['2026-10-16','2026-10-22',true],['2026-10-08','2026-10-15',false],['2026-10-01','2026-10-07',false]]);
 assert.equal(rows[0].total,app.read("wgCashTotals('2026-10-16').total"));
 assert.equal(rows[1].total,app.read("wgCashTotals('2026-10-09').total"));
 assert.ok(rows[1].ex>=300&&rows[1].worked>=1);
 // The 23–end period is paid two days after it closes, in the next month.
 assert.equal(app.read("wgPayDay('2026-09-25')"),'2026-10-02');
 assert.equal(app.read("statsPayRows(12).at(-1).total>0"),true);
 const html=app.read('statsPayHistory()');
 assert.match(html,/stats-pay-row is-current/);
 assert.match(html,/data-stats-bar="pay-2026-10-08"/);
});
