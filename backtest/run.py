import json, math, time
import numpy as np, pandas as pd
from engine import *
import strategies as S

T0 = time.time()
cash = load("SHY").close.reindex(load("SPY").index).ffill().dropna()
cash_eq = cash / cash.iloc[0]

PORT = [
 # id, name, family, origin, fn, syms, freq, benchmark, rules
 ("bh_spy","S&P 500 buy & hold","Benchmark","Benchmark",lambda i,px:{"SPY":1},["SPY"],"M","SPY","Buy SPY and never sell."),
 ("6040","60/40 stocks/bonds","Benchmark","Classic",S.p_6040,["SPY","IEF"],"M","SPY","60% SPY, 40% IEF, rebalanced monthly."),
 ("perm","Permanent portfolio","Static allocation","Published (Browne)",S.p_perm,["SPY","TLT","GLD","SHY"],"M","SPY","25% each in SPY, TLT, GLD and SHY, rebalanced monthly."),
 ("allw","All-weather style","Static allocation","Published (Dalio-style)",S.p_allweather,["SPY","TLT","IEF","GLD","DBC"],"M","SPY","30% SPY, 40% TLT, 15% IEF, 7.5% GLD, 7.5% DBC, rebalanced monthly."),
 ("faber","10-month moving average (SPY)","Trend following","Published (Faber 2007)",S.p_faber_spy,["SPY"],"M","SPY","At each month end hold SPY if it closes above its 10-month (210-day) average, otherwise SHY."),
 ("d200","200-day moving average (SPY, daily)","Trend following","Published",S.p_200d,["SPY"],"D","SPY","Each day hold SPY if it closes above its 200-day average, otherwise SHY."),
 ("gtaa5","GTAA-5 trend per asset","Trend following","Published (Faber 2007)",S.p_gtaa5,["SPY","EFA","IEF","DBC","VNQ"],"M","SPY","20% each in SPY, EFA, IEF, DBC, VNQ; each slot holds its asset only while above its 10-month average, otherwise SHY."),
 ("gem","Dual momentum (GEM)","Momentum","Published (Antonacci 2014)",S.p_gem,["SPY","EFA","AGG"],"M","SPY","If SPY's 12-month return beats SHY's, hold the better of SPY and EFA over 12 months; otherwise AGG. Monthly."),
 ("vaa","Vigilant asset allocation G4","Momentum","Published (Keller 2017)",S.p_vaa_g4,["SPY","EFA","EEM","AGG","IEF","LQD"],"M","SPY","13612W momentum on SPY, EFA, EEM, AGG. All positive: hold the best one. Any non-positive: hold the best of SHY, IEF, LQD."),
 ("daa","Defensive asset allocation","Momentum","Published (Keller 2018)",S.p_daa,["SPY","IWM","QQQ","VGK","EWJ","VWO","VNQ","GSG","GLD","TLT","HYG","LQD","BND","IEF"],"M","SPY","Canary assets VWO and BND. Both negative 13612W: best bond fund. One negative: half top-3 risky, half bond. Neither: top 6 of 12 risky ETFs."),
 ("paa","Protective asset allocation","Momentum","Published (Keller 2016)",S.p_paa,["SPY","QQQ","IWM","VGK","EWJ","EEM","VNQ","GSG","GLD","HYG","LQD","TLT","IEF"],"M","SPY","12 ETFs scored vs their 13-month average. Bond share = number of negative scores / 6 (capped at 100%). Rest split over top 6 positive."),
 ("rot3","Top-3 momentum rotation","Momentum","Published variant",S.rotation(S.ROT8,3,[63,126,252]),S.ROT8,"M","SPY","Rank SPY, QQQ, IWM, EFA, EEM, TLT, GLD, VNQ by average 3/6/12-month return. Hold top 3; any below cash goes to SHY. Monthly."),
 ("sector","Sector rotation with trend filter","Momentum","Published variant",S.p_sector,S.SECTORS+["SPY"],"M","SPY","If SPY is above its 10-month average, hold the 3 best of 9 sector SPDRs by 6-month return; else SHY."),
 ("invvol","Inverse-volatility risk parity","Risk parity","Published (risk parity family)",S.p_invvol,["SPY","EFA","TLT","GLD","DBC"],"M","SPY","Weight SPY, EFA, TLT, GLD, DBC by 1/(3-month volatility), rebalanced monthly."),
 ("voltgt","Volatility targeting 12% (SPY)","Volatility","Published (Moreira & Muir 2017)",S.p_voltarget,["SPY"],"D","SPY","Each day hold SPY at 12% / (21-day realised volatility), capped at 100%; rest in SHY."),
 ("new_rotens","Rotation ensemble (12 variants)","Momentum","New idea",S.p_rot_ensemble,S.ROT8,"M","SPY","Average of 12 rotation versions (top 2/3/4 x 3m/6m/12m/blend lookbacks). Removes the luck of picking one setting."),
 ("new_trendens","Trend ensemble 1-12 months (SPY)","Trend following","New idea",S.p_trend_ensemble,["SPY"],"M","SPY","SPY weight = share of the 12 lookbacks (1 to 12 months) where SPY beat SHY. Rest in SHY."),
 ("new_trendhedge","Trend with bond/gold fallback","Trend following","New idea",S.p_trend_hedge,["SPY","TLT","GLD"],"M","SPY","Hold SPY above its 10-month average; below it, hold whichever of TLT, GLD, SHY rose most over 3 months."),
 ("new_vix","VIX curve inversion exit","Volatility","New idea",S.p_vix_term,["SPY","VIX","VIX3M"],"D","SPY","Hold SPY, except when the VIX has been above the 3-month VIX for 2 days in a row (fear spike); then SHY."),
 ("new_trendvol","Trend plus volatility targeting","Volatility","New idea",S.p_trend_voltarget,["SPY"],"D","SPY","Hold SPY only above its 200-day average, sized to 15% volatility; otherwise SHY."),
 ("new_qqqens","Nasdaq trend ensemble with hedge","Trend following","New idea",S.p_qqq_trend_ensemble,["QQQ","IEF","GLD"],"M","QQQ","QQQ weight = share of 1-12 month lookbacks beating cash; the rest goes to the stronger of IEF, GLD, SHY over 3 months."),
]

