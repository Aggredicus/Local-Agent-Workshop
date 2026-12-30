import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
if(existsSync('_site'))throw Error('Refusing to overwrite a pre-existing site build.')
execFileSync(process.execPath,['scripts/build-demo-site.mjs'],{stdio:'inherit'})
const studio=new URL('./_site/studio-demo/index.html',import.meta.url)
const expected=readFileSync('_site/freefall-demo/freefall-desktop.zip.sha256','utf8').split(/\s/)[0]
assert.equal(createHash('sha256').update(readFileSync('_site/freefall-demo/freefall-desktop.zip')).digest('hex'),expected)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:850}})
 const errors=[],external=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url())})
 await page.goto(new URL('./_site/index.html',import.meta.url).href)
 await page.getByRole('link',{name:/open studio demo/i}).click()
 await page.waitForURL(studio.href)
 await page.waitForSelector('canvas')
 await page.getByText('Scout robot',{exact:true}).click()
 await page.waitForFunction(()=>document.querySelector('#name').textContent.includes('Scout'))
 assert.match(await page.locator('#status').textContent(),/AI generation requires installed LAW/)
 assert.equal(await page.locator('#form').isVisible(),false)
 await page.locator('#wire').click()
 assert.equal(await page.locator('#wire').getAttribute('aria-pressed'),'true')
 await page.getByText('Scene files',{exact:true}).click()
 const download=page.waitForEvent('download')
 await page.locator('#backup').click()
 assert((await download).suggestedFilename().endsWith('.json'))
 assert.deepEqual(errors,[])
 assert.deepEqual(external,[])
 console.log('Pages: real Studio sample, canvas, wireframe, JSON export, no HTTP model request, and installer checksum passed.')
}finally{await browser.close();rmSync(fileURLToPath(new URL('./_site',import.meta.url)),{recursive:true,force:true})}
