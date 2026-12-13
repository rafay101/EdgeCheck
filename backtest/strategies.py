"""Strategy definitions. Each returns (equity_curve, extra_info)."""
import numpy as np, pandas as pd
from engine import *

def R(px, s, i, k):
    return px[s].iat[i] / px[s].iat[i - k] - 1

def MA(px, s, i, k):
    return px[s].iloc[i - k + 1:i + 1].mean()

def mom13612(px, s, i):
    return (12 * R(px, s, i, 21) + 4 * R(px, s, i, 63) + 2 * R(px, s, i, 126) + R(px, s, i, 252)) / 4

# ---------------- portfolio (multi-asset) strategies ----------------
def p_bh(px_syms):
    return lambda i, px: {px_syms: 1.0}

def p_6040(i, px): return {"SPY": 0.6, "IEF": 0.4}
def p_perm(i, px): return {"SPY": 0.25, "TLT": 0.25, "GLD": 0.25, "SHY": 0.25}
def p_allweather(i, px): return {"SPY": 0.30, "TLT": 0.40, "IEF": 0.15, "GLD": 0.075, "DBC": 0.075}

def p_faber_spy(i, px): return {"SPY": 1} if px.SPY.iat[i] > MA(px, "SPY", i, 210) else {"SHY": 1}
def p_200d(i, px): return {"SPY": 1} if px.SPY.iat[i] > MA(px, "SPY", i, 200) else {"SHY": 1}

def p_gtaa5(i, px):
    w = {}
    for s in ["SPY", "EFA", "IEF", "DBC", "VNQ"]:
        k = s if px[s].iat[i] > MA(px, s, i, 210) else "SHY"
        w[k] = w.get(k, 0) + 0.2
    return w

def p_gem(i, px):
    s, e, c = R(px, "SPY", i, 252), R(px, "EFA", i, 252), R(px, "SHY", i, 252)
    if s > c: return {"SPY": 1} if s >= e else {"EFA": 1}
    return {"AGG": 1}

def p_vaa_g4(i, px):
    risky = ["SPY", "EFA", "EEM", "AGG"]; safe = ["SHY", "IEF", "LQD"]
    sc = {s: mom13612(px, s, i) for s in risky}
    if min(sc.values()) > 0:
        return {max(sc, key=sc.get): 1}
    ss = {s: mom13612(px, s, i) for s in safe}
    return {max(ss, key=ss.get): 1}

def p_daa(i, px):
    risky = ["SPY", "IWM", "QQQ", "VGK", "EWJ", "VWO", "VNQ", "GSG", "GLD", "TLT", "HYG", "LQD"]
    safe = ["SHY", "IEF", "LQD"]
    bad = sum(mom13612(px, s, i) <= 0 for s in ["VWO", "BND"])
    top = sorted(risky, key=lambda s: mom13612(px, s, i), reverse=True)
    best_safe = max(safe, key=lambda s: mom13612(px, s, i))
    if bad == 2: return {best_safe: 1}
    if bad == 1:
        w = {s: 0.5 / 3 for s in top[:3]}; w[best_safe] = w.get(best_safe, 0) + 0.5; return w
    return {s: 1 / 6 for s in top[:6]}

def p_paa(i, px):
    risky = ["SPY", "QQQ", "IWM", "VGK", "EWJ", "EEM", "VNQ", "GSG", "GLD", "HYG", "LQD", "TLT"]
    sc = {s: px[s].iat[i] / MA(px, s, i, 273) - 1 for s in risky}
    n_bad = sum(v <= 0 for v in sc.values())
    bf = min(1.0, n_bad / (12 - 2 * 3))
    good = sorted([s for s in risky if sc[s] > 0], key=sc.get, reverse=True)[:6]
    safe = max(["SHY", "IEF"], key=lambda s: px[s].iat[i] / MA(px, s, i, 273))
    w = {safe: bf}
    if good:
        for s in good: w[s] = w.get(s, 0) + (1 - bf) / len(good)
    else:
        w[safe] = 1
    return w

