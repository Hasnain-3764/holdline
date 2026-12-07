import test from 'node:test'
import assert from 'node:assert/strict'
import {createReader,extract} from '../lib/notice.js'
import {rules} from '../public/engine.js'

// VARMFRONT paragraph seen in Olostep Playground, IKEA India, 7 Dec 2026.
const raw='**IKEA urges all customers who own a VARMFRONT power bank 10 400 mAh (model number E2038) with date stamp (YYWW) 2313, 2316, 2318 or 2319, or a VARMFRONT power bank 5 200 mAh (model number E2037) with date stamp (YYWW) 2318, 2319 or 2322, to immediately stop using it and contact IKEA for a replacement product, or a full refund.**'
test('Olostep Markdown preserves the seven pairs and isolates adjacent products',()=>{
 const data=extract(raw+'\n## Another recall 2345')
 assert.deepEqual(data.next,rules)
 assert.equal(data.changed,false)
 assert.equal(extract(raw.replace('2313','2314')).changed,true)
 for(const bad of [raw+raw,raw.replace('2313','2399'),raw.replace('E2038','E2037'),raw.replace('2316','2313'),raw.replace('refund','repair')])assert.throws(()=>extract(bad))
})
test('concurrent refresh and replay cost one scrape, then expire',async()=>{
 let calls=0,now=0
 const read=createReader(async()=>{calls++;return {result:{markdown_content:raw}}},async()=>{},()=>now)
 await Promise.all([read(),read()])
 assert.equal((await read()).cached,true)
 assert.equal(calls,1)
 now+=300001
 assert.equal((await read()).cached,false)
 assert.equal(calls,2)
})
test('failure cannot cache a verified result',async()=>{
 let n=0
 const read=createReader(async()=>({markdown_content:++n===1?'error':raw}),async()=>{})
 await assert.rejects(read())
 assert.equal((await read()).cached,false)
})
test('notice handler validates the outbound request, pauses on failure and reuses successful evidence',async t=>{
 const {default:live}=await import('../api/live.js')
 const {ledger}=await import('../lib/ledger.js')
 const {source}=await import('../public/engine.js')
 const store=ledger(':memory:')
 t.after(()=>store.close())
 process.env.VERCEL='1'
 process.env.OPERATOR_TOKEN='fixture'
 process.env.OLOSTEP_API_KEY='test-only'
 delete process.env.GEMINI_API_KEY
 let calls=0
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls++
  assert.equal(url,'https://api.olostep.com/v1/scrapes')
  assert.equal(options.headers.Authorization,'Bearer test-only')
  assert.deepEqual(JSON.parse(options.body),{formats:['markdown'],url_to_scrape:source})
  if(calls===1)throw Error('timeout')
  return {ok:true,json:async()=>({result:{markdown_content:raw}})}
 })
 function refresh(){return new Promise(resolve=>live({method:'POST',ledger:store,headers:{'content-type':'application/json',authorization:'Bearer fixture'},body:{mode:'notice'}},{setHeader(){},end(data){resolve(JSON.parse(data))}}))}
 assert.ok((await refresh()).error)
 assert.equal(store.snapshot().paused,true)
 assert.equal((await refresh()).db.paused,false)
 assert.equal((await refresh()).cached,true)
 assert.equal(calls,2)
})
