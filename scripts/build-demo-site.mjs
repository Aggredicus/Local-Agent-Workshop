// Build a Pages artifact from a narrow list of reviewed files. Never publish LAW's API or user data.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
const dir='_site'
if(existsSync(dir))throw Error('Remove or rename the previous _site build before rebuilding.')
for(const path of [dir,join(dir,'freefall-demo'),join(dir,'studio-demo')])mkdirSync(path)
copyFileSync('demo-site/index.html',join(dir,'index.html'))
for(const name of ['index.html','freefall-desktop.zip','freefall-desktop.zip.sha256'])copyFileSync(join('freefall-demo',name),join(dir,'freefall-demo',name))
for(const name of ['workshop.css','mark.svg','icons.js','studio.js'])copyFileSync(name,join(dir,'studio-demo',name))
let page=readFileSync('studio.html','utf8')
page=page.replace('<html lang="en">','<html lang="en" data-browser-demo>')
 .replaceAll('href="/workshop.css"','href="./workshop.css"').replaceAll('href="/mark.svg"','href="./mark.svg"')
 .replaceAll('src="/mark.svg"','src="./mark.svg"').replaceAll('src="/icons.js"','src="./icons.js"').replaceAll('src="/studio.js"','src="./studio.js"')
 .replace('href="/#workspace"','href="../index.html"')
 .replace(/<nav aria-label="Workbench" id="tabs">[\s\S]*?<\/nav>/,'<nav aria-label="Demos" id="tabs"><a href="../index.html">Demos</a><a href="../freefall-demo/index.html">Freefall</a><a href="./index.html" aria-current="page">3D Studio</a></nav>')
 .replace('Design conversation','Browser demo')
 .replace('<form id="form">','<form id="form" style="display:none">')
 .replace('<details id="versions">','<details id="versions" style="display:none">')
 .replace('Load a sample or describe a new object above.','Load a sample, then edit its parts or export the scene.')
 .replace('Each completed turn saves a revision. Stop restores the previous version. Enter submits and Shift + Enter adds a new line.','This static demo edits samples without a model. Install LAW to generate or refine scenes with Ollama.')
if(!page.includes('data-browser-demo')||page.includes('src="/studio.js"'))throw Error('Studio demo transformation incomplete')
writeFileSync(join(dir,'studio-demo','index.html'),page)
console.log('Static demo site staged: Freefall, source-built installer, and actual Studio manual editor.')
