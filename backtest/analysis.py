"""Deep-dive analysis for the strategies kept on EdgeCheck.
Writes analysis.json: weekly curves, drawdowns, annual returns, crisis windows,
rolling 3-year returns, rolling 5-year win rates, holdings over time, cost and setting sensitivity."""
import json, math
import numpy as np, pandas as pd
import engine as E
from engine import load, stats, START, MID
import strategies as S
import design as DZ

idx = load("SPY").index
cash = load("SHY").close.reindex(idx).ffill().dropna()
cash_eq = cash / cash.iloc[0]

def norm(eq):
    eq = eq.dropna(); return eq / eq.iloc[0]

# ---------- builders: return (equity, holdings DataFrame) ----------
def from_weights(fn, syms, freq):
    rec = []
    eq, _ = E.sim_weights(fn, syms, freq, rec=rec)
    H = pd.DataFrame({d: w for d, w in rec}).T.fillna(0)
    return norm(eq), H

def from_pos(posfn, sym="SPY"):
    pos = posfn(load(sym))
    eq, _ = E.sim_position(pos, sym)
    held = pos.reindex(idx).fillna(0).clip(0, 1).shift(1).fillna(0)
    H = pd.DataFrame({sym: held, "SHY": 1 - held})
    return norm(eq), H[H.index >= eq.index[0]]

def from_design(W):
    eq = norm(DZ.run(W))
    H = W.reindex(idx).ffill().fillna(0).shift(1).fillna(0)
    return eq, H[H.index >= eq.index[0]]

def p_voltarget_t(t):
    def f(i, px):
        r = px.SPY.iloc[i - 21:i + 1].pct_change().dropna(); vol = r.std() * np.sqrt(252)
        x = min(1.0, t / vol) if vol > 0 else 1
        return {"SPY": x, "SHY": 1 - x}
    return f

def p_trendvol_t(t):
    def f(i, px):
        if px.SPY.iat[i] < S.MA(px, "SPY", i, 200): return {"SHY": 1}
        r = px.SPY.iloc[i - 21:i + 1].pct_change().dropna(); vol = r.std() * np.sqrt(252)
        x = min(1.0, t / vol) if vol > 0 else 1
        return {"SPY": x, "SHY": 1 - x}
    return f

def p_ma(n):
    return lambda i, px: {"SPY": 1} if px.SPY.iat[i] > S.MA(px, "SPY", i, n) else {"SHY": 1}

def p_mix(x):
    return lambda i, px: {"SPY": x, "IEF": 1 - x}

def low10_hold(h):
    def f(df):
        low10 = df.close <= df.close.rolling(10).min()
        entry = low10 & (df.close > E.sma(df.close, 200))
        pos = np.zeros(len(df)); hold = 0
        for k, e in enumerate(entry.values):
            if hold > 0: hold -= 1
            elif e: hold = h
            pos[k] = 1 if hold > 0 else 0
        return pd.Series(pos, index=df.index)
    return f

def coredip_base(b):
    def f(df):
        up = (df.close > E.sma(df.close, 200)).astype(float) * b
        return (up + S.s_rsi2(df) * (1 - b)).clip(0, 1)
    return f

