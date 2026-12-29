// Imported only by the disposable worker, before the pinned server.
import http from 'node:http'
const listen=http.Server.prototype.listen
http.Server.prototype.listen=function(port,host,...args){
 if(host!=='127.0.0.1'||port!==Number(process.env.FIXTURE_PORT))throw Error('Unexpected listener')
 this.once('listening',()=>process.send('bound'))
 return listen.call(this,port,host,...args)
}

globalThis.fetch=async(url,options={})=>{
 const service='http://fixture.invalid/api/'
 if(url===service+'tags')return Response.json({models:[{name:'fixture',size:2e9}]})
 if(url===service+'show')return Response.json({capabilities:['completion']})
 if(url!==service+'chat')throw Error('Unexpected transport')
 const {model,messages,format}=JSON.parse(options.body)
 if(model!=='fixture')throw Error('Unexpected model')
 const input=messages.at(-1).content
 let content
 if(format)content=JSON.stringify({edits:[{path:'a.mjs',before:'value = 1',after:'value = 2'}]})
 else if(input==='Inspect counter')content='Counter is one'
 else if(input==='Check prior turn'){
  content=messages.length===4&&messages[1].role==='user'&&messages[1].content==='Inspect counter'&&
   messages[2].role==='assistant'&&messages[2].content==='Counter is one'?'Matched':'Missing'
 }else throw Error('Unexpected fixture input')
 return new Response(JSON.stringify({message:{content},done:true})+'\n')
}

// Stand-in for the test profile. No container or repository scripts execute.
globalThis.fixtureCheck=files=>({passed:files['a.mjs']==='export const value = 2\n',log:'synthetic equality check'})
