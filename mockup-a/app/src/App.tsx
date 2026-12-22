import { useState } from "react"
import snap from "./snapshot.json"

type Ev = { id: string; name: string; date: string; city: string; attendees: number; revenue: number; collected: number; status: string }
type Exp = (typeof snap.expenses)[number]
const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 })
const pct = (e: Ev) => Math.round((e.collected / e.revenue) * 100)

// قاعدة اللون مشتقة من أرقام snapshot (Plan v2)
function tone(e: Ev) {
  const p = e.collected / e.revenue
  if (e.status === "قيد التجهيز") return { c: "#B5727A", d: "#7E4650", label: "قيد التجهيز" }
  if (p >= 0.8) return { c: "#7E9A86", d: "#4E6656", label: "تحصيل ≥ 80%" }
  if (p < 0.5) return { c: "#B4664A", d: "#7A3E2A", label: "ناقصها دفعة" }
  return { c: "#B5727A", d: "#7E4650", label: "قيد التحصيل" }
}
const events = snap.events as Ev[]
const nearComplete = events.filter(e => e.collected < e.revenue).sort((a, b) => b.collected / b.revenue - a.collected / a.revenue)[0]?.id

function Curtain({ list, tall, onPick }: { list: Ev[]; tall?: boolean; onPick?: (e: Ev) => void }) {
  return (
    <div className={`flex w-full min-w-0 items-stretch gap-[3px] overflow-hidden ${tall ? "h-72 md:h-96" : "h-60 md:h-80"}`}>
      {list.map(e => {
        const t = tone(e); const p = pct(e)
        return (
          <button key={e.id} onClick={() => onPick?.(e)} style={{ flexGrow: e.revenue, flexBasis: 0, background: t.c }}
            className="weave relative min-w-[28px] overflow-hidden rounded-[2px] text-start text-white focus:outline-2 focus:outline-ink"
            aria-label={`${e.name} — محصّل ${p}%`}>
            <div className="absolute inset-x-0 bottom-0" style={{ height: `${p}%`, background: t.d }} />
            {e.id === nearComplete && <div className="absolute inset-y-0 start-1/2 w-px" style={{ background: "#B39A5E" }} />}
            <div className="absolute inset-x-0 top-0 p-2">
              <div className="num text-[11px] opacity-90">{e.date.slice(5).replace("-", "/")}</div>
              <div className="font-display mt-1 text-[13px] leading-tight [writing-mode:vertical-rl] md:[writing-mode:horizontal-tb]">{e.name.replace("زفاف ", "")}</div>
            </div>
            <div className="num absolute bottom-2 start-2 text-[12px]">{p}%</div>
          </button>
        )
      })}
    </div>
  )
}

