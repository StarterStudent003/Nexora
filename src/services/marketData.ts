import { SYMBOLS, FRAMES, type Sym, type Frame } from '../configuration/markets'
import type { UTCTimestamp } from 'lightweight-charts'
export type Candle = { time: UTCTimestamp; open: number; high: number; low: number; close: number }
export type Quote = { price: number; open: number; change: number; spark: number[] }
export type Quotes = Record<Sym, Quote>
export interface MarketData {
  label: string
  history(s: Sym, f: Frame): Promise<Candle[]>
  subscribe(cb: (q: Quotes) => void): () => void
}
const names = Object.keys(SYMBOLS) as Sym[]
const id = (s: Sym) => s.replace('USD', '-USD')
const state = Object.fromEntries(names.map(s => [s, { price: NaN, open: NaN, change: NaN, spark: [] }])) as unknown as Quotes
const seen: Partial<Record<Sym, number>> = {}
let poller: number | undefined
const listeners = new Set<(q: Quotes) => void>()
let socket: WebSocket | undefined, timer: number | undefined, dirty = false, lastMessage = 0

function connect() {
  const ws = new WebSocket('wss://ws-feed.exchange.coinbase.com')
  socket = ws
  lastMessage = Date.now()
  ws.onopen = () => ws.send(JSON.stringify({ type: 'subscribe', product_ids: names.map(id), channels: ['ticker', 'heartbeat'] }))
  ws.onmessage = e => {
    lastMessage = Date.now()
    const m = JSON.parse(e.data)
    if (m.type !== 'ticker') return
    const s = String(m.product_id).replace('-', '') as Sym
    const price = Number(m.price), open = Number(m.open_24h)
    if (!names.includes(s) || !price || !open) return
    seen[s] = Date.now()
    state[s] = { price, open, change: (price / open - 1) * 100, spark: [...(state[s]?.spark ?? []), price].slice(-24) }
    dirty = true
    marketData.label = 'Coinbase live, 24h change'
  }
  ws.onclose = () => {
    if (socket !== ws || !listeners.size) return
    marketData.label = 'Disconnected, prices are stale'
    dirty = true
    window.setTimeout(() => { if (socket === ws && listeners.size) connect() }, 3000)
  }
}
function flush() {
  if (socket?.readyState === WebSocket.OPEN && Date.now() - lastMessage > 15000) socket.close()
  if (!dirty) return
  dirty = false
  listeners.forEach(l => l({ ...state }))
}
// Backup when the live socket is slow or blocked
async function poll() {
  await Promise.all(names.map(async s => {
    if (Date.now() - (seen[s] ?? 0) < 10000) return
    try {
      const r = await fetch('https://api.exchange.coinbase.com/products/' + id(s) + '/stats', { signal: AbortSignal.timeout(8000) })
      if (!r.ok) throw new Error('Coinbase ' + r.status)
      const d = await r.json(), price = Number(d.last), open = Number(d.open)
      if (!price || !open) return
      state[s] = { price, open, change: (price / open - 1) * 100, spark: [...state[s].spark, price].slice(-24) }
      marketData.label = 'Coinbase, checked every 10s'
    } catch { marketData.label = 'Cannot reach Coinbase' }
    dirty = true
  }))
}
export const marketData: MarketData = {
  label: 'Connecting to Coinbase',
  async history(s, f) {
    const r = await fetch(`https://api.exchange.coinbase.com/products/${id(s)}/candles?granularity=${FRAMES[f]}`, { signal: AbortSignal.timeout(10000) })
    if (!r.ok) throw new Error('Coinbase ' + r.status)
    const rows = await r.json() as number[][] // [time, low, high, open, close, volume], newest first
    if (!rows.length) throw new Error('No candles')
    return rows.map(([time, low, high, open, close]) => ({ time: time as UTCTimestamp, open, high, low, close })).reverse()
  },
  subscribe(cb) {
    listeners.add(cb)
    cb({ ...state })
    if (timer === undefined) { connect(); timer = window.setInterval(flush, 1000); poll(); poller = window.setInterval(poll, 10000) }
    return () => {
      listeners.delete(cb)
      if (!listeners.size) { clearInterval(timer); clearInterval(poller); timer = undefined; socket?.close(); socket = undefined }
    }
  },
}
