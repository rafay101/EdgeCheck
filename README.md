# EdgeCheck

Honest backtests of 38 trading strategies (2008–2026): trend following, momentum rotation, risk parity, mean reversion, calendar effects, popular indicators, chart patterns and a few new ideas. Every result includes costs, a two-half out-of-sample check, a buy & hold benchmark and a deflated Sharpe ratio.

- Site: Next.js static export (`npm run build`), deploys on Vercel.
- Data refresh: `npm run backtest` (Python 3 with pandas, numpy, scipy; downloads daily prices from Yahoo Finance into `backtest/data`, writes `data/results.json`).

Educational research only, not financial advice.
