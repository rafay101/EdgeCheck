"""Download daily OHLC (adjusted) from Yahoo Finance into data/<SYM>.csv."""
import json, sys, time, urllib.request, urllib.parse, os
import pandas as pd

SYMS = ["SPY","QQQ","IWM","EFA","EEM","TLT","IEF","GLD","VNQ","SHY","DBC","AGG","LQD","HYG","VGK","EWJ","VWO","BND","GSG",
        "XLK","XLF","XLE","XLV","XLY","XLP","XLI","XLU","XLB","^VIX","^VIX3M",
        "AAPL","JPM","KO","XOM","CROX","YETI","ETSY","ALK","PLAY","SFIX","ASTE","GPRO"]
OUT = os.path.join(os.path.dirname(__file__), "data")
p2 = int(time.time())
for s in SYMS:
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(s)}?period1=1009843200&period2={p2}&interval=1d&events=div,split"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    r = json.load(urllib.request.urlopen(req, timeout=30))["chart"]["result"][0]
    q = r["indicators"]["quote"][0]
    adj = r["indicators"].get("adjclose", [{}])[0].get("adjclose") or q["close"]
    df = pd.DataFrame({"date": pd.to_datetime(r["timestamp"], unit="s").normalize(),
                       "open": q["open"], "high": q["high"], "low": q["low"], "close": q["close"], "adj": adj}).dropna()
    f = df["adj"] / df["close"]
    for c in ["open", "high", "low"]:
        df[c] = df[c] * f
    df["close"] = df["adj"]
    df.drop(columns="adj").drop_duplicates("date").to_csv(os.path.join(OUT, s.replace("^", "") + ".csv"), index=False)
    print(s, len(df), df["date"].iloc[0].date())
    time.sleep(0.3)
