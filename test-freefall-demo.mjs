import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
const executablePath=process.env.FREEFALL_TEST_CHROMIUM
const browser=await chromium.launch(executablePath?{executablePath,headless:true,args:['--no-sandbox']}:{channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(new URL('./freefall-demo/index.html',import.meta.url).href)
 assert.equal(await page.locator('#title').inputValue(),'Untitled')
 assert.equal(await page.locator('.download').getAttribute('href'),'./freefall-desktop.zip')
 assert(existsSync(fileURLToPath(new URL('./freefall-demo/freefall-desktop.zip',import.meta.url))))
 await page.locator('#prompt').fill('Set the title to Field notes')
 await page.locator('#plan').click()
 assert.match(await page.locator('#status').textContent(),/Choose Target/)
 await page.locator('#target').click()
 await page.locator('#prompt').fill('Set the title to Field notes')
 await page.locator('#plan').click()
 assert.equal(await page.locator('#title').inputValue(),'Untitled')
 await page.locator('#decline').click()
 assert.equal(await page.locator('#title').inputValue(),'Untitled')
 await page.locator('[data-example="Set the title to Field notes"]').click()
 await page.locator('#apply').click()
 assert.equal(await page.locator('#title').inputValue(),'Field notes')
 await page.locator('[data-example="Preview the document"]').click()
 await page.locator('#apply').click()
 assert.equal(await page.locator('#preview').textContent(),'Preview: Field notes')
 await page.locator('[data-example="Set the title to Field notes"]').click()
 await page.locator('#stop').click()
 assert.equal(await page.locator('#review').isVisible(),false)
 await page.locator('#prompt').fill('Open a terminal')
 await page.locator('#target').click()
 await page.locator('#plan').click()
 assert.match(await page.locator('#status').textContent(),/supports the two examples/)
 await page.locator('#grip').hover()
 const barBefore=await page.locator('#bar').boundingBox()
 await page.mouse.down();await page.mouse.move(barBefore.x+30,barBefore.y+32,{steps:5});await page.mouse.up()
 const barAfter=await page.locator('#bar').boundingBox()
 assert.notEqual(barAfter.y,barBefore.y)
 for(const width of [390,320]){
  await page.setViewportSize({width,height:850});await page.reload()
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 }
 assert.deepEqual(errors,[])
 console.log('Freefall web demo: target, consent, apply, reject, stop, drag, responsive layout and installer link passed.')
}finally{await browser.close()}
