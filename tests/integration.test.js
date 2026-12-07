import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Readable} from 'node:stream'
import vm from 'node:vm'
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
test('standalone script with a minimal document double, no network',async()=>{
 const html=readFileSync('Holdline-Demo.html','utf8')
 const elements=new Map()
 const element=()=>({style:{},isConnected:true,classList:{toggle(){}},focus(){},showModal(){this.open=true},close(){this.open=false},click(){},querySelectorAll(sel){return sel==='tbody button'?buttons:[]}})
 const buttons=Array.from({length:6},element)
 const register=markup=>{for(const [,id] of markup.matchAll(/ id="([^"]+)"/g))elements.set(id,element())}
 register(html.split('<script>')[0])
 const get=id=>elements.get(id)
 Object.defineProperty(get('body'),'innerHTML',{set:register})
 let csv,stored
 const document={getElementById:get,querySelectorAll:()=>[],createElement:element}
 const localStorage={getItem(){return null},setItem(k,v){stored=JSON.parse(v)}}
 await vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,localStorage,structuredClone,Blob,URL:{createObjectURL(blob){csv=blob;return 'blob:test'}},setTimeout(){},clearTimeout(){}})
 assert.match(get('summary').textContent,/2 held/)
 await get('inspect').onclick()
 get('stamp').value='2319';get('stamp').oninput()
 await get('apply').onclick()
 assert.match(get('summary').textContent,/3 held/)
 await buttons[4].onclick()
 assert.match(get('heading').textContent,/Dispatch blocked/)
 get('close').onclick()
 await get('inspect').onclick()
 await get('inspect').onclick()
 assert.equal((await csv.text()).split('\n').length,4)
 await buttons[0].onclick()
 await get('accept').onclick()
 assert.equal(stored.rows[0].returned,true)
 assert.equal(stored.rows[4].returned,undefined)
})
