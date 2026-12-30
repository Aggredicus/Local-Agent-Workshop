// Build a Pages artifact from a narrow list of reviewed files. Never publish LAW's API or user data.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
const dir='_site'
if(existsSync(dir))throw Error('Remove or rename the previous _site build before rebuilding.')
for(const path of [dir,join(dir,'freefall-demo'),join(dir,'studio-demo')])mkdirSync(path)
for(const name of ['modes.css','tokens.css','bloom.svg','orbit.svg','modes.js'])copyFileSync(name,join(dir,name))
const shell=readFileSync('modes.html','utf8').replace('<html lang="en">','<html lang="en" data-demo>')
if(!shell.includes('data-demo'))throw Error('Missing static demo boundary.')
writeFileSync(join(dir,'index.html'),shell)
copyFileSync('freefall-demo/index.html',join(dir,'freefall-demo/index.html'))
execFileSync(process.platform==='win32'?'python':'python3',['scripts/build-freefall-installer.py','--check','--output',join(dir,'freefall-demo')])
for(const name of ['workshop.css','tokens.css','mark.svg','icons.js','studio.js'])copyFileSync(name,join(dir,'studio-demo',name))
let page=readFileSync('studio.html','utf8')
page=page.replace('<html lang="en">','<html lang="en" data-browser-demo>')
 .replaceAll('href="/tokens.css"','href="./tokens.css"')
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
