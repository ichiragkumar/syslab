"use client";
import { useState, useEffect } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Layers3, Moon, Sun } from "lucide-react";
import { MotionConfig } from "motion/react";
import { useLayoutEffect } from "react";
import { Home } from "./home";
import { Catalogue } from "./catalogue";
import { Playbooks } from "./playbooks";
import type { Run } from "../../../packages/contracts";
import type { CaseStudy } from "../../../packages/contracts/playbooks";
import { Lab, Comparison } from "./lab";
import { api, useStored } from "./state";
import { useSmoothScroll } from "./smooth-scroll";

const links = ["Catalogue", "Playbooks", "Playground", "History"] as const;

export default function Page() {
 const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{retry:1}}}))
 return <QueryClientProvider client={client}><MotionConfig reducedMotion="user"><App/></MotionConfig></QueryClientProvider>
}
function App(){
 const [page,setPage]=useState("")
 const [theme,setTheme]=useStored("theme","light")
 const [selected,setSelected]=useState<Run>()
 const [activeCase,setActiveCase]=useState<CaseStudy>()
 const history=useQuery({queryKey:["runs"],queryFn:()=>api<Run[]>("/experiments"),enabled:["Playground","History","Database"].includes(page),refetchInterval:page==="History"?5000:false})
 useLayoutEffect(()=>{
  const update=()=>{
   const slug=window.location.hash.slice(1)
   setPage([...links,"Database"].find(key=>key.toLowerCase()===slug.toLowerCase())??"")
  }
  update()
  window.addEventListener("hashchange",update)
  return ()=>window.removeEventListener("hashchange",update)
 },[])
 useSmoothScroll(page)
 useLayoutEffect(()=>{
  document.querySelector("main")?.focus({preventScroll:true})
 },[page])
 useEffect(()=>{document.documentElement.dataset.theme=theme},[theme])
 const dark=theme==="dark",opposite=dark?"light":"dark"
 return <div data-theme={theme} className="shell">
 <header className="bar">
 <a href="#" className="logo" aria-label="SystemLab home"><Layers3 size={26} strokeWidth={2.2}/>SystemLab</a>
 <nav aria-label="Main navigation">{links.map(label=><a key={label} href={"#"+label} aria-current={(page==="Database"?"Playground":page)===label?"page":undefined}>{label}</a>)}</nav>
 <button className="icon" onClick={()=>setTheme(opposite)} aria-label={"Switch to "+opposite+" theme"}>{dark?<Sun/>:<Moon/>}</button>
 </header>
 <main tabIndex={-1} key={page} className="route">
 {page==="Catalogue"?<Catalogue/>:page==="Playbooks"?(
  <Playbooks
    onLoadCase={(item) => {
      setSelected(undefined);
      setActiveCase(item);
      window.location.hash = "Playground";
    }}
  />
 ):page==="History"?(
<div className="narrow">
            <h1>Experiment history</h1>
            <p>Open a saved run or compare two configurations.</p>
            {history.isPending ? (
              <p>Loading runs…</p>
            ) : history.error ? (
              <p role="alert">
                {history.error.message}{" "}
                <button onClick={() => history.refetch()}>Retry</button>
              </p>
            ) : (
              <Comparison
                runs={history.data}
                removed={(id) => {
                  if (selected?.id === id) setSelected(undefined);
                }}
                open={(run) => {
                  setActiveCase(undefined);
                  setSelected(run);
                  window.location.hash = "Playground";
                }}
              />
            )}
          </div>
        ) : page==="Playground"||page==="Database"?
 <Lab run={selected} update={setSelected} runs={history.data??[]} dark={dark} initialTab={page==="Database"?"Local database":"Architecture"} activeCase={activeCase} onSelectCase={setActiveCase}/>:
 <Home dark={dark}/>}
 </main>
 </div>
}