ROT8 = ["SPY", "QQQ", "IWM", "EFA", "EEM", "TLT", "GLD", "VNQ"]
def rotation(univ, top_n, lbs):
    def f(i, px):
        sc = lambda s: np.mean([R(px, s, i, k) for k in lbs])
        c = sc("SHY"); ranked = sorted(univ, key=sc, reverse=True)[:top_n]
        w = {}
        for s in ranked:
            k = s if sc(s) > c else "SHY"; w[k] = w.get(k, 0) + 1 / top_n
        return w
    return f

SECTORS = ["XLK", "XLF", "XLE", "XLV", "XLY", "XLP", "XLI", "XLU", "XLB"]
def p_sector(i, px):
    if px.SPY.iat[i] < MA(px, "SPY", i, 210): return {"SHY": 1}
    top = sorted(SECTORS, key=lambda s: R(px, s, i, 126), reverse=True)[:3]
    return {s: 1 / 3 for s in top}

def p_invvol(i, px):
    assets = ["SPY", "EFA", "TLT", "GLD", "DBC"]
    rets = px[assets].iloc[i - 63:i + 1].pct_change().dropna()
    iv = 1 / rets.std(); iv = iv / iv.sum()
    return dict(iv)

def p_voltarget(i, px):
    r = px.SPY.iloc[i - 21:i + 1].pct_change().dropna()
    vol = r.std() * np.sqrt(252)
    x = min(1.0, 0.12 / vol) if vol > 0 else 1
    return {"SPY": x, "SHY": 1 - x}

# ---- new ideas ----
def p_rot_ensemble(i, px):
    """NEW: average of 12 rotation variants (top 2/3/4 x 4 lookback sets) to avoid parameter luck."""
    w = {}
    variants = [(n, lb) for n in (2, 3, 4) for lb in ([63], [126], [252], [63, 126, 252])]
    for n, lb in variants:
        for k, v in rotation(ROT8, n, lb)(i, px).items():
            w[k] = w.get(k, 0) + v / len(variants)
    return w

def p_trend_ensemble(i, px):
    """NEW: SPY exposure = share of 1..12-month lookbacks with positive excess momentum."""
    votes = [R(px, "SPY", i, 21 * m) > R(px, "SHY", i, 21 * m) for m in range(1, 13)]
    x = sum(votes) / 12
    return {"SPY": x, "SHY": 1 - x}

def p_trend_hedge(i, px):
    """NEW: SPY above 10-month average, else the stronger of TLT/GLD/SHY over 3 months."""
    if px.SPY.iat[i] > MA(px, "SPY", i, 210): return {"SPY": 1}
    alt = max(["TLT", "GLD", "SHY"], key=lambda s: R(px, s, i, 63))
    return {alt: 1}

def p_vix_term(i, px):
    """NEW: hold SPY unless VIX > VIX3M (fear curve inverted) for 2+ days; then SHY."""
    inv = (px["VIX"].iloc[i - 1:i + 1] > px["VIX3M"].iloc[i - 1:i + 1]).all()
    return {"SHY": 1} if inv else {"SPY": 1}

def p_trend_voltarget(i, px):
    """NEW: 200-day trend filter combined with 15% volatility targeting."""
    if px.SPY.iat[i] < MA(px, "SPY", i, 200): return {"SHY": 1}
    r = px.SPY.iloc[i - 21:i + 1].pct_change().dropna(); vol = r.std() * np.sqrt(252)
    x = min(1.0, 0.15 / vol) if vol > 0 else 1
    return {"SPY": x, "SHY": 1 - x}

def p_qqq_trend_ensemble(i, px):
    """NEW: trend ensemble applied to QQQ with a gold/bond fallback."""
    votes = [R(px, "QQQ", i, 21 * m) > R(px, "SHY", i, 21 * m) for m in range(1, 13)]
    x = sum(votes) / 12
    alt = max(["IEF", "GLD", "SHY"], key=lambda s: R(px, s, i, 63))
    return {"QQQ": x, alt: 1 - x} if x < 1 else {"QQQ": 1}

# ---------------- single-asset signal strategies ----------------
def stateful(entry, exit_):
    """Build 0/1 position from boolean entry/exit series."""
    pos = np.zeros(len(entry)); inp = False
    e, x = entry.values, exit_.values
    for k in range(len(pos)):
        if not inp and e[k]: inp = True
        elif inp and x[k]: inp = False
        pos[k] = 1 if inp else 0
    return pd.Series(pos, index=entry.index)

