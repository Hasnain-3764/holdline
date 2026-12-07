import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {rules,source,valid} from '../public/engine.js'

export function extract(raw){
 const clean=raw.replace(/[*_]/g,'').replace(/\s+/g,' ')
 const matches=[...clean.matchAll(/IKEA urges all customers who own a VARMFRONT.{1,750}?full refund\./gi)]
 if(matches.length!==1)throw Error('Unrecognized notice')
 const quote=matches[0][0]
 const pattern=/^IKEA urges all customers who own a VARMFRONT power bank 10 ?400 mAh \(model number E2038\) with date stamp \(YYWW\) (.+?), or a VARMFRONT power bank 5 ?200 mAh \(model number E2037\) with date stamp \(YYWW\) (.+?), to immediately stop using it and contact IKEA for a replacement product, or a full refund\.$/i
 const parts=quote.match(pattern)
 if(!parts)throw Error('Review wording')
 function stamps(list){
  const codes=list.split(/, | or /)
  if(!codes.every(valid)||new Set(codes).size!==codes.length)throw Error('Review codes')
  return codes.sort()
 }
 const next={E2037:stamps(parts[2]),E2038:stamps(parts[1])}
 return {quote,next,changed:Object.keys(rules).some(k=>rules[k].join()!==next[k].join()),hash:createHash('sha256').update(raw).digest('hex')}
}

// Coalesce double clicks, including requests from separate tabs in this process.
export function createReader(scrape,archive,clock=Date.now){
 let pending,last
 return async function read(){
  if(last&&clock()-Date.parse(last.at)<300000)return {...last,cached:true}
  if(pending)return pending
  pending=(async()=>{
   const page=await scrape()
   const raw=page.result?.markdown_content||page.markdown_content||''
   const data={...extract(raw),source,at:new Date(clock()).toISOString(),cached:false}
   await archive(data,page)
   last=data
   return data
  })()
  try{return await pending}finally{pending=null}
 }
}
export async function archive(data,page){
 if(process.env.VERCEL)return
 await mkdir('.evidence',{recursive:true,mode:0o700})
 await writeFile('.evidence/'+data.hash+'.json',JSON.stringify({data,page}),{mode:0o600})
}
