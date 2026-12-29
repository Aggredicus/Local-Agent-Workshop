import {hasSecret,permitted} from './operator.mjs'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'

const validPath=p=>typeof p==='string'&&p.length<200&&/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:[cm]?[jt]sx?|py|md|html|css|rs|go|java|json|txt|vue|svelte)$/i.test(p)&&!/(?:^|\/)(?:node_modules|vendor|dist|build|con|nul|prn|aux|com\d|lpt\d)(?:\.|\/)|secret|credentials|\.lock\.|\.min\./i.test(p)&&!p.includes('../')
export function validate(q){
 if(!q||!permitted(q.repo)||typeof q.branch!=='string'||!/^[a-zA-Z0-9_][\w./-]{0,100}$/.test(q.branch)||q.branch.includes('..')||!validPath(q.path))throw Error('Use an approved public repository, branch and one regular source file.')
 if(q.base&&!/^[a-f0-9]{40}$/.test(q.base))throw Error('Expected a full base commit SHA.')
}
async function get(url){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(18000),headers:{'User-Agent':'LAW-desktop'}})
 if(!r.ok)throw Error('GitHub returned '+r.status+'. Check the public repository, branch, file and API quota.')
 let text=''
 for await(const chunk of r.body.pipeThrough(new TextDecoderStream())){
  text+=chunk
  if(text.length>160000)throw Error('File or metadata too large.')
 }
 return JSON.parse(text)
}
export async function snapshot(q){
 validate(q)
 const api='https://api.github.com/repos/'+q.repo
 const ref=await get(api+'/git/ref/heads/'+q.branch)
 const base=ref.object?.sha
 if(!/^[a-f0-9]{40}$/.test(base))throw Error('Branch unavailable.')
 if(q.base&&q.base!==base)throw Error('Branch moved. Review the new revision before continuing.')
 const f=await get(api+'/contents/'+q.path+'?ref='+base)
 if(f.type!=='file'||f.path!==q.path||f.encoding!=='base64'||f.size>24000)throw Error('Choose a smaller text file (24 KB maximum).')
 const text=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(Buffer.from(f.content,'base64'))
 if(hasSecret(text))throw Error('Possible credential in source. Excluded from preview.')
 if(!text.trim()||text.includes('\0')||text.length>12000)throw Error('Choose a nonempty source file under 12,000 characters.')
 return {repo:q.repo,branch:q.branch,path:q.path,base,text}
}
export const editFormat={type:'object',properties:{before:{type:'string'},after:{type:'string'}},required:['before','after'],additionalProperties:false}
export function createPatch(s,edit){
 validate(s)
 const {before,after}=edit
 if(typeof before!=='string'||!before.trim()||typeof after!=='string'||after.includes('\0')||before===after||after.length>8000)throw Error('Expected a nonempty, changed source excerpt.')
 const pos=s.text.indexOf(before)
 if(pos===-1||pos!==s.text.lastIndexOf(before))throw Error('Model excerpt did not match exactly once. Narrow the request and retry.')
 const next=s.text.slice(0,pos)+after+s.text.slice(pos+before.length)
 if(hasSecret(next))throw Error('Possible credential in patch.')
 const cwd=mkdtempSync(join(tmpdir(),'law-patch-'))
 const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:tmpdir(),HOME:cwd,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',GIT_TERMINAL_PROMPT:'0'}
 const git=(args,input)=>execFileSync('git',['-c','core.autocrlf=false','-c','core.hooksPath=.git/disabled',...args],{cwd,env,input,encoding:'utf8',timeout:10000,windowsHide:true,stdio:'pipe'})
 try{
  const file=join(cwd,s.path)
  mkdirSync(dirname(file),{recursive:true})
  git(['init','--quiet','--template='])
  writeFileSync(file,s.text)
  git(['add','--',s.path])
  writeFileSync(file,next)
  const patch=git(['diff','--no-ext-diff','--no-textconv','--',s.path])
  if(!patch)throw Error('Empty patch.')
  writeFileSync(file,s.text)
  git(['apply','--check','--whitespace=error','-'],patch)
  git(['apply','-'],patch)
  if(/\.[cm]?js$/i.test(s.path))execFileSync(process.execPath,['--check','--input-type='+(/\.mjs$/i.test(s.path)?'module':/\.cjs$/i.test(s.path)?'commonjs':'module')],{cwd,env,input:next,timeout:10000,windowsHide:true,stdio:'pipe'})
  return patch
 }finally{rmSync(cwd,{recursive:true,force:true})}
}
