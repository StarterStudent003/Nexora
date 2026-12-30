export const SYMBOLS = { XAUUSD: [2650, 2], GBPUSD: [1.27, 5], EURUSD: [1.08, 5], USDJPY: [150, 3], AUDUSD: [0.66, 5], USDCAD: [1.36, 5], BTCUSD: [95000, 1], ETHUSD: [3300, 2] } as const
export type Sym = keyof typeof SYMBOLS
export const FRAMES = { '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1H': 3600, '2H': 7200, '4H': 14400, '1D': 86400 } as const
export type Frame = keyof typeof FRAMES
