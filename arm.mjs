import {execFileSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {validate} from './delivery.mjs'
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
 console.log('One public LAW release · task',id,'· base',p.base)
 console.log('Scope',s.paths.join(', '),'· model',row.model,'· attempts',s.attempts,'· earliest start',new Date(row.due).toLocaleString())
 console.log('Task',clean(row.prompt),'\nRegression',selector,clean(s.expected))
 console.log('This authorizes local edits, generated tests, public push, PR, automatic merge into law-next and main, and a desktop restart after verified delivery. Keep LAW and Docker running.')
 let approval=process.argv[4]
 if(approval==='--dialog'){
  const message=['One public LAW release · #'+id,'Base '+p.base,'UI files: '+s.paths.join(', '),'Attempts: '+s.attempts+' · Start: '+new Date(row.due).toLocaleString(),'Regression: #'+selector+' contains '+clean(s.expected),clean(row.prompt),'Authorize local edits, public PR, automatic merge into law-next and main after checks, and verified desktop restart?'].join('\n\n')
  if(message.length>1800)throw Error('Long prompt. Use LAW Overnight.cmd to review the full task.')
  const answer=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.MessageBox]::Show($env:LAW_CONFIRM,"LAW overnight delivery","YesNo","Warning","Button2")'],{env:{...process.env,LAW_CONFIRM:message},windowsHide:true,encoding:'utf8',timeout:120000})
  approval=answer.trim()==='Yes'?'RELEASE-'+id:'no'
 }
 const confirmation=approval||await ui.question('Type RELEASE-'+id+' to authorize only this task: ')
 if(confirmation!=='RELEASE-'+id)throw Error('No authorization recorded.')
 s.delivery={selector,phase:'Authorized'}
 db.exec('BEGIN IMMEDIATE')
 if(!db.prepare("UPDATE jobs SET status='Queued' WHERE id=? AND status='Planned'").run(id).changes)throw Error('Task changed.')
 db.prepare('UPDATE projects SET summary=?,awake=1 WHERE id=?').run(JSON.stringify(s),id)
 db.exec('COMMIT')
 console.log('Queued. Monitor or cancel from LAW.')
}finally{ui.close();db.close()}
