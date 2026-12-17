import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('artifacts',{recursive:true})
const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true})
const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
const errors=[]
page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
page.on('dialog',d=>d.accept())
page.setDefaultTimeout(5000)
const btn=name=>page.getByRole('button',{name,exact:true})
const click=async name=>btn(name).click()
const snap=async name=>{await page.waitForTimeout(360);await page.screenshot({path:'artifacts/'+name+'.png'})}
const key=k=>page.keyboard.press(k)
try{
await page.goto(process.env.URL||'http://127.0.0.1:4173/',{waitUntil:'networkidle'})
await snap('menu')
await click('New Simulation');await snap('configuration');await click('Start Simulation')
await page.locator('.census').waitFor()
await page.waitForTimeout(1700);await snap('world')
await click('Pause (Space)');await click('Fit world');await page.waitForTimeout(600);await snap('overview')
console.log('First render passed')
assert.deepEqual(errors,[])
} catch(e){await snap('error');console.log(await page.locator('body').innerText());throw e} finally{await browser.close()}
