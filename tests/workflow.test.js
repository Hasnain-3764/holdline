import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,merge,state,check,manifest} from '../public/engine.js'
import live from '../api/live.js'

test('all ten reviewed model and week combinations',()=>{
 for(const [model,expected] of [['E2037',[false,false,true,true,true]],['E2038',[true,true,true,true,false]]]){
  for(const [i,stamp] of ['2313','2316','2318','2319','2322'].entries()){
   assert.equal(state({model,stamp}),expected[i]?'Held':'Outside notice')
  }
 }
})
test('review, dispatch, repeated import, manifest and receipt',()=>{
 let {items}=merge([],seed)
 const units=()=>items.filter(row=>state(row)==='Held').map(row=>row.unit)
 assert.deepEqual(units(),['U01','U03'])
 assert.equal(check(items[4]).allowed,false)
 assert.equal(check(items[1]).allowed,true)
 assert.equal(check(items[1],true).allowed,false)
 items[4].stamp='2319'
 for(let i=0;i<3;i++)items=merge(items,seed).items
 assert.equal(items.length,6)
 assert.deepEqual(units(),['U01','U03','U05'])
 assert.equal(manifest(items).split('\n').length,4)
 assert.equal(check(items[4]).allowed,false)
 items[0].returned=true
 assert.equal(check(items[0]).allowed,false)
 assert.deepEqual(units(),['U03','U05'])
})
test('Olostep works without a Gemini key and does not return secrets',async t=>{
 const env=process.env
 t.mock.method(globalThis,'fetch',async()=>{throw Error('No external calls in tests')})
 env.OLOSTEP_API_KEY='test-secret'
 delete env.GEMINI_API_KEY
 delete env.VERCEL
 const reply=await new Promise(end=>live({method:'GET'},{setHeader(){},end}))
 assert.equal(JSON.parse(reply).notice,true)
 assert.ok(!reply.includes('test-secret'))
})