function Ledger({ items, full }: { items: Exp[]; full?: boolean }) {
  const groups = new Map<string, Exp[]>()
  items.forEach(x => { const k = x.event ?? "ملف عام"; groups.set(k, [...(groups.get(k) ?? []), x]) })
  const keys = [...groups.keys()].sort((a, b) => (a === "ملف عام" ? 1 : b === "ملف عام" ? -1 : 0))
  const [open, setOpen] = useState<string | null>(full ? keys[0] : null)
  return (
    <div className="divide-y divide-ink/10 rounded-[6px] bg-surface">
      {keys.map(k => {
        const rows = groups.get(k)!; const total = rows.reduce((s, r) => s + r.amount, 0)
        const cats = new Map<string, number>(); rows.forEach(r => cats.set(r.category, (cats.get(r.category) ?? 0) + r.amount))
        const general = k === "ملف عام"; const isOpen = open === k
        return (
          <div key={k} className={general ? "bg-stone/25" : ""}>
            <button onClick={() => setOpen(isOpen ? null : k)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-3 text-start">
              <span className="h-8 w-1 rounded-[2px]" style={{ background: general ? "#B8B2A6" : "#B5727A" }} />
              <span className="flex-1"><span className="font-display block text-[15px]">{k}</span>
                <span className="num text-[12px] text-ink/60">{rows.length} سطر</span></span>
              <span className="num text-[15px]">{fmt(total)} <small className="text-ink/50">AED</small></span>
              <span className={`transition ${isOpen ? "rotate-180" : ""}`}>⌄</span>
            </button>
            <div className="mx-4 mb-2 flex h-1.5 gap-px overflow-hidden rounded-[2px]">
              {[...cats].map(([c, v], i) => <span key={c} title={`${c} ${fmt(v)}`} style={{ flexGrow: v, background: ["#5E2A35", "#B5727A", "#7E9A86", "#B4664A", "#B8B2A6", "#232822"][i % 6] }} />)}
            </div>
            {isOpen && <ul className="px-4 pb-3">
              {rows.map(r => (
                <li key={r.id} className="grid grid-cols-[1fr_auto] gap-x-3 border-t border-dashed border-ink/15 py-2 text-[14px]">
                  <span>{r.category} <span className="text-ink/50">· {r.vendor}</span></span>
                  <span className="num">{fmt(r.amount)}</span>
                  <span className="num text-[12px] text-ink/50">{r.date} · {r.type}</span>
                  <span className={`text-[12px] ${r.status === "آجل" ? "text-clay" : "text-ink/50"}`}>{r.status}</span>
                </li>))}
            </ul>}
          </div>
        )
      })}
    </div>
  )
}

function EventDetail({ back }: { back: () => void }) {
  const d = snap.eventDetail; const ev = d as unknown as Ev
  const lines = [["العقد", d.revenue], ["المحصّل", d.collected], ["المتبقي", d.revenue - d.collected], ["المصروف", d.expensesTotal], ["الهامش", d.revenue - d.expensesTotal]] as const
  return (
    <div className="space-y-6">
      <button onClick={back} className="rounded-[6px] border border-ink/20 px-3 py-1 text-sm">→ رجوع</button>
      <Curtain list={[ev]} tall />
      <header><h1 className="font-display text-2xl">{d.name}</h1>
        <p className="text-ink/60">{d.city} · {d.location} · <span className="num">{d.date} · {d.attendees}</span> ضيف</p></header>
      <section className="rounded-[6px] bg-surface p-4">
        <h2 className="font-display mb-2">سطور الدفتر</h2>
        {lines.map(([k, v]) => <div key={k} className="flex justify-between border-b border-dashed border-ink/15 py-2"><span>{k}</span><span className="num">{fmt(v)} AED</span></div>)}
        <p className="num mt-2 text-sm text-ink/60">التحصيل {d.readiness.collection}% · الموردين {d.readiness.vendors.confirmed}/{d.readiness.vendors.total}</p>
      </section>
      <section className="rounded-[6px] bg-surface p-4">
        <h2 className="font-display mb-3">الخيط الزمني</h2>
        <ol className="relative border-s-2 border-dashed border-wine/40 ps-5">
          {d.timeline.map(t => <li key={t.what} className="relative mb-4">
            <span className={`absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-wine ${t.done ? "bg-wine" : "bg-surface"}`} />
            <div>{t.what}</div><div className="text-sm text-ink/50">{t.when}{t.done ? " · تم" : " · معلّق"}</div></li>)}
        </ol>
      </section>
      <section className="rounded-[6px] bg-surface p-4">
        <h2 className="font-display mb-2">المستندات</h2>
        {d.documents.map(x => <div key={x.ref} className="flex justify-between py-1.5"><span>{x.name} <span className="num text-ink/50">{x.ref}</span></span><span className="text-sm">{x.status}</span></div>)}
      </section>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState<"home" | "event" | "exp">(() => (new URLSearchParams(location.search).get("v") as "home") || "home")
  const totalRev = events.reduce((s, e) => s + e.revenue, 0), totalCol = events.reduce((s, e) => s + e.collected, 0)
  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl overflow-x-hidden px-4 pb-24 pt-5">
      <header className="mb-5 flex items-baseline justify-between">
        <h1 className="font-display text-xl text-wine">Golden Touch</h1>
        <span className="num text-[11px] text-ink/50">{snap.generatedAtLocal}</span>
      </header>
      {tab === "home" && <div className="space-y-6">
        <section>
          <h2 className="font-display text-lg">ستارة الأسبوع</h2>
          <p className="mb-3 text-sm text-ink/60">عرض الشريحة = قيمة العقد · الجزء الغامق = المحصّل · <span className="num">{fmt(totalCol)} / {fmt(totalRev)}</span></p>
          <Curtain list={events} onPick={() => setTab("event")} />
          <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-ink/70">
            {[["#B5727A", "قيد التجهيز"], ["#7E9A86", "تحصيل ≥ 80%"], ["#B4664A", "ناقصها دفعة"], ["#B39A5E", "خيط: الأقرب للاكتمال"]].map(([c, l]) =>
              <span key={l} className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-[2px]" style={{ background: c }} />{l}</span>)}
          </div>
        </section>
        <section><h2 className="font-display mb-2 text-lg">دفتر المصاريف</h2><Ledger items={snap.expenses} /></section>
      </div>}
      {tab === "event" && <EventDetail back={() => setTab("home")} />}
      {tab === "exp" && <section><h2 className="font-display mb-2 text-lg">المصاريف</h2>
        <p className="num mb-3 text-sm text-ink/60">{snap.expenses.length} سطر معروض من {fmt(snap.summary.expenses.totalRows)} · {fmt(snap.expenses.reduce((s, x) => s + x.amount, 0))} AED</p>
        <Ledger items={snap.expenses} full /></section>}
      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-ink/10 bg-surface py-2">
        {([["home", "الرئيسية"], ["event", "ملف السهرة"], ["exp", "المصاريف"]] as const).map(([k, l]) =>
          <button key={k} onClick={() => setTab(k)} className={`rounded-[6px] px-4 py-1.5 font-display text-sm ${tab === k ? "bg-wine text-white" : ""}`}>{l}</button>)}
      </nav>
    </div>
  )
}
