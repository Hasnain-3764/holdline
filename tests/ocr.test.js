import test from 'node:test'
import assert from 'node:assert/strict'
import {parseLabel,recognize} from '../lib/ocr.js'
test('only one supported model and unambiguous stamp',()=>{
 assert.equal(parseLabel('E2038 / 2319').stamp,'2319')
 for(const label of ['E2038 231?','2319','E2037 E2038 2319','E2038 2319 2318','E2037 2353'])assert.equal(parseLabel(label),null)
})
test('reject disguised uploads before decoding',async()=>{
 assert.equal(await recognize({mimeType:'image/png',data:'SGVsbG8='}),null)
})
