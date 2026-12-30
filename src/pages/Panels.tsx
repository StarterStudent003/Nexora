import { useState } from 'react'
import { SYMBOLS, type Sym } from '../configuration/markets'
import type { Quotes } from '../services/marketData'
const SESSIONS = [['Sydney', 'Australia/Sydney', 7, 16], ['Tokyo', 'Asia/Tokyo', 9, 18], ['London', 'Europe/London', 8, 17], ['New York', 'America/New_York', 8, 17]] as const

function Sessions() {
  return <>{SESSIONS.map(([name, timeZone, from, to]) => {
    const t = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
    const hour = Number(t.match(/(\d\d):/)?.[1])
    const open = !t.startsWith('Sat') && !t.startsWith('Sun') && hour >= from && hour < to
    return <div key={name} className="flex justify-between py-2 border-b border-[var(--line)]"><span>{name} <small>{t}</small></span><span style={{ color: open ? 'var(--up)' : 'var(--down)' }}>{open ? 'Open' : 'Closed'}</span></div>
  })}<p className="text-[11px] mt-2">Usual forex hours in local time. Holidays are not included.</p></>
}

export default function Panel({ tab, quotes, pick }: { tab: 'markets' | 'sessions'; quotes: Quotes; pick: (s: Sym) => void }) {
  const [find, setFind] = useState('')
  return (
    <section className="absolute inset-0 z-20 overflow-auto rounded-xl bg-[var(--bg)] p-3 text-sm">
      {tab === 'sessions' ? <Sessions /> : <>
        <input value={find} onChange={e => setFind(e.target.value)} placeholder="Search symbols" className="glass w-full rounded-lg p-2 mb-2 text-base" />
        {(Object.keys(SYMBOLS) as Sym[]).filter(s => s.includes(find.trim().toUpperCase())).map(s =>
          <button key={s} onClick={() => pick(s)} className="flex justify-between w-full py-3 border-b border-[var(--line)]"><b>{s}</b><span>{quotes[s].price.toFixed(SYMBOLS[s][1]).replace('NaN', '--')} ({quotes[s].change.toFixed(2).replace('NaN', '--')}%)</span></button>)}
      </>}
    </section>
  )
}
