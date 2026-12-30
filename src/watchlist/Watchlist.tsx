import { motion } from 'framer-motion'
import { SYMBOLS, type Sym } from '../configuration/markets'
import type { Quotes } from '../services/marketData'
export default function Watchlist({ quotes, active, pick }: { quotes: Quotes; active: Sym; pick: (s: Sym) => void }) {
  return (
    <nav className="glass row rounded-[26px] p-2 shadow-2xl" aria-label="Watchlist">
      {(Object.keys(SYMBOLS) as Sym[]).map(s => {
        const q = quotes[s], up = q.change >= 0, color = up ? 'var(--up)' : 'var(--down)'
        const min = Math.min(...q.spark), span = Math.max(...q.spark) - min || 1
        return (
          <button key={s} onClick={() => pick(s)} className="relative shrink-0 w-32 text-left rounded-2xl px-3 py-1.5">
            {s === active && <motion.span layoutId="sel" className="absolute inset-0 rounded-2xl border border-[var(--cyan)] bg-amber-700/10" />}
            <div className="flex justify-between text-xs font-semibold"><span>{s}</span><span style={{ color }}>{up ? '▲' : '▼'}</span></div>
            <div className="text-sm tabular-nums">{q.price.toFixed(SYMBOLS[s][1]).replace('NaN', '--')}</div>
            <div className="flex justify-between items-center text-[11px]" style={{ color }}>
              {q.change.toFixed(2).replace('NaN', '--')}%
              <svg width="48" height="14"><polyline fill="none" stroke={color} points={q.spark.map((v, i) => `${i * 2},${13 - (v - min) / span * 12}`).join(' ')} /></svg>
            </div>
          </button>
        )
      })}
    </nav>
  )
}
