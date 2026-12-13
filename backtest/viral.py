"""Popular / viral strategies (Reddit, TikTok, YouTube), run on the same engine and appended to results.json + analysis.json."""
import json, math, sys
import numpy as np, pandas as pd
from engine import load, rsi, ema, sma, stats, deflated_sharpe, monthly_curve, START, MID
import analysis as AN

COST = 0.001
idx = load("SPY").index
SY = ["SPY", "QQQ", "IWM", "EFA", "EEM", "TLT", "GLD", "SHY", "BND", "VIX"] + ["XLK", "XLF", "XLE", "XLV", "XLY", "XLP", "XLI", "XLU", "XLB"]
C = pd.DataFrame({s: load(s).close.reindex(idx).ffill() for s in SY})
R = C.pct_change().fillna(0)
cash_r = R.SHY
FEE = 0.0091 / 252  # typical leveraged ETF expense ratio

def lev(sym, L):  # synthetic daily-reset leveraged fund: L x daily return, minus financing on (L-1) at the cash rate and fees
    return L * R[sym] - (L - 1) * cash_r - FEE
for nm, s, L in [("UPRO", "SPY", 3), ("SSO", "SPY", 2), ("TMF", "TLT", 3), ("TQQQ", "QQQ", 3)]:
    R[nm] = lev(s, L)

def run(W, cost=COST):
    W = W.reindex(idx).ffill().fillna(0)
    held = W.shift(1).fillna(0)
    gross = (held * R[held.columns]).sum(axis=1)
    turn = (W - W.shift(1)).abs().sum(axis=1).shift(1).fillna(0)
    d = gross - turn * cost
    d = d[d.index >= pd.Timestamp(START)]
    eq = (1 + d).cumprod()
    return eq / eq.iloc[0], held[held.index >= pd.Timestamp(START)]

def frame(**cols):
    W = pd.DataFrame(0.0, index=idx, columns=list(cols))
    for k, v in cols.items(): W[k] = v
    return W

def periodic(weights, freq):
    """Static weights, rebalanced at month ('M') or quarter ('Q') ends; weights drift in between."""
    me = pd.Series(idx.month, index=idx); me = me != me.shift(-1)
    if freq == "Q": me &= pd.Series(idx.month, index=idx).isin([3, 6, 9, 12])
    W = pd.DataFrame(np.nan, index=idx, columns=list(weights))
    W.loc[me.values] = pd.DataFrame([weights] * int(me.sum()), index=idx[me.values]).values
    W.iloc[0] = list(weights.values())
    # drift between rebalances
    out = []; w = np.array(list(weights.values()), float); cols = list(weights)
    rr = R[cols].values
    for i in range(len(idx)):
        if not np.isnan(W.iloc[i, 0]): w = W.iloc[i].values.astype(float)
        out.append(w.copy())
        g = 1 + (w * rr[min(i + 1, len(idx) - 1)]).sum()
        w = w * (1 + rr[min(i + 1, len(idx) - 1)]) / g if g > 0 else w
    return pd.DataFrame(out, index=idx, columns=cols)

def stateful(entry, exit_):
    pos = np.zeros(len(entry)); on = False
    for k, (e, x) in enumerate(zip(entry.values, exit_.values)):
        if not on and e: on = True
        elif on and x: on = False
        pos[k] = on
    return pd.Series(pos, index=entry.index)

def in_out(pos, sym="SPY", lev_sym=None):
    pos = pos.astype(float)
    return frame(**{(lev_sym or sym): pos, "SHY": 1 - pos})

spy, qqq = C.SPY, C.QQQ
def S_hfea(): return periodic({"UPRO": 0.55, "TMF": 0.45}, "Q")
def S_tqqq(): return frame(TQQQ=1.0)
def S_tqqq200(): return in_out(qqq > sma(qqq, 200), lev_sym="TQQQ")
def S_sso(): return frame(SSO=1.0)
def S_ema921(): return in_out(ema(spy, 9) > ema(spy, 21))
def S_dip10():
    hi = spy.rolling(252).max()
    return in_out(stateful(spy <= hi * 0.9, spy >= hi))
def S_vix30():
    v = C.VIX; pos = np.zeros(len(idx)); left = 0
    for k in range(len(idx)):
        if left > 0: left -= 1
        elif v.iat[k] > 30: left = 126
        pos[k] = left > 0
    return in_out(pd.Series(pos, index=idx))
