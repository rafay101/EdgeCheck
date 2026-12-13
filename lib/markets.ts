/** Markets the rule builder, community and market pages cover. Safe to import on the client. */
export type MarketKey = "us" | "uk" | "crypto" | "gold" | "forex" | "global";
export type AssetInfo = { sym: string; name: string; short: string; market: MarketKey };

export const ASSET_LIST: AssetInfo[] = [
  { sym: "SPY", name: "S&P 500 (SPY)", short: "S&P 500", market: "us" },
  { sym: "QQQ", name: "Nasdaq 100 (QQQ)", short: "Nasdaq 100", market: "us" },
  { sym: "IWM", name: "US small caps (IWM)", short: "US small caps", market: "us" },
  { sym: "ISF.L", name: "FTSE 100 (ISF)", short: "FTSE 100", market: "uk" },
  { sym: "BTC-USD", name: "Bitcoin (BTC)", short: "Bitcoin", market: "crypto" },
  { sym: "GLD", name: "Gold (GLD)", short: "Gold", market: "gold" },
  { sym: "GBPUSD=X", name: "Pound vs dollar (GBP/USD)", short: "GBP/USD", market: "forex" },
  { sym: "EURUSD=X", name: "Euro vs dollar (EUR/USD)", short: "EUR/USD", market: "forex" },
  { sym: "EFA", name: "Developed ex-US (EFA)", short: "Developed ex-US", market: "global" },
  { sym: "EEM", name: "Emerging markets (EEM)", short: "Emerging markets", market: "global" },
  { sym: "TLT", name: "Long Treasuries (TLT)", short: "Long Treasuries", market: "global" },
  { sym: "IEF", name: "7-10y Treasuries (IEF)", short: "7-10y Treasuries", market: "global" },
  { sym: "VNQ", name: "US property (VNQ)", short: "US property", market: "global" },
];
export const SYMS = ASSET_LIST.map((a) => a.sym);
export const assetInfo = (sym: string) => ASSET_LIST.find((a) => a.sym === sym);

export const MARKETS: { key: Exclude<MarketKey, "global">; name: string; blurb: string; lead: string; yahoo: string; feeds: { name: string; url: string }[] }[] = [
  { key: "us", name: "US stocks", lead: "SPY", yahoo: "SPY", blurb: "The S&P 500, the Nasdaq 100 and US small caps.",
    feeds: [{ name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=SPY,QQQ,%5EGSPC&region=US&lang=en-US" }, { name: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" }] },
  { key: "uk", name: "UK stocks", lead: "ISF.L", yahoo: "%5EFTSE", blurb: "The FTSE 100, through the iShares ISF fund.",
    feeds: [{ name: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EFTSE,ISF.L&region=GB&lang=en-GB" }] },
  { key: "crypto", name: "Crypto", lead: "BTC-USD", yahoo: "BTC-USD", blurb: "Bitcoin, priced in US dollars.",
    feeds: [{ name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=BTC-USD,ETH-USD&region=US&lang=en-US" }] },
  { key: "gold", name: "Gold", lead: "GLD", yahoo: "GLD", blurb: "Gold, through the GLD fund.",
    feeds: [{ name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=GC%3DF,GLD&region=US&lang=en-US" }, { name: "FXStreet", url: "https://www.fxstreet.com/rss/news" }] },
  { key: "forex", name: "Forex", lead: "GBPUSD=X", yahoo: "GBPUSD%3DX", blurb: "The pound and the euro against the US dollar.",
    feeds: [{ name: "FXStreet", url: "https://www.fxstreet.com/rss/news" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=GBPUSD%3DX,EURUSD%3DX&region=GB&lang=en-GB" }] },
];
export const marketOf = (k: string) => MARKETS.find((m) => m.key === k);
export const MARKET_KEYS = MARKETS.map((m) => m.key);
