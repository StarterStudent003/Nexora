// [unused, price decimals]
export const SYMBOLS = { BTCUSD: [0, 2], ETHUSD: [0, 2], SOLUSD: [0, 2], LTCUSD: [0, 2] } as const
export type Sym = keyof typeof SYMBOLS
export const FRAMES = { '1m': 60, '5m': 300, '15m': 900, '1H': 3600, '6H': 21600, '1D': 86400 } as const
export type Frame = keyof typeof FRAMES
