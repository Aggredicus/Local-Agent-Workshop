// Verify an explicitly trusted release archive and the extracted files before
// offering to remove Internet-origin metadata. Never change execution policy.
import {createHash} from 'node:crypto'
import {readFileSync,lstatSync,realpathSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'

export const scripts=['freefall-desktop.ps1','freefall-desktop-native.ps1','freefall-desktop-fixture.ps1']
export const files=['FREEFALL-DESKTOP.md','Freefall Desktop.cmd','Freefall Test Window.cmd','Install Freefall.cmd','Prepare Freefall.cmd','freefall-prepare.mjs',...scripts,'freefall-desktop-plan.mjs','router.mjs']
const sha=b=>createHash('sha256').update(b).digest('hex')
const limit=1024*1024
export function digestInput(text){
 const m=/^([0-9a-f]{64})(?:\s+freefall-desktop\.zip)?$/i.exec(text.trim())
 if(!m)throw Error('Paste the complete SHA-256 from the official download page.')
 return m[1].toLowerCase()
}
function boundedFile(path){
 const st=lstatSync(path)
 if(!st.isFile()||st.isSymbolicLink()||st.size>limit)throw Error('Expected a small regular release file: '+path)
 return readFileSync(path)
}
// Our deterministic Python builder emits only STORED entries, with no descriptors.
// Compare the local-entry payloads against extracted files; never extract arbitrary paths.
export function verifyRelease(zip,expected,read){
 if(!Buffer.isBuffer(zip)||zip.length>limit||sha(zip)!==digestInput(expected))throw Error('ZIP SHA-256 mismatch. Stop and download the reviewed release again.')
 let at=0;const found=new Set()
 while(at+30<=zip.length&&zip.readUInt32LE(at)===0x04034b50){
  const flags=zip.readUInt16LE(at+6),method=zip.readUInt16LE(at+8)
  const compressed=zip.readUInt32LE(at+18),size=zip.readUInt32LE(at+22)
  const n=zip.readUInt16LE(at+26),extra=zip.readUInt16LE(at+28),end=at+30+n+extra
  if((flags&~0x800)!==0||method!==0||compressed!==size||end+size>zip.length)throw Error('Unexpected ZIP format. Use the source-built Freefall ZIP.')
  const name=zip.subarray(at+30,at+30+n).toString('utf8')
  if(!files.includes(name)||found.has(name))throw Error('Unexpected or duplicate release file.')
  if(!zip.subarray(end,end+size).equals(read(name)))throw Error('Extracted file does not match verified ZIP: '+name)
  found.add(name);at=end+size
 }
 if(found.size!==files.length||at+4>zip.length||zip.readUInt32LE(at)!==0x02014b50)throw Error('Incomplete release archive.')
 return found.size
}
const dir=realpathSync(dirname(fileURLToPath(import.meta.url)))
function powershell(command){
 if(process.platform!=='win32')throw Error('Freefall preparation requires Windows.')
 const exe=join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 const r=spawnSync(exe,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',env:{...process.env,FREEFALL_PREP_DIR:dir},timeout:15000})
 if(r.error||r.status!==0)throw Error('Windows could not complete the requested file check/preparation. No execution policy was changed.')
 return r.stdout.trim()
}
const policy=()=>powershell('Get-ExecutionPolicy')
const scriptList="@('freefall-desktop.ps1','freefall-desktop-native.ps1','freefall-desktop-fixture.ps1')"
const blocked=()=>powershell(`$ErrorActionPreference='Stop'; foreach($n in ${scriptList}){$p=Join-Path $env:FREEFALL_PREP_DIR $n; if(-not (Test-Path -LiteralPath $p -PathType Leaf)){throw 'Missing Freefall file'}; if(Get-Item -LiteralPath $p -Stream Zone.Identifier -ErrorAction SilentlyContinue){Write-Output $n}}`)
function refuse(p){
 if(p==='AllSigned'||p==='Restricted')throw Error('Effective PowerShell policy is '+p+'. This unsigned preview cannot run under that policy. Obtain an approved signed release or consult your administrator. Do not change policy.')
}
async function main(){
 const p=policy();refuse(p)
 if(process.argv[2]==='--check'){
  if(p==='RemoteSigned'&&blocked())throw Error('Downloaded PowerShell files are blocked by RemoteSigned. Verify the official ZIP, then run Prepare Freefall.cmd. No policy change is needed.')
  return
 }
 if(process.argv.length!==2)throw Error('Use Prepare Freefall.cmd or --check.')
 if(p!=='RemoteSigned'){console.log('Effective policy: '+p+'. The RemoteSigned file-preparation step is not applicable; no files changed.');return}
 if(!blocked()){console.log('No Internet-origin marks detected on the Freefall scripts. Nothing to prepare.');return}
 console.log('Freefall preparation: independently review the source and obtain the ZIP SHA-256 from the official demo download page. This tool cannot establish publisher authenticity.')
 const rl=createInterface({input:process.stdin,output:process.stdout})
 try{
  const expected=digestInput(await rl.question('Paste the official published ZIP SHA-256: '))
  const defaultZip=join(dirname(dir),'freefall-desktop.zip')
  const supplied=(await rl.question('Path to the corresponding downloaded ZIP ['+defaultZip+']: ')).trim().replace(/^"(.*)"$/,'$1')
  const archive=resolve(supplied||defaultZip)
  const verify=()=>verifyRelease(boundedFile(archive),expected,name=>boundedFile(join(dir,name)))
  const count=verify()
  console.log('Verified '+count+' extracted files against the exact ZIP. Only these files may be unblocked:',scripts.join(', '))
  if(await rl.question('Type UNBLOCK to remove Internet-origin marks from these reviewed scripts only: ')!=='UNBLOCK'){console.log('Declined; nothing changed.');return}
  verify();if(policy()!=='RemoteSigned')throw Error('PowerShell policy changed; no files modified.')
  powershell(`$ErrorActionPreference='Stop'; foreach($n in ${scriptList}){$p=Join-Path $env:FREEFALL_PREP_DIR $n; Unblock-File -LiteralPath $p -ErrorAction Stop}`)
  if(blocked())throw Error('One or more files remain marked. Do not change execution policy.')
  console.log('Prepared. Run Freefall Desktop.cmd or Install Freefall.cmd. Execution policy unchanged.')
 }finally{rl.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().catch(e=>{console.error('Freefall: '+e.message);process.exitCode=1})
}
