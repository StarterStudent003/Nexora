import { useEffect, useRef, useState } from 'react'
import { Crosshair, TrendingUp, Minus, Square, AlignJustify, Undo2, Redo2, Trash2, Maximize, Grid3x3 } from 'lucide-react'
import Chart, { type Kind, type Tool, type Drawing } from '../charts/Chart'
import Watchlist from '../watchlist/Watchlist'
import { marketData, type Quotes } from '../services/marketData'
import { SYMBOLS, FRAMES, type Sym, type Frame } from '../configuration/markets'

const TOOLS = [['cross', Crosshair, 'Crosshair'], ['trend', TrendingUp, 'Trend line (tap 2 points)'], ['level', Minus, 'Horizontal line'], ['rect', Square, 'Rectangle (tap 2 points)'], ['fib', AlignJustify, 'Fibonacci (tap 2 points)']] as const

export default function Dashboard() {
  const [quotes, setQuotes] = useState<Quotes>()
  const [symbol, setSymbol] = useState<Sym>('XAUUSD')
  const [frame, setFrame] = useState<Frame>('15m')
  const [kind, setKind] = useState<Kind>('Candles')
  const [tool, setTool] = useState<Tool>('cross')
  const [showSma, setSma] = useState(false), [showEma, setEma] = useState(false), [grid, setGrid] = useState(true)
  const [store, setStore] = useState<Record<string, { h: Drawing[][]; i: number }>>({})
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => marketData.subscribe(setQuotes), [])
  if (!quotes) return null

  const key = symbol + frame, hist = store[key] ?? { h: [[]], i: 0 }, drawings = hist.h[hist.i]
  const commit = (d: Drawing[]) => setStore({ ...store, [key]: { h: [...hist.h.slice(0, hist.i + 1), d], i: hist.i + 1 } })
  const move = (n: number) => setStore({ ...store, [key]: { ...hist, i: hist.i + n } })
  const q = quotes[symbol]
  const full = () => document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.()

  return (
    <div ref={root} className="h-[100dvh] flex flex-col gap-1.5 p-2 bg-[var(--bg)]">
      <header className="glass rounded-xl px-3 py-2 flex items-center gap-2">
        <img src="/assets/nexo.png" alt="" className="w-9 h-9" />
        <div className="mr-auto"><h1 className="font-bold tracking-[.2em] text-sm">NEXORA</h1><p className="text-[10px] text-[var(--gold)]">{marketData.label}</p></div>
        <select aria-label="Symbol" value={symbol} onChange={e => setSymbol(e.target.value as Sym)} className="bg-[#101d3d] rounded-lg p-1.5 text-sm">{Object.keys(SYMBOLS).map(s => <option key={s}>{s}</option>)}</select>
        <div className="text-right tabular-nums"><div className="text-sm font-semibold">{q.price.toFixed(SYMBOLS[symbol][1])}</div>
          <div className="text-[11px]" style={{ color: q.change >= 0 ? 'var(--up)' : 'var(--down)' }}>{(q.price - SYMBOLS[symbol][0]).toFixed(SYMBOLS[symbol][1])} ({q.change.toFixed(2)}%)</div></div>
      </header>
      <div className="row">
        {(Object.keys(FRAMES) as Frame[]).map(f => <button key={f} className={`btn ${f === frame ? 'on' : ''}`} onClick={() => setFrame(f)}>{f}</button>)}
        <select aria-label="Chart type" value={kind} onChange={e => setKind(e.target.value as Kind)} className="btn bg-[#101d3d]"><option>Candles</option><option>Line</option><option>Area</option></select>
        <button className={`btn ${showSma ? 'on' : ''}`} onClick={() => setSma(!showSma)}>SMA 20</button>
        <button className={`btn ${showEma ? 'on' : ''}`} onClick={() => setEma(!showEma)}>EMA 50</button>
        <button className={`btn ${grid ? 'on' : ''}`} title="Grid lines" onClick={() => setGrid(!grid)}><Grid3x3 size={16} /></button>
        <button className="btn" title="Full screen" onClick={full}><Maximize size={16} /></button>
      </div>
      <div className="row">
        {TOOLS.map(([id, Icon, name]) => <button key={id} title={name} aria-label={name} className={`btn ${tool === id ? 'on' : ''}`} onClick={() => setTool(id)}><Icon size={16} /></button>)}
        <button className="btn" title="Undo" disabled={!hist.i} onClick={() => move(-1)}><Undo2 size={16} /></button>
        <button className="btn" title="Redo" disabled={hist.i >= hist.h.length - 1} onClick={() => move(1)}><Redo2 size={16} /></button>
        <button className="btn" title="Remove drawings" disabled={!drawings.length} onClick={() => commit([])}><Trash2 size={16} /></button>
      </div>
      <main className="glass rounded-xl flex-1 min-h-0 flex flex-col">
        <Chart {...{ symbol, frame, kind, showSma, showEma, grid, tool, drawings }} onDraw={d => commit([...drawings, d])} />
      </main>
      <Watchlist quotes={quotes} active={symbol} pick={setSymbol} />
    </div>
  )
}
