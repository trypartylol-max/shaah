const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openApp}=require('./browser-helpers.cjs');
const {loadApp}=require('./helpers.cjs');
async function open(t){
 const a=loadApp();a.run("CFG=upgradeShaahSocialCoreConfig(CFG,'2026-10-16','regression-user').config");
 const p=await openApp(t,{config:a.read('CFG'),days:a.read('_state')},undefined,{reducedMotion:'no-preference'});
 await p.clock.setFixedTime(new Date('2026-10-19T12:00:00Z'));
 await p.locator('.nav-btn[data-tab="today"]').click();
 await p.evaluate(()=>{todayRoutinesOpen=true;render();});
 return p;
}
async function longPress(p){const box=await p.locator('.wg-card:visible').boundingBox();await p.mouse.move(box.x+40,box.y+40);await p.mouse.down();await p.waitForTimeout(450);await p.mouse.up();}
test('tapping anywhere on the Work card (This payment included) advances milestones; long press opens This payment',async t=>{
 const p=await open(t);
 const before=await p.evaluate(()=>getChecked(todayKey()).work??null);
 await p.locator('.wg-weekly:visible').click();
 assert.equal(await p.locator('#wg-cash-dialog').count(),0);
 assert.notEqual(await p.evaluate(()=>getChecked(todayKey()).work??null),before);
 const mid=await p.evaluate(()=>getChecked(todayKey()).work??null);
 await longPress(p);
 assert.equal(await p.locator('#wg-cash-dialog[open] .wg-cash-total').count(),1);
 assert.equal(await p.evaluate(()=>getChecked(todayKey()).work??null),mid);
 await p.locator('#wg-cash-dialog input').last().fill('150');await p.locator('#wg-cash-dialog button').click();
 assert.equal(await p.evaluate(()=>getWorkCash(todayKey())),150);
 await p.waitForTimeout(300);
 assert.equal(await p.locator('#wg-cash-dialog').count(),0);
});
test('This payment lists the pay period; Tab and Enter move between days and the total updates in place',async t=>{
 const p=await open(t);
 await longPress(p);
 const d=p.locator('#wg-cash-dialog[open]');
 assert.equal(await d.locator('.wg-cash-row[data-day]').count(),4); // 16..19
 assert.equal(await p.evaluate(()=>document.activeElement.classList.contains('wg-cash-card')),true); // sin teclado al abrir
 const ins=d.locator('input');
 await ins.nth(0).fill('90');await p.keyboard.press('Tab');
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#wg-cash-dialog input')].indexOf(document.activeElement)),1);
 await ins.nth(1).fill('20');await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#wg-cash-dialog input')].indexOf(document.activeElement)),2);
 assert.match(await d.locator('#wg-cash-total strong').innerText(),/110/);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 assert.equal(await p.locator('#wg-cash-dialog').count(),0);
 assert.equal(await p.evaluate(()=>getWorkCash('2026-10-16')+getWorkCash('2026-10-17')),110);
});
test('opening a collapsed section and switching tab animate; with reduced motion nothing moves',async t=>{
 const p=await open(t);
 const lt=p.locator('.lvl-toggle:visible').first();
 await lt.click();await p.waitForTimeout(400);
 await p.locator('.lvl-toggle:visible').first().click();await p.waitForTimeout(60);
 assert.ok(await p.locator('#scroll .today .sf-opened').count()>0);
 await p.locator('.nav-btn[data-tab="stats"]').click();
 assert.equal(await p.evaluate(()=>document.getElementById('scroll').classList.contains('tab-enter')),true);
 await p.waitForTimeout(500);await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('.nav-btn[data-tab="today"]').click();
 assert.equal(await p.evaluate(()=>document.getElementById('scroll').classList.contains('tab-enter')),false);
});
