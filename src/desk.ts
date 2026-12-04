export const categories = ["Repair counter","Partner store","Carrier desk"]
export const stages = ["Awaiting pickup","Matching","Collected"]
export type Draft = {title:string;owner:string;category:string;stage:string;context:string;due:string;notes:string;amount:number|null;target:number|null}
export type Record = Draft & {id:string}
export type State = {records:Record[];query:string;filter:string;sort:string;stageFilter:string;page:string;draft:Draft;id:string;loading:boolean;saving:boolean;error:string;success:string}
export const fresh = ():Draft => ({title:'',owner:'',category:categories[0],stage:stages[0],context:'',due:'',notes:'',amount:null,target:null})
export const pendingGap=(r:Record)=>Math.max(0,(r.target??0)-(r.amount??0))
export function select(records:Record[],query:string,category:string,sort:string,stageFilter='') {
 const needle=query.trim().toLowerCase()
 return records.filter(r=>(!category || r.category===category) && (!stageFilter || r.stage===stageFilter) &&
   [r.title,r.owner,r.category,r.stage,r.context,r.notes].join(' ').toLowerCase().includes(needle))
   .sort((a,b)=>sort==='attention'?pendingGap(b)-pendingGap(a)||a.due.localeCompare(b.due)||a.title.localeCompare(b.title):sort==='title'?a.title.localeCompare(b.title):sort==='amount'?(b.amount??0)-(a.amount??0)||a.title.localeCompare(b.title):a.due.localeCompare(b.due)||a.title.localeCompare(b.title))
}
export function toDraft(input:Draft):Draft {
 const {title,owner,context,notes,due,category,stage,amount,target}=input
 const result={title:title.trim(),owner:owner.trim(),context:context.trim(),notes:notes.trim(),due,category,stage,amount,target}
 if(!result.title || !result.owner || !result.context || !result.notes || !due) throw new Error('Complete every field before saving.')
 if(!categories.includes(category)||!stages.includes(stage)) throw new Error('Choose an available category and stage.')
 if(amount===null || !Number.isInteger(amount) || amount<0 || amount>70) throw new Error('Items matched: enter a whole number from 0 to 70.')
 if(target===null || !Number.isInteger(target) || target<1 || target>70) throw new Error('Items on collection list: enter a whole number from 1 to 70.')
 if(!/^PICK-[0-9]{2,6}$/.test(result.context)) throw new Error('Enter a reference like PICK-27.')
 if(amount>target) throw new Error('Items matched cannot exceed items on collection list.')
 if(stage===stages[2] && (amount!==target)) throw new Error('Match all listed items before completing collection.')
 if(stage===stages[2] && result.notes.length<24) throw new Error('Describe the observation and result before completing this record.')
 return result
}
const pageFromHash = () => location.hash==='#evidence'?'evidence':location.hash==='#guide'?'guide':location.hash==='#editor'?'editor':'board'
async function request<T>(endpoint:string,init?:RequestInit):Promise<T>{
 const res=await fetch(endpoint, init)
 if(!res.ok){
  const body=await res.json().catch(()=>({}))
  throw new Error(body.detail || 'Unable to reach the record service. Please retry.')
 }
 return res.json()
}
export function evidenceCsv(records:Record[]):string {
 const cell=(v:string|number|null)=>{
  const text=String(v??'')
  const safe=/^\s*[=+@-]/.test(text)?"'"+text:text
  return '"'+safe.replaceAll('"','""')+'"'
 }
 const fields=['Title','Owner','Reference','Category','Stage','Items matched','Items on collection list','Due','Evidence']
 const lines=records.filter(r=>r.stage===stages[2]).map(r=>[r.title,r.owner,r.context,r.category,r.stage,r.amount,r.target,r.due,r.notes])
 return [fields,...lines].map(line=>line.map(cell).join(',')).join('\r\n')
}
export class Desk {
 downloadEvidence(){
  const link=document.createElement('a')
  const url=URL.createObjectURL(new Blob([evidenceCsv(this.state.records)],{type:'text/csv;charset=utf-8'}))
  link.href=url
  link.download='warranty-pickup-reconciliation-evidence.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 state:State={records:[],query:'',filter:'',stageFilter:'',sort:'due',page:pageFromHash()==='editor'?'board':pageFromHash(),draft:fresh(),id:'',loading:true,saving:false,error:'',success:''}
 private listeners=new Set<(s:State)=>void>()
 subscribe(fn:(s:State)=>void){this.listeners.add(fn);return ()=>{this.listeners.delete(fn)}}
 set(p:Partial<State>){this.state={...this.state,...p};this.listeners.forEach(fn=>fn(this.state))}
 sync=()=>{this.set({page:pageFromHash(),error:'',...(pageFromHash()==='evidence'?{query:'',filter:'',stageFilter:''}:{})})}
 start(){window.addEventListener('hashchange',this.sync);void this.load();return ()=>window.removeEventListener('hashchange',this.sync)}
 async load(){this.set({loading:true,error:''});try{
  this.set({records:await request<Record[]>('/api/records')})
 }catch{this.set({error:'The record service is unavailable. Try reloading the list.'})}
 finally{this.set({loading:false})}}
 field(key:keyof Draft,ev:Event){this.set({error:'',draft:{...this.state.draft,[key]:(key==='amount'||key==='target')?(value(ev)===''?null:Number(value(ev))):value(ev)}})}
 edit(row?:Record){this.set({id:row?.id??'',draft:row?{...row}:fresh(),error:'',success:'',page:'editor'});location.hash='editor';requestAnimationFrame(()=>document.querySelector('main h1')?.scrollIntoView({block:'nearest'}))}
 save=async (ev:Event)=>{
  ev.preventDefault()
  if(this.state.saving)return
  this.set({error:'',saving:true})
  try{
   const {id,draft}=this.state
   const saved=await request<Record>('/api/records'+(id?'/'+encodeURIComponent(id):''),{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(toDraft(draft))})
   this.set({records:id?this.state.records.map(r=>r.id===id?saved:r):[...this.state.records,saved],page:'board',query:'',filter:'',stageFilter:'',success:id?'Changes saved.':'Record created.'})
   location.hash='board'
  }catch(err){this.set({error:err instanceof Error?err.message:'Unable to save.'})}
  finally{this.set({saving:false})}
 }
}
export const value=(e:Event)=>(e.target as HTMLInputElement).value
export const formatDate=(date:string)=>new Intl.DateTimeFormat('en-BE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'))
