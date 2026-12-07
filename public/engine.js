export const source='https://www.ikea.com/in/en/customer-service/about-product-product-recall-pub4a713c1d/'
export const rules={E2037:['2318','2319','2322'],E2038:['2313','2316','2318','2319']}
export const seed=`unit,model,stamp,shelf
U01,E2038,2313,A-12
U02,E2037,2313,A-13
U03,E2037,2322,B-02
U04,E2038,2322,B-03
U05,E2038,,C-01
U06,E2037,2316,C-02`
export const valid=s=>/^23(0[1-9]|[1-4][0-9]|5[0-2])$/.test(s)
export function state(r,policy=rules){
 if(r.returned)return 'Returned'
 if(r.conflicts?.length)return r.sku==='VARMFRONT'&&Object.hasOwn(policy,r.model)&&policy[r.model].includes(r.stamp)?'Held':'Inspect'
 if((r.sku&&r.sku!=='VARMFRONT')||!Object.hasOwn(policy,r.model)||!valid(r.stamp))return 'Inspect'
 return policy[r.model].includes(r.stamp)?'Held':'Outside notice'
}
export function check(r,paused=false){
 if(!r)return {allowed:false,reason:'Unknown unit'}
 const s=state(r)
 if(s==='Outside notice'&&paused)return {allowed:false,reason:'Review source first'}
 return {allowed:s==='Outside notice',reason:{Held:'Manufacturer recall match',Inspect:'Missing or unverified stamp',Returned:'Already returned','Outside notice':'Outside this notice only'}[s]}
}
export const version='IN-VARMFRONT-1'
export function merge(old,text){
 const [header,...lines]=text.trim().split(/\r?\n/)
 const extended=header==='unit,sku,model,stamp,shelf'
 if((!extended&&header!=='unit,model,stamp,shelf')||!lines.length||lines.length>5000)throw Error('Use the sample header and 1–5,000 rows.')
 const items=new Map(old.map(r=>[r.unit,structuredClone(r)]))
 let added=0,repeats=0,conflicts=0
 for(const [i,line] of lines.entries()){
  const fields=line.split(',').map(x=>x.trim().toUpperCase())
  if(!extended)fields.splice(1,0,'VARMFRONT')
  const [unit,sku,model,stamp,shelf]=fields
  if(fields.length!==5||![unit,sku,shelf,model].every(x=>/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(x))||(stamp&&!valid(stamp)))throw Error('Check row '+(i+2)+'. Use simple identifiers and a valid 2023 week or blank.')
  const r=items.get(unit)
  if(r){
   if(model!==r.model||sku!==r.sku||shelf!==r.shelf||(stamp&&stamp!==r.stamp)){
    const key=fields.join(',')
    if(!r.conflicts?.includes(key)){
     r.conflicts=[...(r.conflicts||[]),key];conflicts++;continue
    }
   }
   repeats++;continue
  }
  items.set(unit,{unit,sku,model,stamp,shelf});added++
 }
 if(items.size>5000)throw Error('This demo supports 5,000 unique units.')
 return {items:[...items.values()],added,repeats,conflicts}
}
export function reconcile(rows,text){
 const [header,...ids]=text.trim().split(/\r?\n/)
 if(header!=='unit'||!ids.length||ids.length>5000)throw Error('Use a unit header and one held unit per line.')
 const units=new Map(rows.map(r=>[r.unit,r]))
 const selected=[...new Set(ids)].map(id=>units.get(id.trim().toUpperCase()))
 if(selected.some(r=>!r||!['Held','Returned'].includes(state(r))||r.conflicts?.length))throw Error('Receipt contains an unknown, disputed or unheld unit.')
 const updated=selected.filter(r=>!r.returned)
 updated.forEach(r=>r.returned=true)
 return updated.map(r=>r.unit)
}
export function manifest(rows){
 return ['unit,sku,model,stamp,shelf,reason,source,rule_version',...rows.filter(r=>state(r)==='Held').map(r=>[r.unit,r.sku||'VARMFRONT',r.model,r.stamp,r.shelf,r.conflicts?.length?'Recall hold - verify conflicting record':'VARMFRONT recall',source,version].join(','))].join('\r\n')
}