ROT = S.ROT8
STRATS = {
    "bh_spy": dict(build=lambda: from_pos(lambda df: pd.Series(1.0, index=df.index)), variants=None),
    "rot3": dict(build=lambda: from_weights(S.rotation(ROT, 3, [63, 126, 252]), ROT, "M"),
                 variants=("Holdings and lookback", [(f"Top {n}, {nm}", (lambda n=n, lb=lb: from_weights(S.rotation(ROT, n, lb), ROT, "M")))
                            for n in (2, 3, 4) for nm, lb in (("3m", [63]), ("6m", [126]), ("12m", [252]), ("3/6/12m blend", [63, 126, 252]))])),
    "new_rotens": dict(build=lambda: from_weights(S.p_rot_ensemble, ROT, "M"), variants=None),
    "new_rotlev": dict(build=lambda: from_design(DZ.rot_lev(0.15, 1.5)),
                       variants=("Volatility target and leverage cap", [(f"{int(t*100)}% target, {c}x cap", (lambda t=t, c=c: from_design(DZ.rot_lev(t, c)))) for t in (0.12, 0.15, 0.18) for c in (1.0, 1.5, 2.0)])),
    "perm": dict(build=lambda: from_weights(S.p_perm, ["SPY", "TLT", "GLD", "SHY"], "M"), variants=None),
    "6040": dict(build=lambda: from_weights(S.p_6040, ["SPY", "IEF"], "M"),
                 variants=("Share in stocks", [(f"{int(x*100)}/{int(100-x*100)}", (lambda x=x: from_weights(p_mix(x), ["SPY", "IEF"], "M"))) for x in (0.4, 0.5, 0.6, 0.7, 0.8)])),
    "d200": dict(build=lambda: from_weights(S.p_200d, ["SPY"], "D"),
                 variants=("Moving-average length (days)", [(f"{n}-day", (lambda n=n: from_weights(p_ma(n), ["SPY"], "D"))) for n in (50, 100, 150, 200, 250, 300)])),
    "faber": dict(build=lambda: from_weights(S.p_faber_spy, ["SPY"], "M"),
                  variants=("Moving-average length (months)", [(f"{m}-month", (lambda m=m: from_weights(p_ma(21 * m), ["SPY"], "M"))) for m in (6, 8, 10, 12, 14)])),
    "new_trendens": dict(build=lambda: from_weights(S.p_trend_ensemble, ["SPY"], "M"), variants=None),
    "new_trendvol": dict(build=lambda: from_weights(S.p_trend_voltarget, ["SPY"], "D"),
                         variants=("Volatility target", [(f"{int(t*100)}%", (lambda t=t: from_weights(p_trendvol_t(t), ["SPY"], "D"))) for t in (0.10, 0.12, 0.15, 0.18, 0.20)])),
    "voltgt": dict(build=lambda: from_weights(S.p_voltarget, ["SPY"], "D"),
                   variants=("Volatility target", [(f"{int(t*100)}%", (lambda t=t: from_weights(p_voltarget_t(t), ["SPY"], "D"))) for t in (0.08, 0.10, 0.12, 0.15, 0.18)])),
    "new_voltlev": dict(build=lambda: from_design(DZ.voltarget_lev(0.25, 1.5)),
                        variants=("Volatility target and leverage cap", [(f"{int(t*100)}% target, {c}x cap", (lambda t=t, c=c: from_design(DZ.voltarget_lev(t, c)))) for t in (0.15, 0.20, 0.25) for c in (1.0, 1.5, 2.0)])),
    "low10": dict(build=lambda: from_pos(S.s_10dlow),
                  variants=("Days held after the signal", [(f"{h} days", (lambda h=h: from_pos(low10_hold(h)))) for h in (5, 10, 15, 20)])),
    "new_coredip": dict(build=lambda: from_pos(S.s_trend_dip_new),
                        variants=("Core position above the 200-day average", [(f"{int(b*100)}% core", (lambda b=b: from_pos(coredip_base(b)))) for b in (0.25, 0.5, 0.75, 1.0)])),
}

CRISES = [
    ("2008 crash", "2008-06-01", "2009-03-09"),
    ("2009 rebound", "2009-03-09", "2010-03-09"),
    ("2011 euro crisis", "2011-04-29", "2011-10-03"),
    ("2015-16 wobble", "2015-07-20", "2016-02-11"),
    ("Late-2018 sell-off", "2018-09-20", "2018-12-24"),
    ("Covid crash", "2020-02-19", "2020-03-23"),
    ("Covid rebound", "2020-03-23", "2020-08-31"),
    ("2022 bear market", "2022-01-03", "2022-10-12"),
    ("2025 tariff shock", "2025-02-19", "2025-04-08"),
]

