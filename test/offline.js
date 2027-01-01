const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    await page.goto(pathToFileURL('csv-json-converter.html').href);
    assert(await page.locator('.key').count()>0);
    await page.selectOption('#theme','iris');
    await page.reload();
    assert.equal(await page.inputValue('#theme'),'iris');
    const large='id,city\n'+'001,Lahore\n'.repeat(12000)+'002,Karachi';
    const started=page.waitForEvent('worker');
    await page.fill('#input',large);
    await started;
    await page.getByText(/12001 rows/).waitFor();
    await page.click('#view');
    await page.fill('#search','karachi');
    assert.equal(await page.locator('tr').count(),2);
    const pending=page.waitForEvent('download');
    await page.click('#save');
    const path=await (await pending).path();
    assert.equal(JSON.parse(require('fs').readFileSync(path)).length,12001);
    await page.evaluate(()=>{run();load('id,name\n7,new');});
    await page.click('#view');
    assert.deepEqual(JSON.parse(await page.textContent('#preview')),[{id:7,name:'new'}]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
