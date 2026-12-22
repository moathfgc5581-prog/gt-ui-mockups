import { useState } from "react"
import S from "./snapshot.json"
import { n, money, dmy } from "./lib/fmt"

type Screen = "home"|"event"|"expenses"
type Ev = typeof S.events[number]
const T=S.totals, EVS=[...S.events].filter(e=>e.date>="2026-12-22").sort((a,b)=>a.date.localeCompare(b.date))
const tone=(p:number)=> p>=80?"bg-emerald":p>=50?"bg-pearl":"bg-ruby"
const toneText=(p:number)=> p>=80?"text-emerald":p>=50?"text-pearl-ink":"text-ruby"

function Lid({screen,go}:{screen:Screen,go:(s:Screen)=>void}){
  const nav:[Screen,string][]=[["home","الرئيسية"],["event","الأعراس"],["expenses","المصاريف"]]
  return <>
  <header className="lid-open bg-lid text-satin px-4 pt-5 pb-4 lg:fixed lg:inset-y-0 lg:right-0 lg:w-64 lg:px-6 lg:pt-8 border-b border-copper lg:border-b-0 lg:border-l">
    <div className="font-head text-[22px]">Golden Touch</div>
    <div className="text-[14px] opacity-85 mt-1">الثلاثاء 22 ديسمبر 2026</div>
    <nav className="hidden lg:flex flex-col gap-2 mt-8">
      {nav.map(([k,l])=><button key={k} onClick={()=>go(k)} aria-current={screen===k?"page":undefined}
        className={`rounded-[4px] px-3 text-[16px] text-start min-h-12 ${screen===k?"bg-satin text-lid font-bold":"text-satin border border-copper/60"}`}>{l}</button>)}
    </nav>
    <p className="hidden lg:block text-[14px] opacity-70 mt-10">{S.note}</p>
  </header>
  <p className="px-4 lg:mr-64 lg:px-10 pt-2 text-[11px] text-muted tab">مصدر: استعلام حي · {S.generatedAtLocal.replace("،","")}</p>
  <nav className="lg:hidden fixed bottom-0 inset-x-0 z-10 bg-lid border-t border-copper flex gap-2 px-2 py-1 h-14">
    {nav.map(([k,l])=><button key={k} onClick={()=>go(k)} aria-current={screen===k?"page":undefined}
      className={`flex-1 rounded-[4px] text-[14px] min-h-12 ${screen===k?"bg-satin text-lid font-bold":"text-satin"}`}>{l}</button>)}
  </nav></>
}

function Today({go}:{go:(s:Screen)=>void}){
  return <section aria-label="اليوم" className="w-full max-w-md mb-6">
    <h2 className="font-head text-[20px] mb-2">اليوم</h2>
    <ul className="grid gap-2">{S.today.slice(0,4).map((t,i)=>{const red=t.kind==="outstanding"
      return <li key={i}><button onClick={()=>go(red?"event":"expenses")} className="w-full flex items-center gap-3 bg-lining border-l border-copper rounded-[4px] px-3 min-h-12 text-start">
        <span aria-hidden className={`w-6 h-6 grid place-items-center rounded-full text-[13px] text-satin ${red?"bg-ruby":"bg-stone"}`}>{red?"!":"؟"}</span>
        <span className={`flex-1 text-[15px] tab ${red?"text-ruby font-bold":"text-stone"}`}>{t.text}</span>
        <span aria-hidden className="text-copper">◂</span></button></li>})}</ul>
  </section>
}

function Ring({e,go}:{e:Ev,go:(s:Screen)=>void}){
  return <div className="ring-in w-full max-w-sm p-[7.5px] rounded-[999px/60%] border-[1.5px] border-copper">
    <button onClick={()=>go("event")} className="engrave bg-hollow border border-copper rounded-[999px/60%] w-full py-9 flex flex-col items-center">
      <span aria-label={`نسبة التحصيل ${e.collectionPct}%`} className={`w-2.5 h-2.5 mb-3 border border-copper ${tone(e.collectionPct)}`}/>
      <span className="font-num font-bold text-[56px] leading-none tab">{n(e.collected)}</span>
      <span className="text-[14px] text-muted mt-2 tab">محصّل من {n(e.revenue)} د.إ · {e.collectionPct}%</span>
    </button></div>
}

function Margin({e}:{e:Ev}){
  return e.costsLinked && e.margin!=null
    ? <span className="tab">هامش {n(e.margin)}</span>
    : <span className="text-stone">مصاريف غير مربوطة</span>
}

