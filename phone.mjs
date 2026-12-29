import {createHash,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:https'
import {isIPv4} from 'node:net'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'

const lifetime=15*60*1000
const hash=s=>createHash('sha256').update(s).digest('hex')
const reject=()=>{throw Error('Pairing unavailable.')}
export function privateAddress(ip){
 return isIPv4(ip)&&/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip)
}
export function enroll(db,task,now=Date.now()){
 if(!Number.isSafeInteger(task)||task<1||!db.prepare("SELECT id FROM jobs LEFT JOIN projects USING(id) WHERE id=? AND status IN ('Planned','Queued','Running') AND json_extract(summary,'$.delivery') IS NULL").get(task))reject()
 db.exec('CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY,secret TEXT,task INTEGER,expires INTEGER,last INTEGER);CREATE TABLE IF NOT EXISTS phone_requests(device TEXT,request TEXT,action TEXT,at INTEGER,PRIMARY KEY(device,request))')
 db.prepare('DELETE FROM devices WHERE expires<=?').run(now)
 const id=randomBytes(8).toString('hex'),token=randomBytes(24).toString('base64url')
 db.prepare('INSERT INTO devices VALUES(?,?,?,?,0)').run(id,hash(token),task,now+lifetime)
 return {id,token}
}
export function revoke(db,id){
 db.prepare('DELETE FROM devices WHERE id=?').run(id)
}
export function supervise(db,q,cancel,now=Date.now()){
 if(!q||typeof q.token!=='string'||!/^[-\w]{32}$/.test(q.token)||typeof q.request!=='string'||!/^[a-f0-9-]{36}$/.test(q.request)||!['status','cancel'].includes(q.action)||!Number.isSafeInteger(q.at)||Math.abs(q.at-now)>30000)reject()
 db.exec('BEGIN IMMEDIATE')
 let response
 try{
  const device=db.prepare('SELECT id,task FROM devices WHERE secret=? AND expires>? AND last<=?').get(hash(q.token),now,now-1000)
  if(!device)reject()
  const {task,id}=device
  const row=db.prepare("SELECT status FROM jobs LEFT JOIN projects USING(id) WHERE id=? AND json_extract(summary,'$.delivery') IS NULL").get(task)
  if(!row||!['Planned','Queued','Running','Done','Failed','Cancelled'].includes(row.status))reject()
  db.prepare('UPDATE devices SET last=? WHERE id=?').run(now,id)
  db.prepare('INSERT INTO phone_requests VALUES(?,?,?,?)').run(id,q.request,q.action,now)
  const stopped=q.action==='cancel'&&!!db.prepare("UPDATE jobs SET status='Cancelled' WHERE id=? AND status IN ('Planned','Queued','Running')").run(task).changes
  response={task,status:stopped?'Cancelled':row.status,stopped}
  db.exec('COMMIT')
 }catch{db.exec('ROLLBACK');reject()}
 if(response.stopped)cancel(response.task)
 return response
}

// A single HTTPS listener serves a static phone page and exactly one operation endpoint.
// Do not proxy caller-controlled URLs, headers or worker responses.
export function handler(host,forward){
 const origin='https://'+host
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  try{
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')reject()
   if(req.method==='GET'&&['/','/phone.js','/phone.css'].includes(req.url)){
    const file=req.url==='/'?'phone.html':req.url.slice(1)
    res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html; charset=utf-8')
    return res.end(readFileSync(new URL(file,import.meta.url)))
   }
   if(req.method!=='POST'||req.url!=='/supervise'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')reject()
   let body=''
   for await(const part of req){body+=part;if(body.length>512)reject()}
   const {token,request,action,at}=JSON.parse(body)
   const {task,status,stopped}=await forward({token,request,action,at})
   if(!Number.isSafeInteger(task)||!['Planned','Queued','Running','Done','Failed','Cancelled'].includes(status)||typeof stopped!=='boolean')reject()
   res.setHeader('Content-Type','application/json')
   res.end(JSON.stringify({task,status,stopped}))
  }catch{res.writeHead(403);res.end()}
 }
}
async function main(){
 const [arg,ip,cert,key]=process.argv.slice(2)
 if(!process.stdin.isTTY||!process.stdout.isTTY)reject()
 const db=new DatabaseSync(join(process.env.LOCALAPPDATA,'ForgeDesk','jobs.sqlite'))
 db.exec('PRAGMA busy_timeout=3000')
 if(arg==='revoke'){revoke(db,ip);db.close();return}
 if(!privateAddress(ip))throw Error('Use a private IPv4 LAN address, a matching trusted TLS certificate and its private key.')
 const host=ip+':17462'
 const server=createServer({cert:readFileSync(cert),key:readFileSync(key),minVersion:'TLSv1.2',requestTimeout:5000,headersTimeout:5000},handler(host,async body=>{
  const res=await fetch('http://127.0.0.1:17461/supervise',{method:'POST',headers:{'X-Forge':'1'},redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(4500)})
  if(!res.ok)reject()
  return res.json()
 }))
 server.maxConnections=8
 const {id,token}=enroll(db,Number(arg))
 const stop=()=>{revoke(db,id);server.close();server.closeAllConnections();db.close();process.exit(0)}
 server.once('error',()=>{revoke(db,id);db.close();console.error('Could not open the HTTPS adapter.');process.exit(1)})
 server.listen(17462,ip,()=>{
  console.log('Task #'+arg+' · https://'+host+' · device '+id+'\nPrivate pairing code for 15 minutes\n'+token+'\nCtrl+C revokes this grant.')
  setTimeout(stop,lifetime)
  process.once('SIGINT',stop)
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url))await main()
