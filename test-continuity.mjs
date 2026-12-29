import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {directory,integrate,commitVerified,openGit,publish} from './continuity.mjs'
import {git} from './project.mjs'
const root=mkdtempSync(join(tmpdir(),'law-offline-'))
try{
 const q={repo:'Aggredicus/demo',branch:'law-next'}
 const dir=directory(root,q)
 await assert.rejects(openGit(root,q),/Connect/)
 assert.throws(()=>directory(root,{...q,repo:'../other'}))
 mkdirSync(dir,{recursive:true})
 const env={GIT_AUTHOR_NAME:'Example',GIT_AUTHOR_EMAIL:'x@example.org',GIT_COMMITTER_NAME:'Example',GIT_COMMITTER_EMAIL:'x@example.org'}
 const run=async(args,input)=>(await git(dir,args,input,undefined,env)).toString().trim()
 await run(['init','--bare','--template=','--initial-branch=law-local'])
 const hash=await run(['hash-object','-w','--stdin'],'const a=1\n')
 const tree=await run(['mktree'],'100755 blob '+hash+'\ta.js\n100644 blob '+hash+'\tignored.bin\n')
 const first=await run(['commit-tree',tree], 'Initial')
 await integrate(dir,first)
 const remote=await run(['commit-tree',tree,'-p',first],'Remote')
 assert.equal((await integrate(dir,remote)).base,remote)
 const p=await openGit(root,q)
 const spec={paths:['a.js'],changes:{'a.js':'const a=2\n'},profile:'node --test'}
 const signal=AbortSignal.timeout(30000)
 await assert.rejects(commitVerified(root,p,spec,3,AbortSignal.abort()))
 assert.equal((await openGit(root,q)).base,remote)
 const recovery={requireReceipt:true}
 await assert.rejects(commitVerified(root,p,spec,4,signal,recovery),/receipt disappeared/)
 assert.equal((await openGit(root,q)).base,remote)
 const sha=await commitVerified(root,p,spec,4,signal)
 assert.equal(await commitVerified(root,p,spec,4,signal),sha)
 await assert.rejects(commitVerified(root,p,{...spec,changes:{'a.js':'const a=3\n'}},4,signal,recovery),/does not match/)
 await run(['update-ref','refs/law/jobs/6',sha])
 await assert.rejects(commitVerified(root,p,spec,6,signal,recovery),/does not match/)
 await assert.rejects(commitVerified(root,p,spec,5,signal),/changed/)
 const next=await openGit(root,q)
 assert.equal(next.files['a.js'],spec.changes['a.js'])
 assert.equal(next.info.ahead,1)
 assert.equal(await run(['diff','--name-only',remote,sha]),'a.js')
 assert.match(await run(['ls-tree',sha,'a.js']),/^100755/)
 const other=await run(['commit-tree',tree,'-p',remote],'Parallel')
 const split=await integrate(dir,other)
 assert.deepEqual([split.ahead,split.behind,split.base],[1,1,sha])
 await assert.rejects(publish(root,{...q,...split},signal),/reconcile|review/)
 const merged=await run(['commit-tree',tree,'-p',other,'-p',sha],'Reviewed')
 assert.equal((await integrate(dir,merged)).base,merged)
 assert.equal(await commitVerified(root,p,spec,4,signal,recovery),sha)
 assert.equal((await openGit(root,q)).base,merged)
 console.log('Offline commit, cancellation, recovery, divergence and reconciliation passed')
}finally{rmSync(root,{recursive:true,force:true})}
