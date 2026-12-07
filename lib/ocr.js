import {execFile,spawnSync} from 'node:child_process'
import {valid,rules} from '../public/engine.js'

export const localOCR=!process.env.VERCEL && spawnSync('tesseract',['--version'],{timeout:2000}).status===0

export function parseLabel(text){
 const models=text.toUpperCase().match(/\bE\d{4}\b/g)||[]
 const stamps=text.match(/\b\d{4}\b/g)||[]
 if(models.length!==1||stamps.length!==1||!Object.hasOwn(rules,models[0])||!valid(stamps[0]))return null
 return {model:models[0],stamp:stamps[0],channel:'Local OCR',at:new Date().toISOString()}
}

export function recognize(image){
 const bytes=Buffer.from(image.data,'base64')
 const magic=image.mimeType==='image/png'?'89504e470d0a1a0a':'ffd8ff'
 if(!bytes.subarray(0,8).toString('hex').startsWith(magic))return null
 return new Promise(resolve=>{
  const proc=execFile('tesseract',['stdin','stdout','--psm','6'],{
   timeout:8000,maxBuffer:32000,env:{PATH:process.env.PATH,OMP_THREAD_LIMIT:'1'}
  },(err,text)=>resolve(err?null:parseLabel(text)))
  proc.stdin.on('error',()=>resolve(null))
  proc.stdin.end(bytes)
 })
}
