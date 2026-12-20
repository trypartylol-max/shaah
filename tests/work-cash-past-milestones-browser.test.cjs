const {test}=require('node:test');const assert=require('node:assert/strict');
const {openApp}=require('./browser-helpers.cjs');const {loadApp}=require('./helpers.cjs');
for(const [w,h] of [[390,844],[1440,1000]])test(`This payment: past days pick their Work milestone from a list (${w}x${h})`,async t=>{
 const a=loadApp();a.run("CFG=upgradeShaahSocialCoreConfig(CFG,keyMinus(todayKey(),30),'regression-user').config");
 const page=await openApp(t,{config:a.read('CFG'),days:a.read('_state')},{width:w,height:h});
 const [today,day,period]=await page.evaluate(()=>[todayKey(),keyMinus(todayKey(),6),keyMinus(todayKey(),1)]);
 // Current payment: today keeps the triangle, so its row has no picker.
 await page.evaluate(k=>wgCashOpen('period',k),today);
 assert.equal(await page.locator(`#wg-cash-dialog .wg-cash-row[data-day="${today}"] select`).count(),0);
 await page.evaluate(()=>wgCashClose());await page.waitForTimeout(250);
 await page.evaluate(k=>wgCashOpen('period',k),period);
 const pick=page.locator(`#wg-cash-dialog .wg-cash-row[data-day="${day}"] select`);
 await pick.selectOption('0');
 const base=await page.evaluate(k=>wgCashTotals(k).total,period);
 assert.equal(await pick.inputValue(),'0');
 assert.deepEqual(await pick.locator('option').allInnerTexts(),['—','1 · ₪400','2 · ₪650','3 · ₪800+']);
 await pick.selectOption('2');
 assert.equal(await page.evaluate(k=>getChecked(k).work,day),0.8);
 const total=await page.evaluate(k=>wgCashTotals(k).total,period);assert.equal(total,base+650);
 assert.ok((await page.locator('#wg-cash-total').innerText()).replace(/\D/g,'').includes(String(total)));
 assert.equal(await page.locator(`#wg-cash-dialog .wg-cash-row[data-day="${day}"]`).getAttribute('class'),'wg-cash-row');
 await pick.selectOption('3');assert.equal(await page.evaluate(k=>getChecked(k).work,day),true);
 await pick.selectOption('0');assert.equal(await page.evaluate(k=>getChecked(k).work,day),false);
 await pick.selectOption('1');
 const box=await pick.boundingBox(),row=await page.locator(`#wg-cash-dialog .wg-cash-row[data-day="${day}"]`).boundingBox();
 assert.ok(box.x>=row.x&&box.x+box.width<=row.x+row.width+1,'picker fits its row');
 await page.waitForTimeout(600);await page.reload();
 assert.equal(await page.evaluate(k=>getChecked(k).work,day),0.4);
});
