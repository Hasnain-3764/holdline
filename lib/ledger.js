import {DatabaseSync} from 'node:sqlite'
import {createHash,randomUUID} from 'node:crypto'
import {seed,merge,state,check,reconcile,manifest,valid,rules,version} from '../public/engine.js'
export function ledger(path='holdline.sqlite'){
 const sql=new DatabaseSync(path)
 sql.exec(`CREATE TABLE IF NOT EXISTS stock(unit TEXT PRIMARY KEY, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, run TEXT, at TEXT, action TEXT, hash TEXT, rule TEXT);
 CREATE TABLE IF NOT EXISTS evidence(id INTEGER PRIMARY KEY, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS meta(id INTEGER PRIMARY KEY,run TEXT,paused INTEGER);`)
 const rows=()=>sql.prepare('SELECT data FROM stock ORDER BY rowid').all().map(x=>JSON.parse(x.data))
 const meta=()=>sql.prepare('SELECT * FROM meta').get()
 const revision=()=>sql.prepare('SELECT max(id) AS n FROM events').get().n||0
 function latest(){return JSON.parse(sql.prepare('SELECT data FROM evidence WHERE id=1').get()?.data||'null')}
 function paused(){
  const notice=latest()
  return !!meta().paused||!!(notice&&Date.now()-Date.parse(notice.at)>86400000)
 }
 function snapshot(){
  const m=meta()
  return {rows:rows(),revision:revision(),run:m.run,paused:paused(),notice:latest(),log:sql.prepare('SELECT at,action FROM events WHERE run=? ORDER BY id DESC LIMIT 200').all(m.run).map(x=>x.at+' · '+x.action)}
 }
 function execute(cmd){
  sql.exec('BEGIN IMMEDIATE')
  try{
   if(cmd.revision!==revision())throw Error('Inventory changed. Reload before retrying.')
   let list=rows(),message='',result={}
   const row=list.find(r=>r.unit===cmd.unit)
   switch(cmd.action){
    case 'reset':
     sql.exec('DELETE FROM stock;DELETE FROM evidence')
     sql.prepare('INSERT OR REPLACE INTO meta VALUES(1,?,0)').run(randomUUID())
     list=merge([],seed).items;message='Loaded six demo units';break
    case 'import':{
     const m=merge(list,cmd.text);list=m.items
     result.summary=m.added+' added · '+m.repeats+' repeated · '+m.conflicts+' conflicts'
     if(m.added||m.conflicts)message=result.summary
     break
    }
    case 'confirm':
     if(!row||state(row)!=='Inspect'||!valid(cmd.stamp)||typeof cmd.stamp!=='string'||!Object.hasOwn(rules,row.model)||row.sku!=='VARMFRONT'||row.conflicts?.length)throw Error('Review the unit and its original record.')
     row.stamp=cmd.stamp
     row.channel=['Local OCR','Gemini','Cyberwave','Demo label'].includes(cmd.channel)?cmd.channel:'Manual'
     message=row.unit+' · '+row.channel+' confirmed '+row.stamp+' · '+state(row);break
    case 'dispatch':
     result.gate=check(row,paused())
     message=(row?.unit||'Unknown')+' · '+result.gate.reason;break
    case 'receipt':{
     const ids=reconcile(list,cmd.text)
     if(ids.length)message='Returned '+ids.join(', ')
     result.summary=ids.length+' returned';break
    }
    case 'export':result.csv=manifest(list);message='Exported '+list.filter(r=>state(r)==='Held').length+' holds';break
    case 'source':
     if(cmd.evidence)sql.prepare('INSERT OR REPLACE INTO evidence VALUES(1,?)').run(JSON.stringify(cmd.evidence))
     sql.prepare('UPDATE meta SET paused=?').run(cmd.paused?1:0)
     message=cmd.paused?'Review source · dispatch paused':'Notice verified';break
    default: throw Error('Unknown action')
   }
   if(message){
    const put=sql.prepare('INSERT INTO stock VALUES(?,?) ON CONFLICT(unit) DO UPDATE SET data=excluded.data WHERE data<>excluded.data')
    if(['import','confirm','reset','receipt'].includes(cmd.action))for(const r of list)put.run(r.unit,JSON.stringify(r))
    sql.prepare('INSERT INTO events(run,at,action,hash,rule) VALUES(?,?,?,?,?)').run(meta().run,new Date().toISOString(),message,createHash('sha256').update(JSON.stringify(cmd)).digest('hex'),version)
   }
   const data={...result,db:snapshot()}
   sql.exec('COMMIT');return data
  }catch(e){sql.exec('ROLLBACK');throw e}
 }
 if(!meta())execute({action:'reset',revision:0})
 return {snapshot,execute,close:()=>sql.close()}
}