SINGLE = [
 ("golden","Golden cross (50/200)","Retail indicator","Retail classic",S.s_golden,"Hold while the 50-day average is above the 200-day average."),
 ("macd","MACD crossover","Retail indicator","Retail classic",S.s_macd,"Hold while MACD(12,26) is above its 9-day signal line."),
 ("supertrend","Supertrend (10, 3)","Retail indicator","Retail classic",S.s_supertrend,"Hold while Supertrend (ATR 10, multiplier 3) is in an uptrend."),
 ("donchian","Turtle / Donchian breakout","Retail indicator","Published (Turtles)",S.s_donchian,"Buy a close above the prior 20-day high; sell a close below the prior 10-day low."),
 ("boll","Bollinger breakout","Retail indicator","Retail classic",S.s_bollinger,"Buy a close above the upper band (20, 2); sell a close below the 20-day average."),
 ("ichimoku","Ichimoku cloud","Retail indicator","Retail classic",S.s_ichimoku,"Hold while price is above the cloud and Tenkan is above Kijun (9/26/52)."),
 ("stoch","Stochastic oversold cross","Retail indicator","Retail classic",S.s_stoch,"Buy when %K(14) crosses above %D(3) below 20; sell when %K is above 80."),
 ("rsi30","RSI(14) below 30","Mean reversion","Retail classic (TradingPal screen)",S.s_rsi30,"Buy when 14-day RSI closes below 30; sell when it closes above 50."),
 ("patterns","Chart-pattern breakouts (all 8)","Chart patterns","TradingPal-style",S.s_patterns,"Trade every triangle, wedge, pennant and trendline breakout; stop at pattern low, 2:1 target, 30-day limit. One at a time."),
 ("rsi2","Connors RSI(2)","Mean reversion","Published (Connors)",S.s_rsi2,"Buy when 2-day RSI < 10 and price is above its 200-day average; sell when price closes above its 5-day average."),
 ("ibs","Internal bar strength","Mean reversion","Published",S.s_ibs,"Buy at the close when (close-low)/(high-low) < 0.2; sell at a close with IBS > 0.8."),
 ("low10","10-day low in an uptrend","Mean reversion","Published",S.s_10dlow,"Buy a new 10-day closing low while above the 200-day average; hold 10 days."),
 ("down3","Three down days","Mean reversion","Published",S.s_3down,"Buy after 3 straight lower closes while above the 200-day average; sell on the first up close."),
 ("tom","Turn of the month","Calendar","Published",S.s_tom,"Hold only from the close 2 days before month end through the 2nd trading day of the new month."),
 ("sellmay","Sell in May (Halloween)","Calendar","Published",S.s_sellmay,"Hold November to April, SHY from May to October."),
 ("new_calmdip","Calm-market dip buy","Mean reversion","New idea",S.s_ma_dip_new,"RSI(2) < 10 above the 200-day average, only when 20-day volatility is below its 1-year median; exit at a new 5-day high."),
 ("new_coredip","Trend core + dip top-up","Mean reversion","New idea",S.s_trend_dip_new,"50% in while above the 200-day average, topped up to 100% during RSI(2) dips."),
]
ASSETS = ["SPY","QQQ","IWM","AAPL","JPM","KO","XOM","CROX","YETI","ETSY","ALK","PLAY","SFIX","ASTE","GPRO"]

