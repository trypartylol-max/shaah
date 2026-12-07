const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openApp}=require('./browser-helpers.cjs');
const {loadApp}=require('./helpers.cjs');
async function open(t){
 const a=loadApp();a.run("CFG=upgradeShaahSocialCoreConfig(CFG,'2026-10-16','regression-user').config");
 const p=await openApp(t,{config:a.read('CFG'),days:a.read('_state')});
 await p.clock.setFixedTime(new Date('2026-10-19T12:00:00Z'));
 await p.locator('.nav-btn[data-tab="today"]').click();
 await p.evaluate(()=>{todayRoutinesOpen=true;render();});
 return p;
}
test('long press on the Work card edits the day\'s Work extra without advancing milestones',async t=>{
 const p=await open(t),card=p.locator('.wg-card:visible'),box=await card.boundingBox();
 const before=await p.evaluate(()=>getChecked(todayKey()).work??null);
 await p.mouse.move(box.x+40,box.y+40);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();
 assert.equal(await p.locator('#wg-cash-dialog[open]').count(),1);
 assert.equal(await p.evaluate(()=>getChecked(todayKey()).work??null),before);
 await p.locator('#wg-cash-dialog input').fill('150');await p.locator('#wg-cash-dialog button').click();
 assert.equal(await p.evaluate(()=>getWorkCash(todayKey())),150);
 assert.equal(await p.locator('#wg-cash-dialog').count(),0);
});
test('This payment lists the pay period; Tab and Enter move between days and the total updates in place',async t=>{
 const p=await open(t);
 await p.locator('.wg-weekly:visible').click();
 const d=p.locator('#wg-cash-dialog[open]');
 assert.equal(await d.locator('.wg-cash-row[data-day]').count(),4); // 16..19
 assert.equal(await p.evaluate(()=>document.activeElement.classList.contains('wg-cash-card')),true); // sin teclado al abrir
 const ins=d.locator('input');
 await ins.nth(0).fill('90');await p.keyboard.press('Tab');
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#wg-cash-dialog input')].indexOf(document.activeElement)),1);
 await ins.nth(1).fill('20');await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#wg-cash-dialog input')].indexOf(document.activeElement)),2);
 assert.match(await d.locator('#wg-cash-total strong').innerText(),/110/);
 await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>getWorkCash('2026-10-16')+getWorkCash('2026-10-17')),110);
});
