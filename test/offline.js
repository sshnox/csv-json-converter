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
    page.on('pageerror',e=>console.error('page error',e.message));
    await page.setInputFiles('#file',{name:'cities.csv',mimeType:'text/csv',buffer:Buffer.from(large)});
    await page.waitForFunction(()=>result?.rows===12001 || document.querySelector('.error'),null,{timeout:10000})
      .catch(async e=>{console.error(await page.textContent('#status'));throw e;});
    assert.equal(await page.locator('.error').count(),0,(await page.textContent('#preview')).slice(0,120));
    assert.match(await page.textContent('#status'),/12001 rows/);
    await page.click('#view');
    await page.fill('#search','karachi');
    assert.equal(await page.locator('tr').count(),2);
    const pending=page.waitForEvent('download');
    await page.click('#save');
    const path=await (await pending).path();
    assert.equal(JSON.parse(require('fs').readFileSync(path)).length,12001);
    assert.equal(await page.evaluate(()=>{run();const started=worker instanceof Worker;load('id,name\n7,new');return started && worker===null;}),true);
    await page.click('#view');
    assert.deepEqual(JSON.parse(await page.textContent('#preview')),[{id:7,name:'new'}]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
