import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createChart, CandlestickSeries, LineSeries, AreaSeries, BarSeries, type IChartApi, type ISeriesApi, type Logical } from 'lightweight-charts'
import { marketData, type Candle } from '../services/marketData'
import { sma, ema, heikin } from '../indicators/averages'
import { SYMBOLS, FRAMES, type Sym, type Frame } from '../configuration/markets'

export type Kind = 'Candles' | 'Line' | 'Area' | 'Bars' | 'Heikin Ashi'
export type Tool = 'cross' | 'trend' | 'level' | 'rect' | 'fib' | 'vline' | 'ray'
type Pt = { x: number; p: number }
export type Drawing = { tool: Tool; a: Pt; b: Pt }
type Props = { symbol: Sym; frame: Frame; kind: Kind; showSma: boolean; showEma: boolean; grid: boolean; tool: Tool; drawings: Drawing[]; onDraw: (d: Drawing) => void }

export default function Chart(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const api = useRef<{ chart: IChartApi; series: ISeriesApi<'Candlestick' | 'Line' | 'Area' | 'Bar'> }>()
  const [status, setStatus] = useState('Loading chart…')
  const [first, setFirst] = useState<Pt>()
  const [, redraw] = useState(0)
  const bump = () => redraw(n => n + 1)
  const [legend, setLegend] = useState('')

  useEffect(() => setFirst(undefined), [p.tool, p.symbol, p.frame])
  useEffect(() => {
    let off = () => {}, dead = false
    let hover: Candle | undefined
    const show = (c: Candle) => setLegend((['open', 'high', 'low', 'close'] as const).map(k => k[0].toUpperCase() + ' ' + c[k].toFixed(SYMBOLS[p.symbol][1])).join('  '))
    setStatus('Loading chart…')
    const grid = { color: p.grid ? 'rgba(197,160,89,.08)' : 'transparent' }
    const chart = createChart(box.current!, { autoSize: true, layout: { background: { color: 'transparent' }, textColor: '#747474' }, grid: { vertLines: grid, horzLines: grid }, crosshair: { mode: 0 }, timeScale: { timeVisible: true } })
    const priceFormat = { type: 'price' as const, precision: SYMBOLS[p.symbol][1], minMove: 10 ** -SYMBOLS[p.symbol][1] }
    const series = p.kind === 'Candles' || p.kind === 'Heikin Ashi'
      ? chart.addSeries(CandlestickSeries, { priceFormat, upColor: '#16A36A', downColor: '#DC4848', wickUpColor: '#16A36A', wickDownColor: '#DC4848', borderVisible: false })
      : p.kind === 'Bars' ? chart.addSeries(BarSeries, { priceFormat, upColor: '#16A36A', downColor: '#DC4848' })
      : p.kind === 'Line' ? chart.addSeries(LineSeries, { priceFormat, color: '#A6813D' })
      : chart.addSeries(AreaSeries, { priceFormat, lineColor: '#C5A059', topColor: 'rgba(197,160,89,.35)', bottomColor: 'transparent' })
    api.current = { chart, series }
    const view = (d: Candle[]) => p.kind === 'Heikin Ashi' ? heikin(d) : p.kind === 'Line' || p.kind === 'Area' ? d.map(c => ({ time: c.time, value: c.close })) : d
    marketData.history(p.symbol, p.frame).then(data => {
      if (dead) return
      series.setData(view(data)); show(data[data.length - 1])
      chart.subscribeCrosshairMove(e => { hover = data.find(c => c.time === e.time); show(hover ?? data[data.length - 1]) })
      const avg = (on: boolean, color: string, values: ReturnType<typeof sma>) => {
        if (!on) return undefined
        const l = chart.addSeries(LineSeries, { color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false }); l.setData(values); return l
      }
      const s = avg(p.showSma, '#c9a45c', sma(data, 20)), e = avg(p.showEma, '#b978ff', ema(data, 50))
      setStatus('')
      off = marketData.subscribe(q => {
        const price = q[p.symbol].price, step = FRAMES[p.frame]
        if (!price) return
        const time = (Math.floor(Date.now() / 1000 / step) * step) as Candle['time']
        const last = data[data.length - 1]
        if (time > last.time) data.push({ time, open: price, high: price, low: price, close: price })
        else Object.assign(last, { close: price, high: Math.max(last.high, price), low: Math.min(last.low, price) })
        series.update(view(data)[data.length - 1]); show(hover ?? data[data.length - 1])
        s?.update(sma(data.slice(-20), 20)[0]); e?.update(ema(data, 50)[data.length - 1])
        bump()
      })
      bump()
    }).catch(() => setStatus('Could not load prices. Change symbol to retry.'))
    chart.timeScale().subscribeVisibleLogicalRangeChange(bump)
    return () => { dead = true; off(); api.current = undefined; chart.remove() }
  }, [p.symbol, p.frame, p.kind, p.showSma, p.showEma, p.grid])

  const tap = (e: PointerEvent<SVGSVGElement>) => {
    const a = api.current; if (!a || p.tool === 'cross') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = a.chart.timeScale().coordinateToLogical(e.clientX - r.left), price = a.series.coordinateToPrice(e.clientY - r.top)
    if (x === null || price === null) return
    const pt = { x, p: price }
    if (p.tool === 'level' || p.tool === 'vline') p.onDraw({ tool: p.tool, a: pt, b: pt })
    else if (!first) setFirst(pt)
    else { p.onDraw({ tool: p.tool, a: first, b: pt }); setFirst(undefined) }
  }
  const X = (q: Pt) => api.current?.chart.timeScale().logicalToCoordinate(q.x as Logical) ?? -999
  const Y = (v: number) => api.current?.series.priceToCoordinate(v) ?? -999
  const width = api.current?.chart.timeScale().width() ?? 0

  return (
    <div className="relative flex-1 min-h-0" onPointerMove={bump}>
      <div ref={box} className="absolute inset-0" />
      <svg className="absolute inset-0 w-full h-full z-10" style={{ pointerEvents: p.tool === 'cross' ? 'none' : 'auto', touchAction: 'none' }} onPointerDown={tap}>
        <svg width={width} height="100%" stroke="#A6813D" fill="none">
          {p.drawings.map((d, i) => d.tool === 'level' ? <line key={i} x1="0" x2="100%" y1={Y(d.a.p)} y2={Y(d.a.p)} />
            : d.tool === 'vline' ? <line key={i} x1={X(d.a)} x2={X(d.a)} y1="0" y2="100%" />
            : d.tool === 'ray' ? <line key={i} x1={X(d.a)} y1={Y(d.a.p)} x2={X(d.a) + (X(d.b) - X(d.a)) * 100} y2={Y(d.a.p) + (Y(d.b.p) - Y(d.a.p)) * 100} />
            : d.tool === 'trend' ? <line key={i} x1={X(d.a)} y1={Y(d.a.p)} x2={X(d.b)} y2={Y(d.b.p)} />
            : d.tool === 'rect' ? <rect key={i} x={Math.min(X(d.a), X(d.b))} y={Math.min(Y(d.a.p), Y(d.b.p))} width={Math.abs(X(d.b) - X(d.a))} height={Math.abs(Y(d.b.p) - Y(d.a.p))} fill="rgba(166,129,61,.08)" />
            : <g key={i} stroke="#c9a45c">{[0, .236, .382, .5, .618, .786, 1].map(f => { const y = Y(d.b.p + (d.a.p - d.b.p) * f); return <g key={f}><line x1={X(d.a)} x2={X(d.b)} y1={y} y2={y} /><text x={Math.max(X(d.a), X(d.b)) + 4} y={y + 3} fontSize="9" fill="#c9a45c" stroke="none">{f}</text></g> })}</g>)}
          {first && <circle cx={X(first)} cy={Y(first.p)} r="4" />}
        </svg>
      </svg>
      <div className="absolute left-2 top-1 z-10 pointer-events-none text-[10px] tabular-nums">{legend}</div>
      {status && <div className="absolute inset-0 grid place-content-center text-sm animate-pulse">{status}</div>}
    </div>
  )
}
