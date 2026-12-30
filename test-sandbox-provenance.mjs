// Host-side integration test. Run only against an already-running 2 GB sandbox built from HEAD.
// A disposable detached worktree provides a different commit without changing the operator's branch.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {appendFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('.',import.meta.url))
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',timeout:60000}).trim()
const run=(cwd,mode)=>spawnSync(process.execPath,['sandbox.mjs',mode,'2'],{cwd,encoding:'utf8',timeout:60000,maxBuffer:2000000})
const original=git(root,'rev-parse','HEAD')
assert.equal(git(root,'status','--porcelain','--untracked-files=no'),'','Run from a clean checkout.')
const status=run(root,'status')
assert.equal(status.status,0,status.stderr)
assert.ok(status.stdout.includes('"revision":"'+original+'"')&&status.stdout.includes('"current":true'),'Start the exact 2 GB sandbox first.')
const dir=mkdtempSync(join(tmpdir(),'law-sandbox-provenance-'))
let linked=false
try{
 git(root,'worktree','add','--detach',dir,original)
 linked=true
 git(dir,'-c','user.name=LAW CI','-c','user.email=law-ci@example.invalid','-c','commit.gpgsign=false','-c','core.hooksPath='+join(dir,'.law-no-hooks'),'commit','--allow-empty','-m','Synthetic stale revision fixture')
 assert.notEqual(git(dir,'rev-parse','HEAD'),original)
 for(const mode of ['start','test']){
  const stale=run(dir,mode)
  assert.notEqual(stale.status,0,mode+' accepted a stale sandbox')
  assert.match(stale.stderr,/Sandbox revision does not match/)
  assert.ok(!stale.stdout.includes('law-freefall-test/v1'))
 }
 appendFileSync(join(dir,'README.md'),'\n<!-- synthetic dirty checkout fixture -->\n')
 const dirty=run(dir,'test')
 assert.notEqual(dirty.status,0)
 assert.match(dirty.stderr,/uncommitted tracked changes/)
 assert.ok(!dirty.stdout.includes('law-freefall-test/v1'))
 const after=run(root,'status')
 assert.equal(after.status,0,after.stderr)
 assert.ok(after.stdout.includes('"revision":"'+original+'"')&&after.stdout.includes('"current":true'))
 assert.equal(git(root,'rev-parse','HEAD'),original)
 console.log('Sandbox rejects stale start/test and dirty checkout; original container and checkout remain current.')
}finally{
 if(linked)git(root,'worktree','remove','--force',dir)
 else rmSync(dir,{recursive:true,force:true})
}
