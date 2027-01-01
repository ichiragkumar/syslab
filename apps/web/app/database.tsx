"use client";
import { useQuery } from '@tanstack/react-query'
import {useState} from 'react'
import {Copy,Check,RefreshCw} from 'lucide-react'
import {api} from './state'
import './database.css'

type Backend='postgres'|'sqlite'
type Store={ready:boolean,users:number,orders:number,products:number,verifiedAt?:string,reason?:string,sizes?:number[]}
type Customer={name:string,customer:number,users:number,elapsedMs:number,plan:string,verifiedAt:string,orders:{id:number,product:string,amount:number,placed:string}[]}
const names={postgres:'PostgreSQL',sqlite:'SQLite'}
const fmt=(value:number)=>value.toLocaleString("en-US")
export function SeedCommand({command}:{command:string}){
 const [message,set]=useState('')
 return <div className="seed-command"><code>{command}</code><button type="button" className="quiet" aria-label={'Copy '+command} onClick={async()=>{
 try{await navigator.clipboard.writeText(command);set('Copied')}catch{set('Select the command to copy it.')}
 setTimeout(()=>set(''),2500)
 }}>{message==='Copied'?<Check/>:<Copy/>}</button><span aria-live="polite">{message}</span></div>
}
export function useStore(){
 return useQuery({queryKey:['local-store'],queryFn:()=>api<Record<Backend,Store>>('/store'),staleTime:5000,retry:false})
}
export function DatabaseExplorer(){
 const check=useStore()
 const [chosen,choose]=useState<Backend>()
 const engine=chosen??(check.data?.postgres.ready?'postgres':check.data?.sqlite.ready?'sqlite':'postgres')
 const data=check.data?.[engine]
 return <section className="database">
 <div className="spread"><h2>Local data</h2><button disabled={check.isFetching} onClick={()=>check.refetch()}><RefreshCw/>{check.isFetching?'Checking…':'Refresh counts'}</button></div>
 <div className="db-engines">{(['postgres','sqlite'] as const).map(id=><button key={id} aria-pressed={engine===id} onClick={()=>choose(id)}>{names[id]}{check.data?.[id].ready?' · connected':''}</button>)}</div>
 {check.isError?<p role="alert">Could not reach the SystemLab API. Check that npm run dev is running.</p>:!data?<p role="status">Checking your local databases…</p>:<StoreDetails key={engine+data.verifiedAt} data={data} engine={engine}/>}
 </section>
}
function StoreDetails({data,engine}:{data:Store,engine:Backend}){
 const cmd=engine==='postgres'?'npm run db:seed -- ':'npm run db:local -- '
 const [id,setId]=useState(String(Math.min(41,data.users)))
 const [error,showError]=useState('')
 const [result,show]=useState<Customer>()
 const [pending,wait]=useState(false)
 const next=Math.floor(data.users/1000000)+1
 const instructions=<>
 <p>Run from the SystemLab folder in a second terminal. {engine==='postgres'?'Start Docker Desktop first. The command starts an isolated PostgreSQL container.':'SQLite writes to a local file and needs no Docker.'} Each step keeps existing rows. Refresh counts after the command finishes.</p>
 {next<=10&&<SeedCommand command={cmd+next+'M'}/>}
 {next===1&&<SeedCommand command={cmd+'2M'}/>}
 <SeedCommand command={cmd+'verify'}/>
 <p>1M means one million registered customers and two million orders. You can grow the same store up to 10M customers. This changes data size only. It sends no traffic.</p></>
 if(!data.ready)return <><h3>Create a store with one million customers</h3><p role="status">{data.reason}</p>{instructions}</>
 return <>
 <div className="db-counts">{(['users','orders','products'] as const).map(k=><div key={k}><strong>{fmt(data[k])}</strong>{k==='users'?'Customers':k==='orders'?'Orders':'Products'}</div>)}</div>
 <p>Counts verified in {names[engine]} on {new Date(data.verifiedAt!).toLocaleString()}. {data.sizes&&data.sizes.length>1?'Verified sizes · '+data.sizes.map(fmt).join(' → '):''}</p>
 <h3>Find a customer’s orders</h3>
 <p>Choose an ID from 1 to {fmt(data.users)}. Inspect how the database finds the two matching orders without reading the entire table.</p>
 <form onSubmit={async e=>{
 e.preventDefault();wait(true);show(undefined);showError('')
 try{show(await api<Customer>('/store/'+engine+'/'+id))}catch(err){showError((err as Error).message)}finally{wait(false)}
 }}>
 <label>Customer ID<input required type="number" value={id} min={1} max={data.users} disabled={pending} onChange={e=>{setId(e.target.value);show(undefined);showError('')}}/></label>
 <button className="primary" disabled={pending}>{pending?'Querying…':'Query '+names[engine]}</button>
 </form>
 {error&&<p role="alert">{error}</p>}
 {result&&<div aria-live="polite"><h3>{result.name} · {result.elapsedMs.toFixed(3)} ms</h3>
 <table><thead><tr><th>Order</th><th>Product</th><th>Total</th><th>Date</th></tr></thead>
 <tbody>{result.orders.map(row=><tr key={row.id}><td>{row.id}</td><td>{row.product}</td><td>${(row.amount/100).toFixed(2)}</td><td>{row.placed}</td></tr>)}</tbody></table>
 <p>This is one measured query against {fmt(result.users)} customers. Caching can affect repeated reads. The timing excludes the plan inspection.</p>
 <details open><summary>Query plan</summary><pre data-lenis-prevent="">{result.plan}</pre><p>Look for orders_customer_date. That index groups a customer’s orders by date.</p></details></div>}
 <details className="db-grow"><summary>{next<=10?'Grow to '+next+'M customers or verify current data':'Verify current data'}</summary>{instructions}</details>
 <p>Experiment runs create separate, temporary databases so failures cannot change these rows.</p>
 </>
}
