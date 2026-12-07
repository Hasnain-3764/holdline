import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import live from './api/live.js'
import {ledger} from './lib/ledger.js'
import {pathToFileURL} from 'node:url'
const port=Number(process.env.PORT||3080)
export function handler(store){return async(req,res)=>{
 const path=req.url.split('?')[0]
 try{
  if(req.headers.host!=='localhost:'+port&&req.headers.host!=='127.0.0.1:'+port){res.writeHead(403).end();return}
  if(req.method==='POST'&&req.headers.origin!=='http://'+req.headers.host){res.writeHead(403).end();return}
  if(path==='/api/capture'&&req.method==='POST'&&process.env.CYBERWAVE_API_KEY){
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>1024)return res.writeHead(413).end()}
   const {unit,revision}=JSON.parse(raw)
   const snap=store.snapshot()
   if(revision!==snap.revision||!snap.rows.some(r=>r.unit===unit&&!r.stamp))return res.writeHead(409).end(JSON.stringify({error:'Reload the unit.'}))
   res.setHeader('Cache-Control','no-store')
   execFile('python3',['capture.py'],{timeout:25000,maxBuffer:4000000},(err,out)=>{
    res.setHeader('Content-Type','application/json')
    const data=out.trim().split('\n').pop()
    res.end(JSON.stringify(err||!data.startsWith('/9j/')?{error:'No Cyberwave frame. Check the local SDK, token and camera.'}:{unit,revision,data,mimeType:'image/jpeg'}))
   });return
  }
  if(path==='/api/live'||path==='/api/stock'){
   res.setHeader('Cache-Control','no-store')
   res.setHeader('Content-Type','application/json')
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>3400000){res.writeHead(413).end();return}}
   req.body=JSON.parse(body||'{}')
   if(path==='/api/stock'){
    try{
     if(req.method==='GET')return res.end(JSON.stringify(store.snapshot()))
     if(req.method!=='POST'||req.body.action==='source')return res.writeHead(403).end()
     return res.end(JSON.stringify(store.execute(req.body)))
    }catch(error){return res.writeHead(409).end(JSON.stringify({error:error.message}))}
   }
   req.ledger=store
   await live(req,res);return
  }
  const file=path==='/'?'index.html':path.slice(1)
  if(!/^[a-z0-9-]+\.(js|css|html|svg|csv)$/.test(file))throw Error()
  const data=await readFile('public/'+file)
  res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',csv:'text/csv'})[file.split('.').pop()]+'; charset=utf-8')
  res.end(data)
 }catch{res.writeHead(404).end('Not found')}
}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)http.createServer(handler(ledger())).listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port))
