import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Readable} from 'node:stream'
import {handler} from '../server.js'
import {ledger} from '../lib/ledger.js'

test('stock HTTP handlers with in-memory transport and SQLite',async t=>{
 const store=ledger(':memory:')
 t.after(()=>store.close())
 const server=handler(store)
 function call(url,body,origin='http://localhost:'+(process.env.PORT||3080)){
  const req=Readable.from(body?[JSON.stringify(body)]:[])
  Object.assign(req,{url,method:body?'POST':'GET',headers:{host:'localhost:'+(process.env.PORT||3080),origin,'content-type':'application/json'}})
  return new Promise((resolve,reject)=>{
   const res={statusCode:200,setHeader(){},writeHead(code){this.statusCode=code;return this},end(data){resolve({status:this.statusCode,data:data&&this.statusCode===200&&url.startsWith('/api')?JSON.parse(data):data})}}
   server(req,res).catch(reject)
  })
 }
 assert.equal((await call('/api/live')).data.ledger,true)
 assert.equal((await call('/.env.local')).status,404)
 assert.equal((await call('/api/stock',{action:'reset'},'https://example.org')).status,403)
 const snapshot=(await call('/api/stock')).data
 const cmd={revision:snapshot.revision,action:'confirm',unit:'U05',stamp:'2319'}
 const result=await call('/api/stock',cmd)
 assert.equal(result.data.db.rows[4].stamp,'2319')
 assert.equal((await call('/api/stock',cmd)).status,409)
 const gate=await call('/api/stock',{action:'dispatch',unit:'U05',revision:result.data.db.revision})
 assert.equal(gate.data.gate.allowed,false)
})
test('standalone product workspace includes the complete no-network recall flow',()=>{
 const html=readFileSync('Holdline-Demo.html','utf8')
 assert.match(html,/<title>Holdline — Recall operations<\/title>/)
 assert.match(html,/Warehouse operations online/)
 assert.match(html,/Recall command centre/)
 assert.match(html,/PB-10041/)
 assert.match(html,/24 units reconciled/)
 assert.match(html,/Inspection evidence required/)
 assert.match(html,/Dispatch blocked/)
 assert.match(html,/Supplier return manifest generated/)
 assert.match(html,/Warehouse operations online/)
 assert.doesNotMatch(html,/fetch\(/)
})