def pack(eq, bench_eq, extra):
    st = stats(eq, cash_eq); bst = stats(bench_eq.reindex(eq.index).ffill() / bench_eq.reindex(eq.index).ffill().iloc[0], cash_eq)
    h = halves(eq, cash_eq); bh = halves(bench_eq.reindex(eq.index).ffill(), cash_eq)
    return {"stats": st, "bench": bst, "halves": h, "bench_halves": bh, **extra}

results = []
spy_bh = buy_hold("SPY", START)
for sid, name, fam, origin, fn, syms, freq, bench, rules in PORT:
    eq, info = sim_weights(fn, syms, freq)
    beq = buy_hold(bench, START)
    r = pack(eq, beq, info)
    r.update(id=sid, name=name, family=fam, origin=origin, rules=rules, benchmark=bench, kind="portfolio",
             curve=monthly_curve(eq), bench_curve=monthly_curve(beq.reindex(eq.index).ffill()/beq.reindex(eq.index).ffill().iloc[0]))
    results.append(r); print(sid, round(r["stats"]["cagr"]*100,1), round(r["stats"]["sharpe"],2), f"{time.time()-T0:.0f}s", flush=True)

for sid, name, fam, origin, fn, rules in SINGLE:
    per = []
    for a in ASSETS:
        df = load(a)
        if sid == "ibs" and False: pass
        pos = fn(df)
        eq, info = sim_position(pos, a)
        beq = buy_hold(a, START).reindex(eq.index).ffill()
        beq = beq / beq.iloc[0]
        st, bst = stats(eq, cash_eq), stats(beq, cash_eq)
        per.append({"asset": a, "cagr": st["cagr"], "sharpe": st["sharpe"], "maxdd": st["maxdd"], "bh_cagr": bst["cagr"], "bh_sharpe": bst["sharpe"], "bh_maxdd": bst["maxdd"],
                    "trades": info["trades"], "exposure": info["exposure"], "years": st["years"]})
        if a == "SPY":
            head = pack(eq, beq, info); head["curve"] = monthly_curve(eq); head["bench_curve"] = monthly_curve(beq)
    head.update(id=sid, name=name, family=fam, origin=origin, rules=rules, benchmark="SPY", kind="single", per_asset=per)
    results.append(head); print(sid, round(head["stats"]["cagr"]*100,1), round(head["stats"]["sharpe"],2), f"{time.time()-T0:.0f}s", flush=True)


# ---- strategies designed on 2008-2017 only, settings frozen, then tested on 2017-2026 ----
import design as DZ
DESIGNED = [
 ("new_levtrend","Leveraged trend (1.5x above 200-day)","Trend following",DZ.lev_trend,(1.5,200),"Hold 1.5x SPY (borrowing at T-bill rate + 0.5%) while SPY is above its 200-day average; otherwise IEF if it beat SHY over 3 months, else SHY. Checked daily."),
 ("new_voltlev","Volatility-targeted leverage","Volatility",DZ.voltarget_lev,(0.25,1.5),"Above the 200-day average, hold SPY at 25% / (20-day volatility), capped at 1.5x; below it, SHY. Checked daily."),
 ("new_rotlev","Risk-scaled momentum rotation","Momentum",DZ.rot_lev,(0.15,1.5),"Top-3 momentum rotation (SPY, QQQ, IWM, EFA, EEM, TLT, GLD, VNQ by 3/6/12-month return, losers vs cash go to SHY), scaled each month to 15% volatility, capped at 1.5x."),
 ("new_trenddip","Trend core plus dip leverage","Mean reversion",DZ.trend_dip,(0.5,),"1x SPY above the 200-day average (IEF below it), stepping up to 1.5x during RSI(2) < 10 dips until the close is above the 5-day average."),
]
for sid, name, fam, fn, p, rules in DESIGNED:
    eq = DZ.run(fn(*p)); eq = eq / eq.iloc[0]
    beq = buy_hold("SPY", START).reindex(eq.index).ffill(); beq = beq / beq.iloc[0]
    r = pack(eq, beq, {})
    r.update(id=sid, name=name, family=fam, origin="New idea (designed on 2008-17, tested on 2017-26)", rules=rules, benchmark="SPY", kind="portfolio",
             curve=monthly_curve(eq), bench_curve=monthly_curve(beq), designed=True)
    results.append(r); print(sid, round(r["stats"]["cagr"]*100,1), round(r["stats"]["sharpe"],2), flush=True)

