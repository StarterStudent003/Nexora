import { SYMBOLS, FRAMES, type Sym, type Frame } from '../configuration/markets'
import type { UTCTimestamp } from 'lightweight-charts'
export type Candle = { time: UTCTimestamp; open: number; high: number; low: number; close: number }
export type Quote = { price: number; change: number; spark: number[] }
export type Quotes = Record<Sym, Quote>
export interface MarketData {
  label: string
  history(s: Sym, f: Frame): Promise<Candle[]>
  subscribe(cb: (q: Quotes) => void): () => void
}
const names = Object.keys(SYMBOLS) as Sym[]
const state = Object.fromEntries(names.map(s => [s, { price: SYMBOLS[s][0], change: 0, spark: [SYMBOLS[s][0]] }])) as unknown as Quotes
const listeners = new Set<(q: Quotes) => void>()
let timer: number | undefined
function tick() {
  for (const s of names) {
    const price = state[s].price * (1 + (Math.random() - 0.5) * 0.0004)
    state[s] = { price, change: (price / SYMBOLS[s][0] - 1) * 100, spark: [...state[s].spark, price].slice(-24) }
  }
  listeners.forEach(l => l({ ...state }))
}
/** DEVELOPMENT ADAPTER: random prices, NOT market data. Swap for a real provider here. */
export const marketData: MarketData = {
  label: 'Simulated data',
  async history(s, f) {
    const step = FRAMES[f], now = Math.floor(Date.now() / 1000 / step) * step
    let close = state[s].price
    const out: Candle[] = []
    for (let i = 0; i < 300; i++) {
      const vol = close * 0.00015 * Math.sqrt(step / 60)
      const open = close + (Math.random() - 0.5) * vol * 2
      out.push({ time: (now - i * step) as UTCTimestamp, open, close, high: Math.max(open, close) + Math.random() * vol, low: Math.min(open, close) - Math.random() * vol })
      close = open
    }
    return out.reverse()
  },
  subscribe(cb) {
    listeners.add(cb); cb({ ...state })
    timer ??= window.setInterval(tick, 1000)
    return () => { listeners.delete(cb); if (!listeners.size) { clearInterval(timer); timer = undefined } }
  },
}