def S_three(): return periodic({"SPY": 0.6, "EFA": 0.15, "EEM": 0.05, "BND": 0.2}, "M")
def S_butterfly(): return periodic({"SPY": 0.2, "IWM": 0.2, "TLT": 0.2, "SHY": 0.2, "GLD": 0.2}, "M")
def S_buffett(): return periodic({"SPY": 0.9, "SHY": 0.1}, "M")
def S_high52(): return in_out(spy >= spy.rolling(252).max() * 0.95)
def S_rsi2q():
    r = rsi(qqq, 2)
    return in_out(stateful((r < 10) & (qqq > sma(qqq, 200)), qqq > sma(qqq, 5)), sym="QQQ")
def S_macdrsi():
    m = ema(spy, 12) - ema(spy, 26); sig = ema(m, 9); r = rsi(spy, 14)
    return in_out(stateful((m > sig) & (r > 50), m < sig))
def S_sector1():
    secs = ["XLK", "XLF", "XLE", "XLV", "XLY", "XLP", "XLI", "XLU", "XLB"]
    me = pd.Series(idx.month, index=idx); me = me != me.shift(-1)
    W = pd.DataFrame(np.nan, index=idx, columns=secs)
    m1 = C[secs].pct_change(21)
    for t in idx[me.values]:
        if m1.loc[t].isna().any(): continue
        row = dict.fromkeys(secs, 0.0); row[m1.loc[t].idxmax()] = 1.0; W.loc[t] = pd.Series(row)
    return W.ffill().fillna(0)

VIRAL = [
 ("v_hfea", "HFEA: 55% 3x stocks / 45% 3x bonds", "Leverage", "Reddit (Hedgefundie, 2019)", S_hfea,
  "Hold 55% in a 3x S&P 500 fund (UPRO) and 45% in a 3x long-Treasury fund (TMF), rebalanced every quarter. Modelled as 3x daily returns minus financing at the T-bill rate and a 0.91% fee."),
 ("v_tqqq", "Buy and hold 3x Nasdaq (TQQQ)", "Leverage", "Reddit / TikTok", S_tqqq,
  "Buy a 3x daily Nasdaq 100 fund and never sell. Modelled as 3x QQQ's daily return minus financing and a 0.91% fee."),
 ("v_tqqq200", "TQQQ with a 200-day filter", "Leverage", "Reddit / YouTube", S_tqqq200,
  "Hold the 3x Nasdaq fund while QQQ closes above its 200-day average; otherwise hold cash (SHY). Checked daily."),
 ("v_sso", "Buy and hold 2x S&P 500 (SSO)", "Leverage", "Popular", S_sso,
  "Buy a 2x daily S&P 500 fund and never sell. Modelled as 2x SPY's daily return minus financing and a 0.91% fee."),
 ("v_ema921", "9/21 EMA crossover", "Retail indicator", "TikTok / YouTube", S_ema921,
  "Hold SPY while its 9-day exponential average is above its 21-day exponential average; otherwise cash."),
 ("v_macdrsi", "MACD + RSI combo", "Retail indicator", "TikTok / YouTube", S_macdrsi,
  "Buy SPY when MACD is above its signal line and 14-day RSI is above 50; sell when MACD drops below its signal line."),
 ("v_dip10", "Buy the 10% dip, sell at the high", "Dip buying", "Popular", S_dip10,
  "Stay in cash until SPY is 10% below its 52-week high, then buy; sell back to cash when it makes a new 52-week high."),
 ("v_vix30", "Buy when fear spikes (VIX > 30)", "Dip buying", "Popular", S_vix30,
  "Stay in cash; when the VIX closes above 30, buy SPY and hold for 6 months (126 trading days), then return to cash."),
 ("v_high52", "Only own stocks near their high", "Trend following", "Popular", S_high52,
  "Hold SPY while it is within 5% of its 52-week high; otherwise cash."),
 ("v_rsi2q", "Connors RSI(2) on the Nasdaq", "Mean reversion", "Published (Connors)", S_rsi2q,
  "Buy QQQ when its 2-day RSI is below 10 and it is above its 200-day average; sell when it closes above its 5-day average."),
 ("v_sector1", "Last month's best sector", "Momentum", "YouTube", S_sector1,
  "At each month end, put everything into whichever of the 9 S&P sector funds rose most over the past month."),
 ("v_three", "Boglehead three-fund portfolio", "Static allocation", "Bogleheads", S_three,
  "60% US stocks (SPY), 20% international (15% EFA, 5% EEM), 20% bonds (BND), rebalanced monthly."),
 ("v_butterfly", "Golden Butterfly", "Static allocation", "Portfolio Charts / Reddit", S_butterfly,
  "20% each in US stocks (SPY), small caps (IWM), long Treasuries (TLT), short Treasuries (SHY) and gold (GLD), rebalanced monthly."),
 ("v_buffett", "Buffett's 90/10", "Static allocation", "Warren Buffett, 2013 letter", S_buffett,
  "90% S&P 500 (SPY), 10% short-term Treasuries (SHY), rebalanced monthly."),
]

