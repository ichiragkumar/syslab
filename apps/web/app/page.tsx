'use client'
import { useState, useEffect } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { ArrowRight, ArrowUpRight, Boxes, BookOpen, Moon, Sun, History, Network, Search, RotateCcw } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { Walkthrough } from '../../../packages/ui/Topology'
import type {Run} from '../../../packages/contracts'
import {Lab, Comparison} from './lab'
import {api, store} from './state'

const links = [['Catalogue',BookOpen],['Playground',Network],['History',History]] as const

export default function Page(){
 const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{retry:1}}}))
 return <QueryClientProvider client={client}><MotionConfig reducedMotion="user"><App/></MotionConfig></QueryClientProvider>
}

function App(){
 const [page,setPage]=useState('')
 const [theme,setTheme]=store('theme','dark')
 const [selected,setSelected]=useState<Run>()
 const history=useQuery({queryKey:['runs'],queryFn:()=>api<Run[]>('/experiments'),refetchInterval:page==='History'?5000:false})
 useEffect(()=>{
 const update=()=>{setPage(window.location.hash.slice(1));window.scrollTo(0,0)}
 update()
 window.addEventListener('hashchange',update)
 return ()=>window.removeEventListener('hashchange',update)
 },[])
 const dark=theme==='dark'
 const opposite=dark?'light':'dark'
 return <div className="shell" data-theme={theme}>
 <header className="bar">
 <a href="#" className="logo"><Boxes size={27} strokeWidth={1.85}/>SystemLab</a>
 <nav>{links.map(([label,Icon])=><a key={label} href={'#'+label} aria-current={page===label?'page':undefined}><Icon size={16}/>{label}</a>)}</nav>
 <button className="icon" onClick={()=>setTheme(opposite)} aria-label={'Switch to '+opposite+' theme'}>{dark?<Sun/>:<Moon/>}</button>
 </header>
 <main>
 {page==='Catalogue'?<Catalogue/>:page==='History'?<div className="narrow"><h1>Experiment history</h1>
 <p>Open a saved run or compare two configurations.</p>
 {history.isPending?<p>Loading runs…</p>:history.error?<p role="alert">{history.error.message} <button onClick={()=>history.refetch()}>Retry</button></p>:<Comparison runs={history.data} open={run=>{setSelected(run);window.location.hash='Playground'}}/>}</div>:
 page==='Playground'?<Lab run={selected} update={setSelected} runs={history.data??[]} dark={dark}/>:
 <Home dark={dark}/>}
 </main></div>
}

function Home({dark}:{dark:boolean}){
 const [replay,setReplay]=useState(0)
 return <div className="home">
 <div className="hero">
 <motion.div initial={{y:8}} animate={{y:0}} transition={{duration:.4}}>
 <div className="eyebrow"><span/> Distributed systems playground</div>
 <h1>Build a system.<br/>Break a shard.<br/><em>Trace the impact.</em></h1>
 <p>Split an order database across servers. Send the same traffic to each design and see which customers can still check out when a server fails.</p>
 <div className="actions"><a className="btn primary" href="#Playground">Open sharding lab <ArrowRight/></a><a className="btn" href="#Catalogue">Explore labs</a></div>
 </motion.div>
 <figure>
 <div className="spread"><span className="mono">25 / Routing example</span><button className="quiet" onClick={()=>setReplay(replay+1)}><RotateCcw/> Replay</button></div>
 <Walkthrough key={replay} dark={dark}/>
 <figcaption className="sr-only">Shard 1 goes offline. Customer 41 loses access to orders while customer 42 can still use shard 2. Service resumes when shard 1 returns.</figcaption>
 </figure>
 </div>
 <div className="intro">{[['01','Predict','Will more databases help a query that needs every shard?'],['02','Experiment','Run the simulator or measure real PostgreSQL instances with Docker.'],['03','Compare','Check p95 latency, failed requests and data correctness together.']].map(([id,t,d])=><section key={id}><small className="mono">{id}</small><h2>{t}</h2><p>{d}</p></section>)}</div>
 </div>
}

type Entry={id:number,title:string,module:string,difficulty:string,prerequisites:number[],objective:string,exercise:string,failure:string,evidence:string,status:string}
function Catalogue(){
 const [q,filter]=useState('')
 const labs=useQuery({queryKey:['labs'],queryFn:()=>api<Entry[]>('/labs')})
 const result=labs.data?.filter(l=>[l.title,l.module,l.id,l.difficulty].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 return <div className="narrow"><h1>System design catalogue</h1>
 <p>Follow a module or search for a specific engineering problem. Open a row to inspect its lab brief.</p>
 <label className="find"><Search size={17}/><input placeholder="Search by topic, module or difficulty" value={q} aria-label="Search labs" onChange={e=>filter(e.target.value)}/></label>
 {labs.error?<p role="alert">{labs.error.message} <button onClick={()=>labs.refetch()}>Retry</button></p>:!result?<p>Loading labs…</p>:!result.length?<p>No labs found. <button onClick={()=>filter('')}>Clear search</button></p>:result.map((lab,i)=>
 <div key={lab.id}>{lab.module!==result[i-1]?.module&&<h2 className="module">{lab.module}</h2>}
 <details className="listing"><summary><span className="mono">{String(lab.id).padStart(2,'0')}</span><strong>{lab.title}</strong><small>{lab.difficulty}</small><small className={lab.id===25?'accent':''}>{lab.status}</small></summary>
 <article><p>{lab.objective}</p><p><b>Build</b> · {lab.exercise}</p><p><b>Break</b> · {lab.failure}</p><p><b>Evidence</b> · {lab.evidence}</p>
 <p>Prerequisites · {lab.prerequisites.map(n=>labs.data?.find(l=>l.id===n)?.title??n).join(', ')||'None'}</p>
 {lab.id===25&&<a href="#Playground" className="btn primary">Open sharding lab <ArrowUpRight/></a>}</article>
 </details></div>)}
 </div>
}
