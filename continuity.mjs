import {createHash,randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {git,gitEnv,remote,readRevision,editable} from './project.mjs'

const lane='refs/heads/law-local', upstream='refs/remotes/github/base'
const zero='0'.repeat(40)
const locks=new Set()
export function directory(root,p){
 remote(p)
 return join(root,'git',createHash('sha256').update(p.repo.toLowerCase()+'\n'+p.branch).digest('hex')+'.git')
}
async function locked(dir,action){
 if(locks.has(dir))throw Error('Git is busy. Try again after the current operation.')
 locks.add(dir)
 try{return await action()}finally{locks.delete(dir)}
}
async function ref(dir,name){
 return (await git(dir,['for-each-ref','--format=%(objectname)',name])).toString().trim()
}
async function status(dir){
 const base=await ref(dir,lane),remoteBase=await ref(dir,upstream)
 if(!base||!remoteBase)throw Error('Connect this branch once while online.')
 const [ahead,behind]=(await git(dir,['rev-list','--left-right','--count',base+'...'+remoteBase])).toString().trim().split(/\s+/).map(Number)
 const history=(await git(dir,['log','-8','--format=%h %s',remoteBase+'..'+base])).toString().slice(0,1600)
 return {base,remoteBase,ahead,behind,history,review:'law/review-'+base.slice(0,16)}
}
export async function integrate(dir,sha){
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid remote revision.')
 const head=await ref(dir,lane)
 await git(dir,['update-ref',upstream,sha])
 if(!head||!(await status(dir)).ahead)await git(dir,['update-ref',lane,sha,head||zero])
 return status(dir)
}
async function fetchHead(dir,p,signal){
 const url=remote(p)
 await git(dir,['check-ref-format','refs/heads/'+p.branch])
 await git(dir,['fetch','--no-tags','--no-recurse-submodules','--no-auto-maintenance',url,'refs/heads/'+p.branch],undefined,signal)
 return (await git(dir,['rev-parse','--verify','FETCH_HEAD^{commit}'])).toString().trim()
}
export async function openGit(root,{repo,branch},online=false,signal){
 const p={repo,branch},dir=directory(root,p)
 return locked(dir,async()=>{
  if(online){
   mkdirSync(dir,{recursive:true})
   if(!existsSync(join(dir,'HEAD')))await git(dir,['init','--bare','--template=','--initial-branch=law-local'])
   await integrate(dir,await fetchHead(dir,p,signal))
  }else if(!existsSync(join(dir,'HEAD')))throw Error('Connect this branch once while online.')
  const info=await status(dir)
  return {...await readRevision(dir,{...p,base:info.base},signal),offline:true,managed:true,info}
 })
}
export async function publish(root,p,signal){
 const dir=directory(root,p)
 return locked(dir,async()=>{
  const s=await status(dir)
  if(!s.ahead||s.behind&&p.allowDivergence!==true||s.base!==p.base||s.remoteBase!==p.remoteBase||p.review!==s.review)throw Error('Refresh Git and review the current local commits first.')
  if(await fetchHead(dir,p,signal)!==s.remoteBase)throw Error('GitHub moved. Refresh and reconcile before publishing.')
  try{
   await git(dir,['-c','credential.helper=manager','push','--no-verify','--no-follow-tags',remote(p),s.base+':refs/heads/'+s.review],undefined,signal)
  }catch{throw Error('Push not confirmed. Check GitHub and your Git Credential Manager sign-in. Local commits are safe.')}
  return {url:'https://github.com/'+p.repo+'/compare/'+p.branch+'...'+s.review}
 })
}
export async function jobReceipt(root,p,id){
 return ref(directory(root,p),'refs/law/jobs/'+id)
}
export async function commitVerified(root,p,progress,id,signal,{requireReceipt=false}={}){
 const dir=directory(root,p)
 const receipt='refs/law/jobs/'+id
 if(!Number.isSafeInteger(id)||id<1)throw Error('Invalid job.')
 return locked(dir,async()=>{
  const existing=await ref(dir,receipt)
  if(requireReceipt&&!existing)throw Error('Local commit receipt disappeared. Inspect Git before retrying.')
  if(!existing&&await ref(dir,lane)!==p.base)throw Error('Local branch changed. Reopen Git and replan this task.')
  const index=join(dir,'index-'+randomUUID())
  const env={GIT_INDEX_FILE:index,GIT_AUTHOR_NAME:'Local Agent Workshop',GIT_AUTHOR_EMAIL:'law@localhost',GIT_COMMITTER_NAME:'Local Agent Workshop',GIT_COMMITTER_EMAIL:'law@localhost'}
  const run=async(args,input)=>(await git(dir,args,input,signal,env)).toString().trim()
  try{
   await run(['read-tree',p.base])
   const changed=[]
   for(const path of progress.paths){
    const text=progress.changes[path]
    if(!editable(path)||typeof text!=='string'||Buffer.byteLength(text)>350000)throw Error('Invalid checkpoint path or content.')
    if(text===p.files[path])continue
    const mode=(await run(['ls-tree',p.base,'--',path])).split(' ')[0]
    if(!['100644','100755'].includes(mode))throw Error('Only regular files may change.')
    const blob=await run(['hash-object','-w','--stdin'],text)
    await run(['update-index','--add','--cacheinfo',mode,blob,path])
    changed.push(path)
   }
   if(!changed.length)throw Error('No changes to commit.')
   const tree=await run(['write-tree'])
   if(existing){
    // Reconstruct the entire expected tree, including modes and untouched paths.
    // The branch may already contain later work. Never move it during recovery.
    const [parent,actual,subject]=(await run(['show','-s','--format=%P%n%T%n%s',existing])).split('\n')
    if(parent!==p.base||actual!==tree||!subject?.startsWith('chore(law): checkpoint task #'+id+' in ')||
       await run(['merge-base',existing,lane])!==existing)throw Error('Local receipt does not match this task, reviewed tree or branch history.')
    return existing
   }
   const sha=await run(['commit-tree',tree,'-p',p.base], 'chore(law): checkpoint task #'+id+' in '+changed.join(', ').slice(0,75)+'\n\nPassed '+progress.profile+' on the indexed source. Reviewed for local use only.\n')
   await readRevision(dir,{...p,base:sha},signal)
   signal.throwIfAborted()
   // One transaction makes crash recovery idempotent. No worktree, checkout or user hooks.
   execFileSync('git',['-c','core.longpaths=true','-c','core.hooksPath=.git/disabled','update-ref','--stdin'],{cwd:dir,windowsHide:true,env:gitEnv(),timeout:5000,input:'update '+lane+' '+sha+' '+p.base+'\ncreate '+receipt+' '+sha+'\n'})
   return sha
  }finally{rmSync(index,{force:true})}
 })
}