if __name__ == "__main__":
    res = json.load(open("results.json")); ana = json.load(open("analysis.json"))
    res["strategies"] = [s for s in res["strategies"] if not s["id"].startswith("v_")]
    cash_eq = AN.cash_eq
    spy_eq = AN.STRATS["bh_spy"]["build"]()[0]
    meta = res["meta"]; n_trials = meta["n_trials"] + len(VIRAL); meta["n_trials"] = n_trials
    srs = [x["stats"]["sharpe"] for x in res["strategies"]]
    new = []
    for sid, name, fam, origin, fn, rules in VIRAL:
        W = fn(); eq, H = run(W)
        beq = spy_eq.reindex(eq.index).ffill(); beq = beq / beq.iloc[0]
        st = stats(eq, cash_eq); bst = stats(beq, cash_eq)
        hv = [stats(AN.norm(p), cash_eq) for p in (eq[eq.index < pd.Timestamp(MID)], eq[eq.index >= pd.Timestamp(MID)])]
        bh = [stats(AN.norm(p), cash_eq) for p in (beq[beq.index < pd.Timestamp(MID)], beq[beq.index >= pd.Timestamp(MID)])]
        trades = int(((H.drop(columns=["SHY"], errors="ignore").sum(axis=1).diff() > 0.5)).sum())
        r = {"stats": st, "bench": bst, "halves": hv, "bench_halves": bh, "id": sid, "name": name, "family": fam, "origin": origin,
             "rules": rules, "benchmark": "SPY", "kind": "portfolio", "viral": True, "trades": trades,
             "curve": monthly_curve(eq), "bench_curve": monthly_curve(beq)}
        new.append(r); srs.append(st["sharpe"])
        a = AN.analyse(eq, H, spy_eq)
        a["costs"] = [[c, AN.r4(stats(run(W, c)[0], cash_eq)["cagr"])] for c in (0.0, 0.001, 0.0025, 0.005)]
        ana[sid] = a
        print(f"{sid:12} {st['cagr']*100:5.1f}% S{st['sharpe']:.2f} DD{st['maxdd']*100:4.0f}  H1 {hv[0]['cagr']*100:5.1f} H2 {hv[1]['cagr']*100:5.1f}", flush=True)
    var = float(np.var(srs))
    for x in res["strategies"] + new:
        s = x["stats"]; x["dsr"] = deflated_sharpe(s["sharpe"], s["n"], s["skew"], s["kurt"], n_trials, var)
    for x in new:
        s, b, h, bh = x["stats"], x["bench"], x["halves"], x["bench_halves"]
        both_sharpe = all(h[k]["sharpe"] > bh[k]["sharpe"] for k in (0, 1)); both_cagr = all(h[k]["cagr"] > bh[k]["cagr"] for k in (0, 1))
        if both_cagr and both_sharpe: v = "Beat holding"
        elif both_sharpe and s["maxdd"] > b["maxdd"] * 0.7: v = "Smoother ride"
        elif s["sharpe"] > b["sharpe"] and s["maxdd"] > b["maxdd"] * 0.7: v = "Smoother ride (one period)"
        elif s["cagr"] <= 0.01: v = "Lost to cash"
        else: v = "No edge"
        x["verdict"] = v
    res["strategies"] += new
    def clean(o):
        if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
        if isinstance(o, list): return [clean(v) for v in o]
        if isinstance(o, (float, np.floating)): return None if not math.isfinite(o) else round(float(o), 4)
        if isinstance(o, (np.integer,)): return int(o)
        if isinstance(o, np.bool_): return bool(o)
        return o
    json.dump(clean(res), open("results.json", "w")); json.dump(clean(ana), open("analysis.json", "w"))
    print("done", n_trials)