def s_golden(df):
    return (sma(df.close, 50) > sma(df.close, 200)).astype(float)

def s_macd(df):
    m = ema(df.close, 12) - ema(df.close, 26); sig = ema(m, 9)
    return (m > sig).astype(float)

def s_rsi30(df):
    r = rsi(df.close, 14); return stateful(r < 30, r > 50)

def s_rsi2(df):
    r = rsi(df.close, 2)
    return stateful((r < 10) & (df.close > sma(df.close, 200)), df.close > sma(df.close, 5))

def s_ibs(df):
    ibs = (df.close - df.low) / (df.high - df.low).replace(0, np.nan)
    return stateful(ibs < 0.2, ibs > 0.8)

def s_10dlow(df):
    low10 = df.close <= df.close.rolling(10).min()
    entry = low10 & (df.close > sma(df.close, 200))
    pos = np.zeros(len(df)); hold = 0
    for k, e in enumerate(entry.values):
        if hold > 0: hold -= 1
        elif e: hold = 10
        pos[k] = 1 if hold > 0 else 0
    return pd.Series(pos, index=df.index)

def s_3down(df):
    down = (df.close < df.close.shift()).rolling(3).sum() == 3
    return stateful(down & (df.close > sma(df.close, 200)), df.close > df.close.shift())

def s_supertrend(df, n=10, mult=3):
    a = atr(df, n); hl2 = (df.high + df.low) / 2
    up = (hl2 - mult * a).values; dn = (hl2 + mult * a).values; c = df.close.values
    trend = np.ones(len(df)); fu = up.copy(); fd = dn.copy()
    for k in range(1, len(df)):
        fu[k] = max(up[k], fu[k - 1]) if c[k - 1] > fu[k - 1] else up[k]
        fd[k] = min(dn[k], fd[k - 1]) if c[k - 1] < fd[k - 1] else dn[k]
        if c[k] > fd[k - 1]: trend[k] = 1
        elif c[k] < fu[k - 1]: trend[k] = -1
        else: trend[k] = trend[k - 1]
    return pd.Series((trend > 0).astype(float), index=df.index)

def s_donchian(df):
    hi = df.high.rolling(20).max().shift(); lo = df.low.rolling(10).min().shift()
    return stateful(df.close > hi, df.close < lo)

def s_bollinger(df):
    m = sma(df.close, 20); sd = df.close.rolling(20).std()
    return stateful(df.close > m + 2 * sd, df.close < m)

def s_ichimoku(df):
    tenkan = (df.high.rolling(9).max() + df.low.rolling(9).min()) / 2
    kijun = (df.high.rolling(26).max() + df.low.rolling(26).min()) / 2
    a = ((tenkan + kijun) / 2).shift(26); b = ((df.high.rolling(52).max() + df.low.rolling(52).min()) / 2).shift(26)
    return ((df.close > pd.concat([a, b], axis=1).max(axis=1)) & (tenkan > kijun)).astype(float)

def s_stoch(df):
    k = 100 * (df.close - df.low.rolling(14).min()) / (df.high.rolling(14).max() - df.low.rolling(14).min())
    d = k.rolling(3).mean()
    return stateful((k > d) & (k.shift() <= d.shift()) & (k < 20), k > 80)

def s_tom(df):
    """Turn of month: hold from the last trading day's close... i.e. last day + first 3 days."""
    idx = df.index; m = idx.month
    pos = np.zeros(len(idx))
    # day number in month and days to month end
    s = pd.Series(1, index=idx)
    nth = s.groupby([idx.year, m]).cumsum().values
    rev = s[::-1].groupby([idx.year[::-1], m[::-1]]).cumsum()[::-1].values
    # held over t->t+1 when t is 2nd-last day (to capture last day) through day 3
    pos = ((rev == 2) | (rev == 1) | (nth <= 2)).astype(float)
    return pd.Series(pos, index=idx)

def s_sellmay(df):
    return pd.Series(((df.index.month >= 11) | (df.index.month <= 4)).astype(float), index=df.index).shift(-1).fillna(1)

