// Offline operator command only. Never run from repository tasks or through the worker API.
import {DatabaseSync} from 'node:sqlite'
import {createHash,verify,createPublicKey} from 'node:crypto'
import {createReadStream,realpathSync,lstatSync,copyFileSync,constants,mkdirSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {basename,dirname,join,resolve,relative,isAbsolute,sep} from 'node:path'

function ensure(ok,msg){if(!ok)throw Error(msg)}
const digest=async file=>{
 const h=createHash('sha256')
 for await(const b of createReadStream(file))h.update(b)
 return h.digest('hex')
}
function regular(path){
 const f=lstatSync(path)
 ensure(f.isFile()&&f.nlink===1,'Expected an unlinked regular file.')
 return f.size
}
function newDirectory(source,destination){
 const parent=realpathSync(dirname(resolve(destination)))
 const dest=join(parent,basename(resolve(destination)))
 const part=relative(realpathSync(source),dest)
 ensure(isAbsolute(part)||part.startsWith('..'+sep),'Choose a separate backup or restore location.')
 mkdirSync(dest,{mode:0o700})
 return dest
}
function files(root){
 const out=[]
 function visit(path){
  const full=join(root,path)
  const stat=lstatSync(full)
  if(stat.isDirectory()){
   for(const name of readdirSync(full).sort()){
    ensure(!/[\\:\0]/.test(name),'Unsupported entry in Git history.')
    visit(path+'/'+name)
   }
  }else{
   regular(full)
   ensure(!path.endsWith('.lock'),'Finish Git operations before copying.')
   out.push(path)
  }
 }
 visit('jobs.sqlite')
 if(existsSync(join(root,'git')))visit('git')
 return out
}
async function inventory(root){
 const items=[]
 for(const path of files(root))items.push([path,await digest(join(root,path))])
 return JSON.stringify({version:1,items})
}
function checked(db){
 ensure(db.prepare('PRAGMA quick_check').get().quick_check==='ok','SQLite check failed.')
 ensure(!db.prepare("SELECT 1 FROM jobs WHERE status IN ('Running','Installing') LIMIT 1").get(),'Stop work and resolve incomplete updates first.')
}
async function copy(source,dest,paths){
 for(const name of paths){
  const target=join(dest,name)
  mkdirSync(dirname(target),{recursive:true,mode:0o700})
  copyFileSync(join(source,name),target,constants.COPYFILE_EXCL)
 }
}
export async function backup(source,destination){
 const input=join(source,'jobs.sqlite')
 regular(input)
 const db=new DatabaseSync(input)
 try{
  db.exec('BEGIN IMMEDIATE')
  checked(db)
  const dest=newDirectory(source,destination)
  // Freeze writes while SQLite makes a consistent copy including committed WAL pages.
  const reader=new DatabaseSync(input,{readOnly:true})
  try{reader.prepare('VACUUM INTO ?').run(join(dest,'jobs.sqlite'))}finally{reader.close()}
  const from=files(source).filter(p=>p!=='jobs.sqlite')
  await copy(source,dest,from)
  const manifest=await inventory(dest)
  const hashes=new Map(JSON.parse(manifest).items)
  ensure(JSON.stringify(from)===JSON.stringify(files(source).filter(p=>p!=='jobs.sqlite')),'Git changed during backup.')
  for(const p of from)ensure(await digest(join(source,p))===hashes.get(p),'Git changed during backup.')
  writeFileSync(join(dest,'manifest.json'),manifest,{flag:'wx',flush:true,mode:0o600})
  return {verified:true,files:hashes.size}
 }finally{db.close()}
}
export async function restore(source,destination){
 const manifest=join(source,'manifest.json')
 regular(manifest)
 const expected=readFileSync(manifest,'utf8')
 ensure(expected===await inventory(source),'Backup is incomplete or changed.')
 const dest=newDirectory(source,destination)
 await copy(source,dest,files(source))
 ensure(expected===await inventory(dest),'Restored bytes differ from backup.')
 const db=new DatabaseSync(join(dest,'jobs.sqlite'))
 try{
  checked(db)
  db.exec('BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS controls(id INTEGER PRIMARY KEY,paused INTEGER NOT NULL); INSERT OR REPLACE INTO controls VALUES(1,1)')
  const table=name=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name)
  if(table('projects'))db.exec("UPDATE jobs SET status='Cancelled' WHERE status='Queued' AND id IN (SELECT id FROM projects WHERE json_extract(summary,'$.delivery') IS NOT NULL)")
  if(table('public_repos'))db.exec('DELETE FROM public_repos')
  if(table('devices'))db.exec('DELETE FROM devices')
  db.exec('COMMIT')
  checked(db)
  return {verified:true,paused:true}
 }finally{db.close()}
}
export function verifyRelease(zip,signature,key){
 ensure(regular(zip)>0&&regular(zip)<30000000&&regular(signature)===64&&regular(key)<8192,'Invalid release input.')
 const publicKey=createPublicKey(readFileSync(key))
 ensure(publicKey.asymmetricKeyType==='ed25519'&&verify(null,readFileSync(zip),publicKey,readFileSync(signature)),'Release signature failed.')
 return {verified:true}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [cmd,a,b,c]=process.argv.slice(2)
 if(cmd==='backup')console.log(await backup(join(process.env.LOCALAPPDATA,'ForgeDesk'),a))
 else if(cmd==='restore-copy')console.log(await restore(a,b))
 else if(cmd==='verify-release')console.log(verifyRelease(a,b,c))
 else throw Error('Expected backup, restore-copy or verify-release.')
}