# overnight (special: low cost assumption)
o = load("SPY")
on = (o.open.shift(-1) / o.close - 1)  # held t->t+1 overnight, realised at t+1 open
idx = o.index; d = on.shift(1).reindex(idx).fillna(0) - 2 * 0.0002
d = d[d.index >= pd.Timestamp(START)]
eq = (1 + d).cumprod(); eq = pd.concat([pd.Series({eq.index[0] - pd.Timedelta(days=1): 1.0}), eq])
r = pack(eq, spy_bh, {"trades": int(len(d)), "exposure": 1.0})
r.update(id="overnight", name="Overnight only (SPY)", family="Calendar", origin="Published", kind="portfolio", benchmark="SPY",
         rules="Buy SPY at every close, sell at the next open. Assumes a very low 0.02% cost per side; real costs are often higher.",
         curve=monthly_curve(eq), bench_curve=monthly_curve(spy_bh.reindex(eq.index).ffill()))
results.append(r)

# deflated Sharpe across all trials (strategies x assets tested)
srs = [x["stats"]["sharpe"] for x in results]
n_trials = len(PORT) + 1 + len(SINGLE) * len(ASSETS) + 24 + 8 + 23  # + earlier rotation variants, pattern types, design grid
var = float(np.var(srs))
for x in results:
    s = x["stats"]
    x["dsr"] = deflated_sharpe(s["sharpe"], s["n"], s["skew"], s["kurt"], n_trials, var)
    b = x["bench"]; h = x["halves"]; bh = x["bench_halves"]
    both_sharpe = all(h[k] and bh[k] and h[k]["sharpe"] > bh[k]["sharpe"] for k in (0, 1))
    both_cagr = all(h[k] and bh[k] and h[k]["cagr"] > bh[k]["cagr"] for k in (0, 1))
    cash_c = stats(cash_eq[cash_eq.index >= pd.Timestamp(START)] / cash_eq[cash_eq.index >= pd.Timestamp(START)].iloc[0])["cagr"]
    if x["id"].startswith("bh_"): v = "Benchmark"
    elif both_cagr and both_sharpe: v = "Beat holding"
    elif both_sharpe and s["maxdd"] > b["maxdd"] * 0.7: v = "Smoother ride"
    elif s["sharpe"] > b["sharpe"] and s["maxdd"] > b["maxdd"] * 0.7: v = "Smoother ride (one period)"
    elif s["cagr"] <= cash_c: v = "Lost to cash"
    else: v = "No edge"
    x["verdict"] = v
    if x["kind"] == "single":
        pa = x["per_asset"]; x["beat_count"] = sum(p["cagr"] > p["bh_cagr"] for p in pa); x["sharpe_beat_count"] = sum(p["sharpe"] > p["bh_sharpe"] for p in pa)

meta = {"start": START, "split": MID, "end": str(load("SPY").index[-1].date()), "cost": COST, "n_trials": n_trials,
        "generated": time.strftime("%Y-%m-%d"), "assets": ASSETS}
def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, list): return [clean(v) for v in o]
    if isinstance(o, (float, np.floating)): return None if not math.isfinite(o) else round(float(o), 4)
    if isinstance(o, (np.integer,)): return int(o)
    return o
json.dump(clean({"meta": meta, "strategies": results}), open("results.json", "w"))
print("done", f"{time.time()-T0:.0f}s")
