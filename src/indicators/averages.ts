import type { Candle } from '../services/marketData'
export const sma = (d: Candle[], n: number) => d.slice(n - 1).map((c, i) => ({ time: c.time, value: d.slice(i, i + n).reduce((a, x) => a + x.close, 0) / n }))
export const ema = (d: Candle[], n: number) => { let v = d[0]?.close ?? 0; return d.map(c => ({ time: c.time, value: (v += (c.close - v) * 2 / (n + 1)) })) }
