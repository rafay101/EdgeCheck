"""Backtest engine: loads data, runs strategies, computes honest stats."""
import os, math
import numpy as np, pandas as pd
from scipy.stats import norm

DATA = os.path.join(os.path.dirname(__file__), "data")
START, MID, END = "2008-06-01", "2017-06-01", None
COST = 0.001  # 0.1% of value traded

_cache = {}
def load(sym):
    sym = sym.replace("^", "")
    if sym not in _cache:
        df = pd.read_csv(os.path.join(DATA, sym + ".csv"), parse_dates=["date"]).set_index("date")
        _cache[sym] = df
    return _cache[sym]

def panel(syms, field="close"):
    idx = load("SPY").index
    return pd.DataFrame({s: load(s)[field].reindex(idx).ffill(limit=5) for s in syms})

# ---------- indicators ----------
def sma(s, n): return s.rolling(n).mean()
def ema(s, n): return s.ewm(span=n, adjust=False).mean()
def rsi(s, n):
    d = s.diff(); up = d.clip(lower=0); dn = -d.clip(upper=0)
    au = up.ewm(alpha=1/n, adjust=False).mean(); ad = dn.ewm(alpha=1/n, adjust=False).mean()
    return 100 - 100 / (1 + au / ad.replace(0, 1e-12))
def atr(df, n):
    pc = df.close.shift()
    tr = pd.concat([df.high - df.low, (df.high - pc).abs(), (df.low - pc).abs()], axis=1).max(axis=1)
    return tr.ewm(alpha=1/n, adjust=False).mean()

# ---------- simulation ----------
def sim_weights(weight_fn, syms, freq="M", start=START, rec=None):
    """weight_fn(date_index_position, closes_df) -> dict weights decided at that close."""
    px = panel(sorted(set(syms) | {"SHY"}))
    rets = px.pct_change().fillna(0.0)
    dates = px.index
    i0 = dates.searchsorted(pd.Timestamp(start))
    month = dates.month.values
    w = {"SHY": 1.0}; eq = 1.0; out = []; turnover = 0.0; switches = 0
    for i in range(i0, len(dates) - 1):
        is_me = (i == len(dates) - 1) or month[i + 1] != month[i]
        if freq == "D" or (freq == "M" and is_me):
            nw = weight_fn(i, px)
            if nw is not None:
                nw = {k: v for k, v in nw.items() if v > 1e-9}
                to = sum(abs(nw.get(k, 0) - w.get(k, 0)) for k in set(w) | set(nw))
                if to > 1e-6:
                    eq *= 1 - globals()['COST'] * to  # 0.1% on each unit bought and each unit sold
                    turnover += to / 2; switches += 1
                w = nw
        r = sum(v * rets[k].iat[i + 1] for k, v in w.items())
        eq *= 1 + r
        out.append((dates[i + 1], eq))
        if rec is not None: rec.append((dates[i + 1], dict(w)))
        g = 1 + r
        w = {k: v * (1 + rets[k].iat[i + 1]) / g for k, v in w.items()} if g > 0 else w
    s = pd.Series(dict(out))
    s = pd.concat([pd.Series({dates[i0]: 1.0}), s])
    return s, {"rebalances": switches, "turnover_per_yr": turnover / (len(s) / 252)}

def sim_position(pos, sym, start=START, cash="SHY", ret=None):
    """pos: Series 0..1 decided at close t, held over t->t+1. Cash earns SHY."""
    px = load(sym).close
    idx = load("SPY").index
    r = (ret if ret is not None else px.pct_change()).reindex(idx).fillna(0)
    c = load(cash).close.reindex(idx).ffill().pct_change().fillna(0)
    pos = pos.reindex(idx).fillna(0).clip(0, 1)
    held = pos.shift(1).fillna(0)
    trade = held.diff().abs().fillna(0)
    daily = held * r + (1 - held) * c - trade * COST
    first = max(pd.Timestamp(start), px.dropna().index[0] + pd.Timedelta(days=400))
    daily = daily[daily.index >= first]
    eq = (1 + daily).cumprod()
    eq = pd.concat([pd.Series({eq.index[0] - pd.Timedelta(days=1): 1.0}), eq])
    entries = int(((held.diff() > 0.5) & (held.index >= eq.index[0])).sum())
    return eq, {"trades": entries, "exposure": float(held[held.index >= eq.index[0]].mean())}

def buy_hold(sym, start):
    return sim_position(pd.Series(1.0, index=load("SPY").index), sym, start=start)[0]

# ---------- stats ----------
def stats(eq, cash_eq=None):
    eq = eq.dropna()
    yrs = (eq.index[-1] - eq.index[0]).days / 365.25
    cagr = eq.iloc[-1] ** (1 / yrs) - 1
    d = eq.pct_change().dropna()
    if cash_eq is not None:
        rf = cash_eq.reindex(eq.index).ffill().pct_change().dropna().reindex(d.index).fillna(0)
        ex = d - rf
    else:
        ex = d
    sharpe = ex.mean() / ex.std() * math.sqrt(252) if ex.std() > 0 else 0
    dd = (eq / eq.cummax() - 1).min()
    return {"cagr": cagr, "sharpe": sharpe, "maxdd": dd, "vol": d.std() * math.sqrt(252),
            "skew": float(d.skew()), "kurt": float(d.kurt()) + 3, "n": len(d), "years": yrs}

def halves(eq, cash_eq):
    a = eq[eq.index < pd.Timestamp(MID)]; b = eq[eq.index >= pd.Timestamp(MID)]
    out = []
    for part in (a, b):
        if len(part) > 252:
            out.append(stats(part / part.iloc[0], cash_eq))
        else:
            out.append(None)
    return out

def deflated_sharpe(sr_ann, n_obs, skew, kurt, n_trials, sr_var_ann):
    """Bailey & Lopez de Prado DSR: prob. true Sharpe > expected max of n_trials noise Sharpes."""
    sr = sr_ann / math.sqrt(252); var = sr_var_ann / 252
    emc = 0.5772156649
    if n_trials > 1:
        sr0 = math.sqrt(var) * ((1 - emc) * norm.ppf(1 - 1 / n_trials) + emc * norm.ppf(1 - 1 / (n_trials * math.e)))
    else:
        sr0 = 0
    denom = math.sqrt(max(1e-12, 1 - skew * sr + (kurt - 1) / 4 * sr ** 2))
    return float(norm.cdf((sr - sr0) * math.sqrt(n_obs - 1) / denom))

def monthly_curve(eq):
    m = eq.resample("ME").last().dropna()
    return [[d.strftime("%Y-%m"), round(float(v), 4)] for d, v in m.items()]
