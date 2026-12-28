import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {generateKeyPairSync,sign} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {backup,restore,verifyRelease} from './maintenance.mjs'
const root=mkdtempSync(join(tmpdir(),'law-recovery-'))
try{
 const source=join(root,'source'),copy=join(root,'archive'),fresh=join(root,'fresh')
 mkdirSync(join(source,'git','local.git','refs','heads'),{recursive:true})
 const ref='git/local.git/refs/heads/law-local'
 writeFileSync(join(source,ref),'a'.repeat(40))
 const db=new DatabaseSync(join(source,'jobs.sqlite'))
 db.exec("PRAGMA journal_mode=WAL;CREATE TABLE jobs(id INTEGER PRIMARY KEY,status,result);CREATE TABLE projects(id INTEGER PRIMARY KEY,summary);CREATE TABLE defaults(role,model);INSERT INTO defaults VALUES('coding','local');INSERT INTO jobs VALUES(1,'Done','personal history'),(2,'Queued',''),(3,'Queued','');INSERT INTO projects VALUES(2,'{\"delivery\":{}}')")
 try{
  await assert.rejects(backup(source,join(source,'nested')),/separate/)
  await backup(source,copy)
  await assert.rejects(restore(copy,source),/EEXIST/)
  await restore(copy,fresh)
  assert.equal(db.prepare('SELECT status FROM jobs WHERE id=2').get().status,'Queued')
 }finally{db.close()}
 const check=new DatabaseSync(join(fresh,'jobs.sqlite'))
 assert.equal(check.prepare('SELECT paused FROM controls').get().paused,1)
 assert.equal(check.prepare('SELECT model FROM defaults').get().model,'local')
 assert.equal(check.prepare('SELECT result FROM jobs WHERE id=1').get().result,'personal history')
 assert.deepEqual(check.prepare('SELECT status FROM jobs ORDER BY id').all().map(r=>r.status),['Done','Cancelled','Queued'])
 check.close()
 assert.equal(readFileSync(join(fresh,ref),'utf8'),'a'.repeat(40))
 writeFileSync(join(copy,ref),'changed')
 await assert.rejects(restore(copy,join(root,'other')),/changed/)
 const pair=generateKeyPairSync('ed25519')
 const zip=join(root,'fixture.zip'),key=join(root,'key.pem'),sig=zip+'.sig'
 writeFileSync(zip,'signed fixture')
 writeFileSync(key,pair.publicKey.export({type:'spki',format:'pem'}))
 writeFileSync(sig,sign(null,readFileSync(zip),pair.privateKey))
 assert.equal(verifyRelease(zip,sig,key).verified,true)
 writeFileSync(zip,'altered fixture')
 assert.throws(()=>verifyRelease(zip,sig,key),/signature failed/)
 console.log('Private copy, WAL history, pause on restore, tamper detection and signature fixture passed')
}finally{rmSync(root,{recursive:true,force:true,maxRetries:3})}
