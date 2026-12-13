/** Markets the rule builder, community and market pages cover. Safe to import on the client. */
export type MarketKey = "us" | "uk" | "crypto" | "gold" | "silver" | "forex" | "global";
export type AssetInfo = { sym: string; slug: string; name: string; short: string; market: MarketKey };

export const ASSET_LIST: AssetInfo[] = [
  { sym: "SPY", slug: "sp500", name: "S&P 500 (SPY)", short: "S&P 500", market: "us" },
  { sym: "QQQ", slug: "nasdaq-100", name: "Nasdaq 100 (QQQ)", short: "Nasdaq 100", market: "us" },
  { sym: "IWM", slug: "us-small-caps", name: "US small caps (IWM)", short: "US small caps", market: "us" },
  { sym: "ISF.L", slug: "ftse-100", name: "FTSE 100 (ISF)", short: "FTSE 100", market: "uk" },
  { sym: "BTC-USD", slug: "bitcoin", name: "Bitcoin (BTC)", short: "Bitcoin", market: "crypto" },
  { sym: "GLD", slug: "gold", name: "Gold (GLD)", short: "Gold", market: "gold" },
  { sym: "GC=F", slug: "gold-futures", name: "Gold futures (GC)", short: "Gold futures", market: "gold" },
  { sym: "SLV", slug: "silver", name: "Silver (SLV)", short: "Silver", market: "silver" },
  { sym: "SI=F", slug: "silver-futures", name: "Silver futures (SI)", short: "Silver futures", market: "silver" },
  { sym: "GBPUSD=X", slug: "gbp-usd", name: "Pound vs dollar (GBP/USD)", short: "GBP/USD", market: "forex" },
  { sym: "EURUSD=X", slug: "eur-usd", name: "Euro vs dollar (EUR/USD)", short: "EUR/USD", market: "forex" },
  { sym: "USDJPY=X", slug: "usd-jpy", name: "Dollar vs yen (USD/JPY)", short: "USD/JPY", market: "forex" },
  { sym: "EURGBP=X", slug: "eur-gbp", name: "Euro vs pound (EUR/GBP)", short: "EUR/GBP", market: "forex" },
  { sym: "AUDUSD=X", slug: "aud-usd", name: "Australian dollar vs dollar (AUD/USD)", short: "AUD/USD", market: "forex" },
  { sym: "USDCAD=X", slug: "usd-cad", name: "Dollar vs Canadian dollar (USD/CAD)", short: "USD/CAD", market: "forex" },
  { sym: "USDCHF=X", slug: "usd-chf", name: "Dollar vs Swiss franc (USD/CHF)", short: "USD/CHF", market: "forex" },
  { sym: "NZDUSD=X", slug: "nzd-usd", name: "New Zealand dollar vs dollar (NZD/USD)", short: "NZD/USD", market: "forex" },
  { sym: "EFA", slug: "developed-ex-us", name: "Developed ex-US (EFA)", short: "Developed ex-US", market: "global" },
  { sym: "EEM", slug: "emerging-markets", name: "Emerging markets (EEM)", short: "Emerging markets", market: "global" },
  { sym: "TLT", slug: "long-treasuries", name: "Long Treasuries (TLT)", short: "Long Treasuries", market: "global" },
  { sym: "IEF", slug: "treasuries-7-10y", name: "7-10y Treasuries (IEF)", short: "7-10y Treasuries", market: "global" },
  { sym: "VNQ", slug: "us-property", name: "US property (VNQ)", short: "US property", market: "global" },
];
export const SYMS = ASSET_LIST.map((a) => a.sym);
export const assetInfo = (sym: string) => ASSET_LIST.find((a) => a.sym === sym);
export const assetBySlug = (slug: string) => ASSET_LIST.find((a) => a.slug === slug);

export const MARKETS: { key: Exclude<MarketKey, "global">; name: string; blurb: string; lead: string; yahoo: string; feeds: { name: string; url: string }[] }[] = [
  { key: "us", name: "US stocks", lead: "SPY", yahoo: "SPY", blurb: "The S&P 500, the Nasdaq 100 and US small caps.",
    feeds: [{ name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=SPY,QQQ,%5EGSPC&region=US&lang=en-US" }, { name: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html" }] },
  { key: "uk", name: "UK stocks", lead: "ISF.L", yahoo: "%5EFTSE", blurb: "The FTSE 100, through the iShares ISF fund.",
    feeds: [{ name: "BBC Business", url: "https://feeds.bbci.co.uk/news/business/rss.xml" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EFTSE,ISF.L&region=GB&lang=en-GB" }] },
  { key: "crypto", name: "Crypto", lead: "BTC-USD", yahoo: "BTC-USD", blurb: "Bitcoin, priced in US dollars.",
    feeds: [{ name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=BTC-USD,ETH-USD&region=US&lang=en-US" }] },
  { key: "gold", name: "Gold", lead: "GLD", yahoo: "GLD", blurb: "Gold, through the GLD fund and COMEX gold futures.",
    feeds: [{ name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=GC%3DF,GLD&region=US&lang=en-US" }, { name: "FXStreet", url: "https://www.fxstreet.com/rss/news" }] },
  { key: "silver", name: "Silver", lead: "SLV", yahoo: "SLV", blurb: "Silver, through the SLV fund and COMEX silver futures.",
    feeds: [{ name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=SI%3DF,SLV&region=US&lang=en-US" }, { name: "FXStreet", url: "https://www.fxstreet.com/rss/news" }] },
  { key: "forex", name: "Forex", lead: "GBPUSD=X", yahoo: "GBPUSD%3DX", blurb: "Eight major currency pairs, from GBP/USD to USD/JPY.",
    feeds: [{ name: "FXStreet", url: "https://www.fxstreet.com/rss/news" }, { name: "Yahoo Finance", url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=GBPUSD%3DX,EURUSD%3DX,USDJPY%3DX&region=GB&lang=en-GB" }] },
];
export const marketOf = (k: string) => MARKETS.find((m) => m.key === k);
export const MARKET_KEYS = MARKETS.map((m) => m.key);