def ret_between(eq, a, b):
    e = eq[(eq.index >= pd.Timestamp(a)) & (eq.index <= pd.Timestamp(b))]
    return None if len(e) < 3 else float(e.iloc[-1] / e.iloc[0] - 1)

def r4(x): return None if x is None or not math.isfinite(x) else round(float(x), 4)

def analyse(eq, H, spy):
    spy = norm(spy.reindex(eq.index).ffill())
    wk = eq.resample("W-FRI").last().dropna(); swk = spy.resample("W-FRI").last().dropna()
    dd = eq / eq.cummax() - 1; sdd = spy / spy.cummax() - 1
    ddw = dd.resample("W-FRI").min(); sddw = sdd.resample("W-FRI").min()
    weekly = [[d.strftime("%Y-%m-%d"), r4(wk[d]), r4(swk.get(d, np.nan)), r4(ddw.get(d, np.nan)), r4(sddw.get(d, np.nan))] for d in wk.index]
    ye = eq.resample("YE").last(); sye = spy.resample("YE").last()
    yr = ye.pct_change(); yr.iloc[0] = ye.iloc[0] - 1
    syr = sye.pct_change(); syr.iloc[0] = sye.iloc[0] - 1
    annual = [[d.year, r4(yr[d]), r4(syr[d])] for d in ye.index]
    crises = [[n, a, b, r4(ret_between(eq, a, b)), r4(ret_between(spy, a, b))] for n, a, b in CRISES]
    m = eq.resample("ME").last(); sm = spy.resample("ME").last()
    roll3 = ((m / m.shift(36)) ** (1 / 3) - 1); sroll3 = ((sm / sm.shift(36)) ** (1 / 3) - 1)
    rolling = [[d.strftime("%Y-%m"), r4(roll3[d]), r4(sroll3[d])] for d in m.index if not np.isnan(roll3[d])]
    # rolling 5-year windows (monthly starts): share beating SPY on return and on smoothness
    wins_r = wins_s = n = 0
    dly = eq.pct_change().dropna(); sdly = spy.pct_change().dropna()
    for k in range(0, len(m) - 60):
        a, b = m.index[k], m.index[k + 60]
        r1 = m.iloc[k + 60] / m.iloc[k]; r2 = sm.iloc[k + 60] / sm.iloc[k]
        x1 = dly[(dly.index > a) & (dly.index <= b)]; x2 = sdly[(sdly.index > a) & (sdly.index <= b)]
        sh1 = x1.mean() / x1.std() if x1.std() > 0 else 0; sh2 = x2.mean() / x2.std()
        n += 1; wins_r += r1 > r2; wins_s += sh1 > sh2
    # holdings, month-end average
    Hm = H.resample("ME").mean()
    keep = [c for c in Hm.columns if Hm[c].abs().max() > 0.02]
    holdings = {"assets": keep, "rows": [[d.strftime("%Y-%m")] + [r4(Hm.at[d, c]) for c in keep] for d in Hm.index]}
    avg_exposure = float(H.drop(columns=["SHY"], errors="ignore").sum(axis=1).mean())
    pct_time_out = float((H.drop(columns=["SHY"], errors="ignore").sum(axis=1) < 0.05).mean())
    worst_days = dly.nsmallest(1)
    return {"weekly": weekly, "annual": annual, "crises": crises, "rolling3": rolling,
            "roll5": {"windows": n, "beat_return": r4(wins_r / n), "beat_sharpe": r4(wins_s / n)},
            "holdings": holdings, "avg_exposure": r4(avg_exposure), "time_out": r4(pct_time_out),
            "best_year": max(annual[1:], key=lambda r: r[1])[:2], "worst_year": min(annual[1:], key=lambda r: r[1])[:2],
            "worst_day": [worst_days.index[0].strftime("%Y-%m-%d"), r4(worst_days.iloc[0])],
            "up_years_vs_spy": sum(1 for r in annual[1:] if r[1] > r[2]), "years_counted": len(annual) - 1}