def s_ma_dip_new(df):
    """NEW: in an uptrend (above 200d), buy a 2-day RSI dip only if 20-day volatility is below its 1-year median; exit on 5-day high."""
    vol = df.close.pct_change().rolling(20).std()
    calm = vol < vol.rolling(252).median()
    r = rsi(df.close, 2)
    return stateful((r < 10) & (df.close > sma(df.close, 200)) & calm, df.close >= df.close.rolling(5).max())

def s_trend_dip_new(df):
    """NEW: core trend + dip top-up. 50% invested when above 200d; 100% during an RSI(2)<10 dip until close > 5-day average."""
    up = (df.close > sma(df.close, 200)).astype(float) * 0.5
    dip = s_rsi2(df) * 0.5
    return (up + dip).clip(0, 1)

# chart patterns (event based) ---------------------------------------
def _fit(xs, ys):
    m, b = np.polyfit(xs, ys, 1); return m, b

def pattern_trades(df, start):
    H, L, C, O = df.high.values, df.low.values, df.close.values, df.open.values
    n = len(C); trades = []; last = -99
    t0 = df.index.searchsorted(pd.Timestamp(start))
    for i in range(max(80, t0), n - 1):
        if i - last < 5: continue
        sig = None
        for W in (20, 40, 60):
            s = i - W; P = 3
            ph = [j for j in range(s + P, i - 1) if H[j] == H[max(s, j - P):min(i, j + P + 1)].max()]
            pl = [j for j in range(s + P, i - 1) if L[j] == L[max(s, j - P):min(i, j + P + 1)].min()]
            if len(ph) < 2 or len(pl) < 2: continue
            mu, bu = _fit(ph, H[ph]); ml, bl = _fit(pl, L[pl])
            u = lambda x: mu * x + bu; l = lambda x: ml * x + bl
            xs = np.arange(s, i)
            if (C[s:i] > u(xs) * 1.02).any() or (C[s:i] < l(xs) * 0.98).any(): continue
            w0, w1 = u(s) - l(s), u(i - 1) - l(i - 1)
            if w1 <= 0: continue
            su, sl = mu / C[i - 1] * 100, ml / C[i - 1] * 100
            conv, flat = w1 < w0 * 0.7, 0.04
            if not (C[i] > u(i) and C[i - 1] <= u(i - 1)): continue
            pole = C[s] / C[s - 15] - 1 if s >= 15 else 0
            t = None
            if abs(su) < flat and sl > flat and conv: t = "Ascending triangle"
            elif su < -flat and abs(sl) < flat and conv: t = "Descending triangle"
            elif su < -flat and sl > flat and conv: t = "Bull pennant" if pole > 0.10 else "Symmetrical triangle"
            elif su < -flat and sl < -flat and conv: t = "Falling wedge"
            elif su > flat and sl > flat and conv: t = "Rising wedge"
            elif abs(su) < flat and not conv and len(ph) >= 3: t = "Horizontal resistance"
            elif su < -flat and not conv and len(ph) >= 3: t = "Falling trendline"
            if t:
                stop = min(l(i), L[i - 5:i].min())
                if stop < C[i]: sig = (t, stop); break
        if not sig: continue
        last = i; t, stop = sig; ep = C[i]; tgt = ep + 2 * (ep - stop); x = None
        for j in range(i + 1, n):
            if O[j] <= stop: x = O[j]; break
            if L[j] <= stop: x = stop; break
            if O[j] >= tgt: x = O[j]; break
            if H[j] >= tgt: x = tgt; break
            if j - i >= 30: x = C[j]; break
        if x is None: j = n - 1; x = C[j]
        trades.append({"type": t, "i": i, "j": j, "ret": x / ep * (1 - COST) / (1 + COST) - 1})
    return trades

def s_patterns(df):
    """Every chart-pattern breakout traded one at a time (non-overlapping), as a 0/1 position with exact returns."""
    trades = pattern_trades(df, START)
    pos = np.zeros(len(df)); busy = -1
    for t in trades:
        if t["i"] <= busy: continue
        pos[t["i"]:t["j"]] = 1; busy = t["j"]
    return pd.Series(pos, index=df.index)
