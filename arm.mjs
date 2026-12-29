import {confirmWindows} from './operator.mjs'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {validate,approvalFor,ceilings} from './delivery.mjs'
const db=new DatabaseSync(join(process.env.LOCALAPPDATA,'ForgeDesk','jobs.sqlite'))
db.exec('PRAGMA busy_timeout=5000')
const ui=createInterface({input:process.stdin,output:process.stdout})
try{
 const id=Number(process.argv[2]||await ui.question('Planned LAW task number: '))
 const row=db.prepare("SELECT * FROM jobs JOIN projects USING(id) WHERE id=? AND status='Planned'").get(id)
 if(!row)throw Error('Save the project to the backlog first.')
 const p=JSON.parse(row.source),s=JSON.parse(row.summary)
 const selector=process.argv[3]||await ui.question('Existing element ID for the Chrome regression (without #): ')
 validate(p,s,selector)
 const clean=t=>JSON.stringify(t).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'')
 const ceiling=process.argv[4]==='--dialog'?process.argv[5]:await ui.question('Last approved step (push, review, merge, release or install): ')
 if(!Object.hasOwn(ceilings,ceiling))throw Error('No valid delivery limit was selected.')
 console.log('One public LAW change · task',id,'· base',p.base)
 console.log('Scope',s.paths.join(', '),'· model',row.model,'· attempts',s.attempts,'· earliest start',new Date(row.due).toLocaleString())
 console.log('Task',clean(row.prompt),'\nRegression',selector,clean(s.expected))
 console.log('Authorize local edits and generated tests.',ceilings[ceiling])
 const outcomes=(s.contract?.criteria||[]).map(c=>c.text).filter(t=>!row.prompt.includes(t))
 if(outcomes.length)console.log('Additional criteria',clean(outcomes))
 let approval
 if(process.argv[4]==='--dialog')approval='--dialog'
 else if(process.argv[4]||!process.stdin.isTTY)throw Error('Use the interactive launcher for approval.')
 if(approval==='--dialog'){
  const message=['One public LAW change · #'+id,'Base '+p.base,'UI files: '+s.paths.join(', '),'Model: '+row.model,'Attempts: '+s.attempts+' · Start: '+new Date(row.due).toLocaleString(),'Regression: #'+selector+' contains '+clean(s.expected),clean(row.prompt),...(outcomes.length?[clean(outcomes)]:[]),'Authorize local edits and generated tests? '+ceilings[ceiling]].join('\n\n')
  if(message.length>1800)throw Error('Long prompt. Use LAW Overnight.cmd to review the full task.')
  await confirmWindows(message)
  approval='RELEASE-'+id
 }
 const confirmation=approval||await ui.question('Type RELEASE-'+id+' to authorize only this task: ')
 if(confirmation!=='RELEASE-'+id)throw Error('No authorization recorded.')
 s.delivery={selector,ceiling,phase:'Authorized through '+ceiling,requestedModel:row.model,approval:approvalFor(row,p,s,selector,row.model,ceiling)}
 db.exec('BEGIN IMMEDIATE')
 if(!db.prepare("UPDATE jobs SET status='Queued' WHERE id=? AND status='Planned' AND model=? AND prompt=? AND due=? AND EXISTS (SELECT 1 FROM projects WHERE id=? AND summary=? AND progress=? AND source=?)").run(id,row.model,row.prompt,row.due,id,row.summary,row.progress,row.source).changes)throw Error('Task changed.')
 db.prepare('UPDATE projects SET summary=?,awake=1 WHERE id=?').run(JSON.stringify(s),id)
 db.exec('COMMIT')
 console.log('Queued. Monitor or cancel from LAW.')
}finally{ui.close();db.close()}
