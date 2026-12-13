"""Design new strategies on 2008-06..2017-06 only, then test the chosen settings once on 2017-06..2026-12."""
import json, itertools
import numpy as np, pandas as pd
from engine import load, rsi, stats, START, MID, COST

idx = load("SPY").index
C = pd.DataFrame({s: load(s).close.reindex(idx).ffill() for s in ["SPY", "QQQ", "IEF", "TLT", "GLD", "SHY", "IWM", "EFA", "EEM", "VNQ"]})
R = C.pct_change().fillna(0)
SPREAD = 0.005 / 252  # borrowing cost above T-bills, per day
cash_eq = C.SHY.dropna() / C.SHY.dropna().iloc[0]

def run(W):
    """W: DataFrame of target weights decided at close t (columns = assets, SHY can be negative = borrowing)."""
    W = W.reindex(idx).ffill().fillna(0)
    held = W.shift(1).fillna(0)
    gross = (held * R[held.columns]).sum(axis=1)
    borrow = (-held["SHY"]).clip(lower=0) * SPREAD if "SHY" in held else 0.0
    turn = (W - W.shift(1)).abs().sum(axis=1).shift(1).fillna(0)
    d = gross - borrow - turn * COST
    d = d[d.index >= pd.Timestamp(START)]
    return (1 + d).cumprod()

def part(eq, a, b):
    e = eq[(eq.index >= pd.Timestamp(a)) & (eq.index < pd.Timestamp(b))]
    return stats(e / e.iloc[0], cash_eq)

spy = run(pd.DataFrame({"SPY": 1.0}, index=idx))
H1 = ("2008-06-01", MID); H2 = (MID, "2100-01-01")

sma = lambda s, n: C[s].rolling(n).mean()
vol20 = R.SPY.rolling(20).std() * np.sqrt(252)

def best_safe():
    m = C[["IEF", "SHY"]].pct_change(63)
    return (m.IEF > m.SHY)

def lev_trend(L, ma):
    up = C.SPY > sma("SPY", ma); safe_ief = best_safe()
    W = pd.DataFrame(0.0, index=idx, columns=["SPY", "IEF", "SHY"])
    W.loc[up, "SPY"] = L; W.loc[up, "SHY"] = 1 - L
    W.loc[~up & safe_ief, "IEF"] = 1; W.loc[~up & ~safe_ief, "SHY"] = 1
    return W

def voltarget_lev(target, cap):
    up = C.SPY > sma("SPY", 200)
    x = (target / vol20).clip(upper=cap).fillna(1)
    W = pd.DataFrame(0.0, index=idx, columns=["SPY", "SHY"])
    W["SPY"] = np.where(up, x, 0); W["SHY"] = 1 - W["SPY"]
    return W

def rot_lev(target, cap):
    U = ["SPY", "QQQ", "IWM", "EFA", "EEM", "TLT", "GLD", "VNQ"]
    sc = (C[U].pct_change(63) + C[U].pct_change(126) + C[U].pct_change(252)) / 3
    shy = (C.SHY.pct_change(63) + C.SHY.pct_change(126) + C.SHY.pct_change(252)) / 3
    me = pd.Series(idx.month, index=idx); me = me != me.shift(-1)
    W = pd.DataFrame(np.nan, index=idx, columns=U + ["SHY"])
    for t in idx[me.values]:
        row = dict.fromkeys(U + ["SHY"], 0.0)
        if sc.loc[t].isna().any(): continue
        for s in sc.loc[t].sort_values(ascending=False).index[:3]:
            row[s if sc.at[t, s] > shy[t] else "SHY"] += 1 / 3
        W.loc[t] = pd.Series(row)
    W = W.ffill().fillna(0)
    port = (W.shift(1) * R[W.columns]).sum(axis=1)
    pv = port.rolling(63).std() * np.sqrt(252)
    k = (target / pv).clip(upper=cap).fillna(1)
    k = k.where(me).ffill().fillna(1)  # rescale monthly only
    risky = [c for c in U]
    W2 = W.copy(); W2[risky] = W[risky].mul(k, axis=0)
    W2["SHY"] = 1 - W2[risky].sum(axis=1)
    return W2

def trend_dip(extra):
    up = C.SPY > sma("SPY", 200); r2 = rsi(C.SPY, 2); s5 = sma("SPY", 5)
    dip = np.zeros(len(idx)); on = False
    for k in range(len(idx)):
        if not on and up.iat[k] and r2.iat[k] < 10: on = True
        elif on and C.SPY.iat[k] > s5.iat[k]: on = False
        dip[k] = on
    W = pd.DataFrame(0.0, index=idx, columns=["SPY", "IEF", "SHY"])
    expo = np.where(up, 1 + extra * dip, 0.0)
    W["SPY"] = expo; W["IEF"] = np.where(up, 0, 1.0); W["SHY"] = np.where(up, 1 - expo, 0)
    return W

FAMILIES = {
    "Leveraged trend": (lev_trend, list(itertools.product([1.25, 1.5, 2.0], [100, 150, 200]))),
    "Volatility-targeted leverage": (voltarget_lev, list(itertools.product([0.15, 0.20, 0.25], [1.5, 2.0]))),
    "Risk-scaled momentum rotation": (rot_lev, list(itertools.product([0.12, 0.15, 0.18], [1.5, 2.0]))),
    "Trend core plus dip leverage": (trend_dip, [(0.5,), (1.0,)]),
}

if __name__ == "__main__":
    spy1, spy2, spyf = part(spy, *H1), part(spy, *H2), stats(spy / spy.iloc[0], cash_eq)
    out = {"spy": {"h1": spy1, "h2": spy2, "full": spyf}, "families": []}
    n_trials = 0
    for fam, (fn, grid) in FAMILIES.items():
        rows = []
        for p in grid:
            eq = run(fn(*p)); n_trials += 1
            s1 = part(eq, *H1)
            rows.append((p, s1, eq))
        ok = [r for r in rows if r[1]["cagr"] > spy1["cagr"]] or rows
        p, s1, eq = max(ok, key=lambda r: r[1]["sharpe"])
        s2 = part(eq, *H2); sf = stats(eq / eq.iloc[0], cash_eq)
        out["families"].append({"family": fam, "params": p, "grid": [[list(r[0]), round(r[1]["cagr"], 4), round(r[1]["sharpe"], 3)] for r in rows],
                                "h1": s1, "h2": s2, "full": sf, "curve": [[d.strftime("%Y-%m"), round(float(v), 4)] for d, v in eq.resample("ME").last().items()]})
        print(f"{fam:32} pick {p}  H1 {s1['cagr']*100:5.1f}%/S{s1['sharpe']:.2f}/DD{s1['maxdd']*100:4.0f}  ->  H2 {s2['cagr']*100:5.1f}%/S{s2['sharpe']:.2f}/DD{s2['maxdd']*100:4.0f}   full {sf['cagr']*100:5.1f}%/S{sf['sharpe']:.2f}/DD{sf['maxdd']*100:4.0f}")
    print(f"{'SPY':32} {'':12} H1 {spy1['cagr']*100:5.1f}%/S{spy1['sharpe']:.2f}/DD{spy1['maxdd']*100:4.0f}  ->  H2 {spy2['cagr']*100:5.1f}%/S{spy2['sharpe']:.2f}/DD{spy2['maxdd']*100:4.0f}   full {spyf['cagr']*100:5.1f}%/S{spyf['sharpe']:.2f}/DD{spyf['maxdd']*100:4.0f}")
    print("trials", n_trials)
    json.dump(out, open("design.json", "w"), default=float)

