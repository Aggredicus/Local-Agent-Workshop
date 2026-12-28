import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const approved=new Set()
export function validRepo(repo){
 return typeof repo==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?\/[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(repo)&&!repo.includes('..')&&!repo.endsWith('.')&&!repo.endsWith('.git')
}
export function trustPublic(repo){
 if(!validRepo(repo))throw Error('Enter a public GitHub owner/repository.')
 approved.add(repo.toLowerCase())
}
export function permitted(repo){
 return validRepo(repo)&&(/^Aggredicus\//i.test(repo)||approved.has(repo.toLowerCase()))
}
export function childEnv(){
 const env={TEMP:tmpdir(),TMP:tmpdir()}
 for(const k of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT','USERPROFILE','LOCALAPPDATA','APPDATA','ProgramFiles','ProgramFiles(x86)','ProgramData','SystemDrive']){
  if(process.env[k])env[k]=process.env[k]
 }
 return env
}
export async function confirmWindows(message){
 if(process.platform!=='win32'||typeof message!=='string'||message.length>1800)throw Error('Windows confirmation unavailable. Shorten the task or use the desktop launcher.')
 const shell=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const script='Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.MessageBox]::Show($env:LAW_CONFIRM,"Local Agent Workshop","YesNo","Warning","Button2")'
 const {stdout}=await promisify(execFile)(shell,['-NoProfile','-NonInteractive','-Command',script],{
  env:{...childEnv(),LAW_CONFIRM:message},windowsHide:true,encoding:'utf8',timeout:120000
 }).catch(()=>{throw Error('Windows confirmation timed out or could not open.')})
 if(stdout.trim()!=='Yes')throw Error('Approval declined. No changes made.')
}
