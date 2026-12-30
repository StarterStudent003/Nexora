insert into public.instruments (symbol, name, asset_class, provider, provider_symbol, price_decimals) values
('BTCUSD','Bitcoin / US Dollar','crypto','coinbase','BTC-USD',2),
('ETHUSD','Ethereum / US Dollar','crypto','coinbase','ETH-USD',2),
('SOLUSD','Solana / US Dollar','crypto','coinbase','SOL-USD',2),
('LTCUSD','Litecoin / US Dollar','crypto','coinbase','LTC-USD',2),
('EURUSD','Euro / US Dollar','forex',null,null,5),
('GBPUSD','British Pound / US Dollar','forex',null,null,5),
('USDJPY','US Dollar / Japanese Yen','forex',null,null,3),
('AUDUSD','Australian Dollar / US Dollar','forex',null,null,5),
('USDCAD','US Dollar / Canadian Dollar','forex',null,null,5),
('USDCHF','US Dollar / Swiss Franc','forex',null,null,5),
('NZDUSD','New Zealand Dollar / US Dollar','forex',null,null,5),
('XAUUSD','Gold / US Dollar','metal',null,null,2),
('XAGUSD','Silver / US Dollar','metal',null,null,3),
('NAS100','Nasdaq 100','index',null,null,2),
('US30','Dow Jones 30','index',null,null,2),
('SPX500','S&P 500','index',null,null,2)
on conflict (symbol) do update set name = excluded.name, asset_class = excluded.asset_class,
  provider = excluded.provider, provider_symbol = excluded.provider_symbol, price_decimals = excluded.price_decimals;
