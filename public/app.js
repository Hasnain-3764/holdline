import {rules,source,seed,merge,state,check,manifest,valid,reconcile,version} from './engine.js'
const $=id=>document.getElementById(id)
const fresh=()=>({rows:merge([],seed).items,log:[],paused:false})
const caps=await fetch('/api/live').then(r=>r.json()).catch(()=>null)
let db,view='Inventory',filter='All',timer,busy=false,notice
const key='holdline-v2'
function toast(msg){
 clearTimeout(timer)
 $('toast').textContent=msg
 $('toast').hidden=false
 timer=setTimeout(()=>$('toast').hidden=true,4300)
}
function dialog(title,html){
 $('heading').textContent=title
 $('body').innerHTML=html+'<p id="message" role="status"></p>'
 if(!$('panel').open)$('panel').showModal()
}
function error(e){
 if($('panel').open)$('message').textContent=e.message
 else toast(e.message)
}
async function request(path,body){
 const headers={'Content-Type':'application/json'}
 if(body&&caps.locked&&path==='/api/live')headers.Authorization='Bearer '+prompt('Operator token')
 const res=await fetch(path,body?{method:'POST',headers,body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Request failed. Reload and try again.')
 return data
}
function offline(cmd){
 const next=structuredClone(db),row=next.rows.find(r=>r.unit===cmd.unit)
 let msg='',result={}
 switch(cmd.action){
  case 'reset':return {db:fresh()}
  case 'confirm':
   if(!row||!scannable(row)||!valid(cmd.stamp))throw Error('Check the record before confirming.')
   row.stamp=cmd.stamp;row.channel=cmd.channel
   msg=row.unit+' · '+cmd.channel+' confirmed '+row.stamp+' · '+state(row);break
  case 'dispatch':result.gate=check(row,next.paused);msg=cmd.unit+' · '+result.gate.reason;break
  case 'import':{
   const m=merge(next.rows,cmd.text)
   next.rows=m.items
   result.summary=m.added+' added · '+m.repeats+' repeated · '+m.conflicts+' conflicts'
   if(m.added||m.conflicts)msg=result.summary
   break
  }
  case 'receipt':{
   const ids=reconcile(next.rows,cmd.text)
   if(ids.length)msg='Returned '+ids.join(', ')
   result.summary=ids.length+' returned';break
  }
  case 'export':result.csv=manifest(next.rows);msg='Exported '+(result.csv.split('\n').length-1)+' holds';break
 }
 if(msg)next.log.unshift(new Date().toLocaleString()+' · '+msg)
 next.log=next.log.slice(0,200)
 return {...result,db:next}
}
async function perform(action,args={}){
 if(busy)throw Error('Wait for the current check to finish.')
 busy=true
 try{
  const cmd={action,...args,revision:db.revision}
  const result=caps.ledger?await request('/api/stock',cmd):offline(cmd)
  db=result.db
  if(!caps.ledger){
   try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('Session only. Browser storage is unavailable.')}
  }
  render()
  return result
 }finally{busy=false}
}
const scannable=r=>state(r)==='Inspect'&&!r.conflicts?.length&&r.sku==='VARMFRONT'&&Object.hasOwn(rules,r.model)
function go(name){view=name;filter='All';render()}
function reason(r){
 if(r.returned)return 'Receipt recorded'
 if(r.conflicts?.length)return 'Conflicting records'
 if(state(r)==='Held')return 'Model and stamp match'
 if(state(r)==='Outside notice')return 'Stamp outside model list'
 return scannable(r)?'Stamp missing':'Check product identity'
}
function render(){
 const inventory=view==='Inventory',returns=view==='Returns'
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',view===b.dataset.view))
 $('title').textContent=inventory?'Recall review':view
 $('notice').style.display=inventory?'flex':'none'
 $('sync').textContent=db.paused?'Dispatch paused':notice?'Checked '+new Date(notice.at).toLocaleTimeString():'Reviewed reference'
 const count=s=>db.rows.filter(r=>state(r)===s).length
 const pending=db.rows.find(scannable)
 $('inspect').textContent=returns?'Export held units ↓':inventory&&pending?'Inspect '+pending.unit:inventory?'View returns':'View inventory'
 $('inspect').disabled=returns&&!count('Held')
 $('import').textContent=returns?'Import receipt':'Import CSV'
 $('import').hidden=view==='Activity'
 $('summary').textContent=inventory?db.rows.length+' units · '+count('Held')+' held · '+count('Inspect')+(count('Inspect')===1?' needs review · ':' need review · ')+count('Outside notice')+' outside this notice'+(count('Returned')?' · '+count('Returned')+' returned':''):returns?'Only held units appear here. Acknowledging a return keeps dispatch blocked.':'Latest 200 actions · '+(db.run?'Run '+db.run.slice(0,8):'Browser demo')
 const content=$('content')
 if(view==='Activity'){
  content.replaceChildren()
  for(const msg of db.log.length?db.log:['Demo loaded · 6 units']){const p=document.createElement('p');p.className='log';p.textContent=msg;content.append(p)}
  return
 }
 const rows=db.rows.filter(r=>returns?state(r)==='Held':filter==='All'||state(r)===filter)
 const tabs=['All','Held','Inspect','Outside notice','Returned']
 content.innerHTML=(returns?'':'<div class="row tools"><div class="tabs">'+tabs.map(s=>'<button class="'+(s===filter?'active':'')+'">'+(s==='Inspect'?'Review':s)+'<span>'+(s==='All'?db.rows.length:count(s))+'</span></button>').join('')+'</div></div>')+
 '<div class="sheet"><table><thead><tr><th>Unit</th><th>Shelf</th><th>Model</th><th>Stamp</th><th>Status</th><th>Reason</th><th>Action</th></tr></thead><tbody>'+
 rows.map(r=>'<tr><td>'+r.unit+'</td><td>'+r.shelf+'</td><td>'+r.model+'</td><td class="mono">'+(r.stamp||'Missing')+'</td><td><span class="badge '+state(r)+'">'+state(r)+'</span></td><td>'+reason(r)+'</td><td><button class="link">'+(r.conflicts?.length?'Review conflict':returns?'Acknowledge':scannable(r)?'Scan label':'Test dispatch')+' →</button></td></tr>').join('')+
 '</tbody></table>'+(rows.length?'':'<p class="empty">No units in this view.</p>')+'</div>'
 content.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{filter=tabs[i];render()})
 content.querySelectorAll('tbody button').forEach((b,i)=>b.onclick=()=>{
  const r=rows[i]
  if(r.conflicts?.length){
   dialog(r.unit+' · Dispatch blocked','<p>Check the original record against these incoming rows. Existing holds stay in place. Use a corrected batch after resetting the demo.</p><pre id="conflicts"></pre>')
   $('conflicts').textContent=[r.unit,r.sku,r.model,r.stamp,r.shelf].join(',')+'\n'+r.conflicts.join('\n')
  }else if(returns){
   dialog('Confirm supplier receipt','<p>Record a simulated return for '+r.unit+'? It will remain blocked.</p><button class="primary" id="accept">Acknowledge '+r.unit+'</button>')
   $('accept').onclick=async()=>{try{await perform('receipt',{text:'unit\n'+r.unit});$('panel').close();toast(r.unit+' returned')}catch(e){error(e)}}
  }else if(scannable(r))inspect(r)
  else return dispatch(r)
 })
}
async function dispatch(r){
 try{
  const {gate}=await perform('dispatch',{unit:r.unit})
  dialog(r.unit+' · '+(gate.allowed?'No block from this notice':'Dispatch blocked'),'<div class="box">'+r.model+' / '+(r.stamp||'Missing')+' · '+gate.reason+'</div><p>Simulation only. No order was sent.</p>')
 }catch(e){error(e)}
}
$('close').onclick=()=>$('panel').close()
$('settings').textContent='⚙'
$('settings').onclick=()=>dialog('Workspace','<p>'+(caps.ledger?'Local SQLite ledger':'Browser demo')+' · Fictional stock only</p><p>Olostep '+(caps.notice?'configured':'offline')+' · '+(caps.localOCR?'Local OCR':caps.vision?'Gemini':'Manual entry')+' · Cyberwave '+(caps.camera?'configured':'offline')+'</p><p>Rule '+version+'</p>')
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.view))
$('guide').onclick=()=>dialog('A 60-second walkthrough','<ol><li>Compare U01 and U02. Both show 2313. Only E2038 matches.</li><li>Inspect U05 and show its sample label. Confirm 2319. The held count rises from two to three.</li><li>Test dispatch on U05. Check the block.</li><li>Open Returns, export the CSV, then acknowledge U01. Activity records each change.</li></ol><p>Reset the demo first if the batch has changed.</p>')
$('inspect').onclick=async()=>{
 if(view==='Activity')return go('Inventory')
 if(view==='Inventory'){
  const r=db.rows.find(scannable)
  return r?inspect(r):go('Returns')
 }
 try{
  const {csv}=await perform('export')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Holdline-Returns.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }catch(e){error(e)}
}
$('evidence').onclick=()=>{
 dialog('IKEA India · VARMFRONT','<a href="'+source+'" target="_blank" rel="noopener">Manufacturer notice ↗</a>'+Object.entries(rules).map(([m,c])=>'<div class="box">'+m+' · '+c.join(', ')+'</div>').join('')+'<p id="quote"></p><small id="provenance"></small><button id="refresh">Refresh via Olostep</button>')
 const button=$('refresh')
 function show(){
  $('quote').textContent=notice?.quote||'Stop using affected units and contact IKEA for replacement or refund.'
  $('provenance').textContent=notice?[(db.paused?'Review required · dispatch paused':'Matches reviewed rule'),notice.cached?'Cached':'Olostep',new Date(notice.at).toLocaleString(),'SHA-256 '+notice.hash].join(' · '):'Reviewed reference · '+version+' · Live refresh requires a configured server.'
 }
 show();button.disabled=!caps.notice
 button.onclick=async()=>{
  button.disabled=true;button.textContent='Checking IKEA India…'
  try{
   const {db:latest,...data}=await request('/api/live',{mode:'notice'})
   notice=data
   if(latest)db=latest
   else db.paused=data.changed
   if(button.isConnected)show()
  }catch(e){
   db.paused=true
   if(caps.ledger)db=await request('/api/stock').catch(()=>db)
   if(button.isConnected)show()
   error(e)
  }finally{button.disabled=false;button.textContent='Refresh via Olostep';render()}
 }
}
$('import').onclick=()=>{
 const receipt=view==='Returns'
 dialog(receipt?'Import supplier receipt':'Import inventory',(receipt?'<p>Use a CSV with a single column named unit. Only held IDs can be returned.</p><a download="receipt.csv" href="data:text/csv,unit%0AU01">Sample receipt ↓</a>':'<a href="/sample.csv" download="stock.csv">Sample stock CSV ↓</a><p>Repeated rows are skipped. Conflicting units stay blocked.</p>')+'<input id="csv" type="file" accept=".csv" aria-label="Choose CSV">')
 $('csv').onchange=async e=>{
  try{
   const file=e.target.files[0];if(!file)return
   if(file.size>500000)throw Error('CSV exceeds 500 KB')
   const text=await file.text()
   if(!e.target.isConnected)return
   const result=await perform(receipt?'receipt':'import',{text})
   if(e.target.isConnected)$('message').textContent=result.summary
  }catch(err){error(err)}
 }
}
function inspect(r){
 dialog(r.unit+' · Shelf '+r.shelf,'<p>'+r.model+' · Affected stamps '+rules[r.model].join(', ')+'</p><div class="buttons"><button id="sample">Show demo label</button><button id="camera">Cyberwave capture</button><button id="gate">Test dispatch</button></div><label>Upload a synthetic label crop<input type="file" id="photo" accept="image/jpeg,image/png" capture="environment"></label><small id="method"></small><img hidden id="preview" alt="Synthetic unit label"><label>Confirm date stamp<input id="stamp" maxlength="4" inputmode="numeric" placeholder="YYWW"></label><button class="primary" id="apply" disabled>Confirm stamp</button>')
 const input=$('stamp'),apply=$('apply'),preview=$('preview'),camera=$('camera')
 let channel='Manual',seq=0
 $('gate').onclick=()=>dispatch(r)
 $('method').textContent=caps.localOCR?'Local OCR · Check both numbers before confirming.':caps.vision?'Gemini reads uploads and captures. Use synthetic labels only.':'Manual review · Enter the four digits from the label.'
 camera.hidden=!caps.camera
 input.oninput=()=>{apply.disabled=!valid(input.value);apply.textContent=apply.disabled?'Confirm stamp':'Confirm '+input.value;channel='Manual'}
 function clear(){
  input.value='';input.oninput();preview.hidden=true;$('message').textContent='';return ++seq
 }
 async function read(url,job,origin){
  if(!input.isConnected||job!==seq)return
  preview.src=url;preview.hidden=false
  $('message').textContent=origin+' · '+new Date().toLocaleTimeString()
  if(!caps.vision){input.focus();return}
  try{
   const data=await request('/api/live',{mode:'vision',image:{mimeType:url.split(';')[0].slice(5),data:url.split(',')[1]}})
   if(!input.isConnected||job!==seq||input.value)return
   if(data.model!==r.model){input.disabled=true;throw Error('Model mismatch. Choose another label.')}
   input.value=data.stamp;input.oninput();channel=origin==='Cyberwave'?origin:data.channel
   $('message').textContent=origin+' · '+data.channel+' · '+data.model+' / '+data.stamp+' · '+new Date(data.at).toLocaleTimeString()
  }catch(e){if(input.isConnected&&job===seq)error(e)}
 }
 camera.onclick=async()=>{
  input.disabled=false
  const job=clear()
  camera.disabled=true
  try{
   const frame=await request('/api/capture',{unit:r.unit,revision:db.revision})
   if(frame.error)throw Error(frame.error)
   if(frame.unit!==r.unit||frame.revision!==db.revision)throw Error('Stale capture. Try again.')
   await read('data:image/jpeg;base64,'+frame.data,job,'Cyberwave')
  }catch(e){if(input.isConnected&&job===seq)error(e)}finally{camera.disabled=false}
 }
 $('sample').onclick=()=>{
  input.disabled=false
  const job=clear()
  const c=document.createElement('canvas');c.width=780;c.height=200
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,780,200);ctx.fillStyle='black';ctx.font='bold 84px monospace';ctx.fillText(r.model+'  2319',100,130)
  read(c.toDataURL(),job,'Demo label')
 }
 $('photo').onchange=e=>{
  const f=e.target.files[0];if(!f)return
  input.disabled=false
  const job=clear()
  if(!['image/jpeg','image/png'].includes(f.type)||f.size>2200000)return $('message').textContent='Choose a PNG or JPEG crop under 2.2 MB.'
  const reader=new FileReader();reader.onload=()=>read(reader.result,job,'Upload');reader.readAsDataURL(f)
 }
 apply.onclick=async()=>{
  if(!valid(input.value)||input.disabled)return
  try{
   await perform('confirm',{unit:r.unit,stamp:input.value,channel})
   $('panel').close();go('Inventory')
   toast(r.unit+' · '+state(db.rows.find(x=>x.unit===r.unit)))
   $('inspect').focus()
  }catch(e){error(e)}
 }
}
$('reset').onclick=()=>{
 dialog('Reset demo?','<p>Start again with the original six fictional units. This replaces the current inventory.</p><button id="restart" class="primary">Start fresh</button>')
 $('restart').onclick=async()=>{try{await perform('reset');notice=null;$('panel').close();go('Inventory')}catch(e){error(e)}}
}
try{
 if(!caps)throw Error('Server unavailable. Reload or open the standalone demo.')
 if(caps.ledger){db=await request('/api/stock');notice=db.notice}
 else{
  try{db=JSON.parse(localStorage.getItem(key))}catch{}
  db??=fresh()
 }
 render()
}catch(e){$('content').textContent=e.message;document.querySelectorAll('button').forEach(b=>b.disabled=true)}