def summary(eq):
    s = stats(eq, cash_eq)
    h1 = eq[eq.index < pd.Timestamp(MID)]; h2 = eq[eq.index >= pd.Timestamp(MID)]
    s1 = stats(norm(h1), cash_eq); s2 = stats(norm(h2), cash_eq)
    return {"cagr": r4(s["cagr"]), "sharpe": r4(s["sharpe"]), "maxdd": r4(s["maxdd"]),
            "h1_cagr": r4(s1["cagr"]), "h1_sharpe": r4(s1["sharpe"]), "h2_cagr": r4(s2["cagr"]), "h2_sharpe": r4(s2["sharpe"])}

def with_cost(c, fn):
    E.COST = c; DZ.COST = c
    try: return fn()
    finally: E.COST = 0.001; DZ.COST = 0.001



# ---------- every other strategy, built from run.py's registries ----------
def _registries():
    src = open(__file__.replace("analysis.py", "run.py")).read()
    ns = {}
    head = src[:src.index("def pack(")]
    exec(head, ns)
    d0 = src.index("import design as DZ"); d1 = src.index("for sid, name, fam, fn, p, rules in DESIGNED")
    exec(src[d0:d1], ns)
    return ns["PORT"], ns["SINGLE"], ns["DESIGNED"]

def build_overnight():
    o = load("SPY")
    on = (o.open.shift(-1) / o.close - 1)
    d = on.shift(1).reindex(idx).fillna(0) - 2 * 0.0002
    d = d[d.index >= pd.Timestamp(START)]
    eq = (1 + d).cumprod(); eq = pd.concat([pd.Series({eq.index[0] - pd.Timedelta(days=1): 1.0}), eq])
    H = pd.DataFrame({"SPY": 1.0}, index=eq.index)
    return norm(eq), H

def register_all():
    PORT, SINGLE, DESIGNED = _registries()
    for sid, name, fam, origin, fn, syms, freq, bench, rules in PORT:
        if sid not in STRATS: STRATS[sid] = dict(build=(lambda fn=fn, syms=syms, freq=freq: from_weights(fn, syms, freq)), variants=None)
    for sid, name, fam, origin, fn, rules in SINGLE:
        if sid not in STRATS: STRATS[sid] = dict(build=(lambda fn=fn: from_pos(fn)), variants=None)
    for sid, name, fam, fn, p, rules in DESIGNED:
        if sid not in STRATS: STRATS[sid] = dict(build=(lambda fn=fn, p=p: from_design(fn(*p))), variants=None)
    STRATS.setdefault("overnight", dict(build=build_overnight, variants=None))


if __name__ == "__main__":
    import sys
    register_all()
    only = sys.argv[1:] or list(STRATS)
    if only == ["--missing"]:
        done = set(json.load(open("analysis.json")))
        only = [k for k in STRATS if k not in done]
    spy_eq, _ = STRATS["bh_spy"]["build"]()
    out = {}
    try: out = json.load(open("analysis.json"))
    except Exception: pass
    for sid in only:
        cfg = STRATS[sid]
        eq, H = cfg["build"]()
        a = analyse(eq, H, spy_eq)
        a["costs"] = [[c, summary(with_cost(c, cfg["build"])[0])["cagr"]] for c in (0.0, 0.001, 0.0025, 0.005)]
        if cfg["variants"]:
            title, vs = cfg["variants"]
            a["variants"] = {"title": title, "rows": [[name] + list(summary(f()[0]).values()) for name, f in vs]}
        out[sid] = a
        print(sid, a["roll5"], a["avg_exposure"], flush=True)
        json.dump(out, open("analysis.json", "w"))
    print("done")