function Home({go}:{go:(s:Screen)=>void}){
  const next=EVS[0]
  return <div className="grid gap-8 lg:grid-cols-2">
    <section className="flex flex-col items-center">
      <Today go={go}/>
      <h2 className="font-head text-[20px] self-start mb-4">الخاتم · العرس الجاي</h2>
      <Ring e={next} go={go}/>
      <p className="mt-3 text-[15px]"><span className="font-head">{next.name}</span> · {next.city} · {dmy(next.date)}</p>
      <p className="text-[14px] mt-1"><Margin e={next}/></p>
      <div className="grid grid-cols-3 gap-2 mt-6 w-full max-w-sm text-center">
        {[["الإيراد",T.revenue],["المحصّل",T.collected],["الباقي",T.outstanding]].map(([l,v])=>
          <div key={l as string} className="engrave bg-hollow rounded-[6px] p-2"><div className="text-[14px] text-muted">{l}</div><div className="font-num font-semibold text-[22px] tab">{n(v as number)}</div></div>)}
      </div>
      <p className="text-[14px] text-muted mt-2 tab">{T.liveEvents} عرس قادم · تحصيل {T.collectionPct}%</p>
    </section>
    <section><h2 className="font-head text-[20px] mb-3">القادم</h2><EventList list={EVS.slice(1,6)}/></section>
  </div>
}

function EventList({list}:{list:Ev[]}){
  return <ul className="grid gap-2">{list.map(e=><li key={e.id} className="engrave bg-hollow rounded-[6px] px-4 py-3">
    <div className="flex justify-between gap-2"><span className="font-head text-[16px]">{e.name}</span><span className="text-[14px] text-muted">{dmy(e.date)} · {e.city}</span></div>
    <div className="flex justify-between text-[14px] mt-1 tab"><span>{e.attendees} ضيف · <Margin e={e}/></span>
      <span className={toneText(e.collectionPct)}>{n(e.collected)} / {n(e.revenue)} · {e.collectionPct}%</span></div>
  </li>)}</ul>
}

function Drawers(){
  const g:Record<string,typeof S.expenses>={}
  for(const e of S.expenses)(g[e.categoryAr]??=[]).push(e)
  const all=S.expenses.reduce((a,e)=>a+e.amount,0)
  const rows=Object.entries(g).map(([k,v])=>[k,v,v.reduce((a,e)=>a+e.amount,0)] as const).sort((a,b)=>b[2]-a[2])
  const [open,setOpen]=useState<string|null>(null)
  return <section>
    <div className="flex items-baseline justify-between mb-3 gap-2"><h2 className="font-head text-[20px]">أدراج المصاريف</h2>
      <span className="text-[14px] text-muted tab">آخر {S.expenses.length} من {n(S.summary.expenses.totalRows)} · {money(all)} د.إ</span></div>
    <div className="grid gap-2">{rows.map(([k,items,total])=><div key={k} className="engrave bg-hollow rounded-[6px] border border-copper/70">
      <button onClick={()=>setOpen(open===k?null:k)} aria-expanded={open===k} className="w-full flex items-center gap-3 px-4 min-h-12 text-start">
        <span className="flex-1 font-bold text-[15px]">{k}</span>
        <span className="text-[14px] text-muted tab">{items.length} بند · {money(total)} د.إ</span>
        <span aria-hidden className={open===k?"-rotate-90":""}>◂</span></button>
      <div className="mx-4 mb-3 h-1.5 rounded-[2px] engrave bg-satin"><div className="h-full bg-lid rounded-[2px]" style={{width:`${total/all*100}%`}}/></div>
      {open===k&&<ul className="px-4 pb-3 text-[14px] divide-y divide-copper/30">{items.map(e=><li key={e.id} className="py-2 flex gap-2">
        <span className="flex-1">{e.description}<span className="text-muted"> · {dmy(e.date)}{e.event?"":" · غير مربوط"}</span></span>
        <span className="tab w-20 text-left">{money(e.amount)}</span></li>)}</ul>}
    </div>)}</div>
  </section>
}

export default function App(){
  const [screen,setScreen]=useState<Screen>("home")
  return <div className="min-h-dvh pb-16 lg:pb-0"><Lid screen={screen} go={setScreen}/>
    <main className="px-4 py-4 lg:mr-64 lg:px-10 lg:py-8 max-w-6xl">
      {screen==="home"&&<Home go={setScreen}/>}
      {screen==="event"&&<section><h2 className="font-head text-[20px] mb-3">الأعراس القادمة</h2><EventList list={EVS}/></section>}
      {screen==="expenses"&&<Drawers/>}
    </main></div>
}
