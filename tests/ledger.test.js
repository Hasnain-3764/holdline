import test from 'node:test'
import assert from 'node:assert/strict'
import {ledger} from '../lib/ledger.js'
import {seed} from '../public/engine.js'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('restart, stale edit, dispatch, receipt and manifest',t=>{
 const dir=mkdtempSync(join(tmpdir(),'holdline-'))
 const path=join(dir,'test.sqlite')
 let store=ledger(path)
 t.after(()=>{store.close();rmSync(dir,{recursive:true})})
 const run=(action,args={})=>store.execute({revision:store.snapshot().revision,action,...args})
 assert.equal(run('dispatch',{unit:'U05'}).gate.allowed,false)
 const rev=store.snapshot().revision
 run('confirm',{unit:'U05',stamp:'2319'})
 assert.throws(()=>run('reset',{revision:rev}),/Reload/)
 store.close();store=ledger(path)
 const before=store.snapshot().revision
 for(let i=0;i<3;i++)run('import',{text:seed})
 assert.equal(store.snapshot().revision,before)
 assert.equal(run('dispatch',{unit:'U05'}).gate.allowed,false)
 assert.equal(run('export').csv.split('\n').length,4)
 assert.throws(()=>run('receipt',{text:'unit\nU01\nU02'}))
 assert.equal(run('receipt',{text:'unit\nU01\nU01'}).summary,'1 returned')
 assert.equal(run('receipt',{text:'unit\nU01'}).summary,'0 returned')
 assert.equal(run('dispatch',{unit:'U01'}).gate.allowed,false)
 assert.equal(run('export').csv.split('\n').length,3)
})
test('conflicting rows, unsupported SKUs and paused evidence block dispatch',()=>{
 const s=ledger(':memory:')
 const run=(action,args)=>s.execute({action,revision:s.snapshot().revision,...args})
 run('import',{text:'unit,sku,model,stamp,shelf\nU02,VARMFRONT,E2038,2313,A-13\nU01,VARMFRONT,E2038,2322,A-12\nU09,OTHER,E2037,2313,Z'})
 for(const unit of ['U02','U01','U09'])assert.equal(run('dispatch',{unit}).gate.allowed,false)
 assert.match(run('export').csv,/U01,VARMFRONT,E2038,2313/)
 run('source',{paused:true})
 assert.equal(run('dispatch',{unit:'U04'}).gate.allowed,false)
 s.close()
})
test('failed refresh preserves evidence, expired evidence pauses dispatch',()=>{
 const s=ledger(':memory:')
 const run=(action,args)=>s.execute({action,revision:s.snapshot().revision,...args})
 const evidence={at:new Date(Date.now()-90000000).toISOString(),hash:'fixture'}
 run('source',{paused:false,evidence})
 assert.equal(run('dispatch',{unit:'U02'}).gate.allowed,false)
 run('source',{paused:true})
 assert.deepEqual(s.snapshot().notice,evidence)
 assert.equal(run('export').csv.split('\n').length,3)
 s.close()
})
