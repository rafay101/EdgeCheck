import Link from "next/link";
import { notFound } from "next/navigation";
import { TimeChart, Holdings, AnnualBars } from "@/components/charts";
import Signup from "@/components/Signup";
import Platforms from "@/components/Platforms";
import { cloneHref, acrossMarkets } from "@/lib/clone";
import { all, byId, spy, KEPT, analysis, explainers, groupOf, isKept, failReason, meta, pct, spct, num, SITE, ASSET_COLOR, ASSET_NAME, type Stats } from "@/lib/data";

const IDS = ["bh_spy", ...KEPT, ...all.filter((q) => q.id !== "bh_spy" && !KEPT.includes(q.id)).map((q) => q.id)];
const DEFAULT_VARIANT: Record<string, string> = {
  rot3: "Top 3, 3/6/12m blend", new_rotlev: "15% target, 1.5x cap", "6040": "60/40", d200: "200-day", faber: "10-month",
  new_trendvol: "15%", voltgt: "12%", new_voltlev: "25% target, 1.5x cap", low10: "10 days", new_coredip: "50% core",
};

export function generateStaticParams() { return IDS.map((id) => ({ id })); }

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const s = byId((await params).id);
  if (!s) return { title: "EdgeCheck" };
  const q = s.name.replace(/\s*\(.*?\)\s*/g, " ").trim();
  const title = `Does the ${q} strategy work? 18-year backtest | EdgeCheck`;
  const description = `${explainers[s.id]?.tagline ?? ""} Tested 2008–2026 with costs: ${pct(s.stats.cagr)} a year vs ${pct(spy.stats.cagr)} for the S&P 500, worst fall ${pct(s.stats.maxdd, 0)}.`;
  return { title, description, alternates: { canonical: `${SITE}/s/${s.id}/` }, openGraph: { title, description, url: `${SITE}/s/${s.id}/`, type: "article" } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = byId(id); const a = analysis[id]; const x = explainers[id];
  if (!s || !a || !x || !IDS.includes(id)) notFound();
  const isSpy = id === "bh_spy";
  const g = groupOf(id);
  const dates = a.weekly.map((r) => r[0]);
  // exposure (share not in cash) for each week, from month-end holdings
  const hAssets = a.holdings.assets;
  const expByMonth = new Map(a.holdings.rows.map((r) => [r[0] as string, hAssets.reduce((t, k, j) => t + (k === "SHY" ? 0 : (r[j + 1] as number) ?? 0), 0)]));
  const band = dates.map((d) => expByMonth.get(d.slice(0, 7)) ?? 0);
  const name = isSpy ? "S&P 500" : "Strategy";
  const i = IDS.indexOf(id); const prev = IDS[(i - 1 + IDS.length) % IDS.length]; const next = IDS[(i + 1) % IDS.length];
  const crisisMax = Math.max(...a.crises.flatMap((c) => [Math.abs(c[3] ?? 0), Math.abs(c[4] ?? 0)]));
  const statRows: [string, (q: Stats | null | undefined) => string][] = [
    ["Return per year", (q) => pct(q?.cagr)], ["Sharpe ratio", (q) => num(q?.sharpe)], ["Worst fall", (q) => pct(q?.maxdd, 0)], ["Volatility", (q) => pct(q?.vol, 0)],
  ];
  return (
    <div className="wrap">
      <div className="phead">
        <div className="crumbs"><Link href="/strategies/">All strategies</Link> / {g?.title ?? (isSpy ? "Benchmark" : s.viral ? "Viral strategies" : "Tested, not kept")}</div>
        <div className="chips">
          <span className="chip blue">{s.family}</span>
          <span className="chip">{s.origin}</span>
          {s.origin.startsWith("New idea") && <span className="chip green">EdgeCheck original</span>}
          {s.designed && <span className="chip amber">Tested on unseen data</span>}
        </div>
        <h1>{s.name}</h1>
        <p className="lead">{x.tagline}</p>
        <div className="grid4" style={{ marginTop: 22 }}>
          <div className="tile"><div className="k">Return per year</div><div className="v">{pct(s.stats.cagr)}</div><div className="s">{isSpy ? "June 2008 to Dec 2026" : `S&P 500: ${pct(spy.stats.cagr)}`}</div></div>
          <div className="tile"><div className="k">Worst fall from a peak</div><div className="v">{pct(s.stats.maxdd, 0)}</div><div className="s">{isSpy ? "Oct 2008 to Mar 2009" : `S&P 500: ${pct(spy.stats.maxdd, 0)}`}</div></div>
          <div className="tile"><div className="k">Sharpe ratio</div><div className="v">{num(s.stats.sharpe)}</div><div className="s">{isSpy ? "Return per unit of risk" : `S&P 500: ${num(spy.stats.sharpe)}`}</div></div>
          <div className="tile"><div className="k">10,000 invested became</div><div className="v">{Math.round(a.weekly[a.weekly.length - 1][1] * 10000).toLocaleString("en-GB")}</div><div className="s">{isSpy ? "In dollars, before tax" : `S&P 500: ${Math.round(a.weekly[a.weekly.length - 1][2] * 10000).toLocaleString("en-GB")}`}</div></div>
        </div>
      </div>

      <nav className="toc" aria-label="On this page">
        <a href="#rules">The rules</a><a href="#performance">Performance</a><a href="#holdings">What it held</a><a href="#years">Year by year</a>
        <a href="#crises">Crashes</a><a href="#rolling">Consistency</a>{a.variants && <a href="#robustness">Robustness</a>}<a href="#research">Research</a><a href="#verdict">Verdict</a><a href="#run">Running it</a>{x.faq && <a href="#faq">FAQ</a>}
      </nav>

      <section className="narrow prose" style={{ marginTop: 28 }}>
        {!isKept(id) && (
          <div className="callout amber" style={{ marginBottom: 14 }}>
            <b>Didn&apos;t make our list.</b> It failed our keep test on {failReason(s)}. <Link href="/#strategies">See the {KEPT.length} strategies that passed</Link>.
          </div>
        )}
        <div className="callout"><b>In short.</b> {x.summary}</div>
        {s.designed && (
          <div className="callout amber" style={{ marginTop: 14 }}>
            <b>Designed on EdgeCheck, then tested blind.</b> We picked this rule&apos;s settings using {meta.start.slice(0, 4)}–{meta.split.slice(0, 4)} data only, froze them, and ran them once on {meta.split.slice(0, 4)}–{meta.end.slice(0, 4)}. Borrowing is charged at the T-bill rate plus 0.5% a year, which is cheaper than most UK retail investors can get.
          </div>
        )}
      </section>

      <section id="rules" className="narrow">
        <h2>The rules</h2>
        <p className="sub">Exactly what the backtest does. Signals use the day&apos;s closing price and trade at that close; money not invested earns short-term US Treasuries (SHY).</p>
        <div className="card"><ol className="steps">{x.how.map((h, k) => <li key={k}>{h}</li>)}</ol></div>
      </section>

      <section id="performance">
        <h2>Performance, {meta.start.slice(0, 4)} to {meta.end.slice(0, 4)}</h2>
        <p className="sub">What 1 unit invested in June 2008 grew to, after trading costs of {pct(meta.cost, 1)} per trade, on a log scale so equal percentage moves look equal.{!isSpy && " Shading shows how much of the money was invested in markets rather than cash."}</p>
        <div className="card">
          <div className="legend"><span><i className="ln" style={{ borderColor: "var(--c1)" }} />{s.name}</span>{!isSpy && <span><i className="ln dash" style={{ borderColor: "var(--c2)" }} />S&amp;P 500 buy &amp; hold</span>}{!isSpy && <span><i className="sw" style={{ background: "var(--c1)", opacity: .25 }} />Invested share</span>}</div>
          <TimeChart title="Growth of 1" dates={dates} fmt="money" log height={340}
            series={[...(isSpy ? [] : [{ label: "S&P 500", color: "var(--c2)", values: a.weekly.map((r) => r[2]), dash: true }]), { label: name, color: "var(--c1)", values: a.weekly.map((r) => r[1]), width: 2.4 }]}
            band={isSpy ? undefined : band} bandLabel="Invested" />
          <h3 style={{ marginTop: 26 }}>Drawdowns: how far below its last peak</h3>
          <p className="small muted">The depth and length of each slump. This is the chart that decides whether people stick with a strategy.</p>
          <TimeChart title="Drawdown" dates={dates} fmt="pct0" height={200} zero endLabels={false}
            series={[...(isSpy ? [] : [{ label: "S&P 500", color: "var(--c2)", values: a.weekly.map((r) => r[4]), width: 1.5 }]), { label: name, color: "var(--c1)", values: a.weekly.map((r) => r[3]), area: true }]} />
        </div>
        <div className="card tcard scroll" style={{ marginTop: 18 }}>
          <table>
            <thead><tr><th></th><th className="n">Full period</th>{!isSpy && <th className="n">S&amp;P 500</th>}<th className="n">{meta.start.slice(0, 4)}–{meta.split.slice(0, 4)}</th>{!isSpy && <th className="n">S&amp;P 500</th>}<th className="n">{meta.split.slice(0, 4)}–{meta.end.slice(0, 4)}</th>{!isSpy && <th className="n">S&amp;P 500</th>}</tr></thead>
            <tbody>
              {statRows.map(([label, f]) => (
                <tr key={label}><td>{label}</td><td className="n"><b>{f(s.stats)}</b></td>{!isSpy && <td className="n">{f(spy.stats)}</td>}<td className="n"><b>{f(s.halves[0])}</b></td>{!isSpy && <td className="n">{f(spy.halves[0])}</td>}<td className="n"><b>{f(s.halves[1])}</b></td>{!isSpy && <td className="n">{f(spy.halves[1])}</td>}</tr>
              ))}
              <tr><td>Luck-adjusted score</td><td className="n"><b>{pct(s.dsr, 0)}</b></td><td colSpan={5} className="tiny muted wrap-cell">Deflated Sharpe ratio after {meta.n_trials} trials. 95% would be convincing evidence of skill.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="holdings">
        <h2>What it held</h2>
        <p className="sub">Monthly average of each holding. {a.holdings.assets.length > 2 ? "Colours stay the same for each fund across the site." : ""} {a.holdings.rows.some((r) => hAssets.reduce((t, k, j) => t + (k === "SHY" ? 0 : (r[j + 1] as number) ?? 0), 0) > 1.01) ? "Anything above the dotted 100% line is bought with borrowed money." : ""} On average {pct(a.avg_exposure, 0)} of the money was in markets rather than cash{a.time_out > 0.01 ? `, and it was fully in cash ${pct(a.time_out, 0)} of the time` : ""}.</p>
        <div className="card">
          <Holdings dates={a.holdings.rows.map((r) => r[0] as string)} assets={hAssets} colors={hAssets.map((k) => ASSET_COLOR[k] ?? "var(--c8)")} names={hAssets.map((k) => ASSET_NAME[k] ?? k)}
            rows={a.holdings.rows.map((r) => r.slice(1).map((v) => (v as number) ?? 0))} />
        </div>
      </section>

      <section id="years">
        <h2>Year by year</h2>
        <p className="sub">Calendar-year returns. {isSpy ? "" : `It beat the S&P 500 in ${a.up_years_vs_spy} of ${a.years_counted} full years. `}Best year {a.best_year[0]} ({spct(a.best_year[1])}), worst year {a.worst_year[0]} ({spct(a.worst_year[1])}). The first bar covers June to December 2008 only.</p>
        <div className="card"><AnnualBars rows={a.annual} aLabel={s.name} bLabel="S&P 500" /></div>
      </section>

      <section id="crises">
        <h2>Through every crash since 2008</h2>
        <p className="sub">Return from the S&amp;P 500&apos;s peak to its low in each sell-off, plus the two big rebounds. Missing a rebound costs as much as riding a crash.</p>
        <div className="card tcard scroll">
          <table>
            <thead><tr><th>Episode</th><th>Dates</th><th className="n">{isSpy ? "S&P 500" : "Strategy"}</th>{!isSpy && <th className="n">S&amp;P 500</th>}{!isSpy && <th className="n">Difference</th>}</tr></thead>
            <tbody>
              {a.crises.map(([nm, d0, d1, r, b]) => (
                <tr key={nm}>
                  <td>{nm}</td><td className="muted small">{d0.slice(0, 7)} to {d1.slice(0, 7)}</td>
                  <td className="n"><div className="bar-cell"><span className={(r ?? 0) < 0 ? "neg" : "pos"}>{spct(r)}</span><span className="bar" style={{ width: `${(Math.abs(r ?? 0) / crisisMax) * 120}px`, background: "var(--c1)" }} /></div></td>
                  {!isSpy && <td className="n"><div className="bar-cell"><span className="muted">{spct(b)}</span><span className="bar" style={{ width: `${(Math.abs(b ?? 0) / crisisMax) * 120}px`, background: "var(--c2)" }} /></div></td>}
                  {!isSpy && <td className={`n ${(r ?? 0) - (b ?? 0) >= 0 ? "pos" : "neg"}`}><b>{spct((r ?? 0) - (b ?? 0))}</b></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="rolling">
        <h2>Consistency</h2>
        <p className="sub">Return per year over the previous three years, measured every month. Where the blue line is above the orange, the strategy was ahead over that stretch.{!isSpy && ` Across ${a.roll5.windows} overlapping 5-year periods it beat the S&P 500's return in ${pct(a.roll5.beat_return, 0)} and gave a smoother ride (higher Sharpe ratio) in ${pct(a.roll5.beat_sharpe, 0)}.`}</p>
        <div className="card">
          <div className="legend"><span><i className="ln" style={{ borderColor: "var(--c1)" }} />{s.name}</span>{!isSpy && <span><i className="ln dash" style={{ borderColor: "var(--c2)" }} />S&amp;P 500</span>}</div>
          <TimeChart title="Rolling 3-year return" dates={a.rolling3.map((r) => r[0])} fmt="pct0" height={240} zero
            series={[...(isSpy ? [] : [{ label: "S&P 500", color: "var(--c2)", values: a.rolling3.map((r) => r[2]), dash: true }]), { label: name, color: "var(--c1)", values: a.rolling3.map((r) => r[1]) }]} />
        </div>
      </section>

      {a.variants && (
        <section id="robustness">
          <h2>Does it depend on the exact settings?</h2>
          <p className="sub">A real effect should survive small changes to its settings. If only one setting works, the backtest is probably fitting noise. The highlighted row is the version shown on this page.</p>
          <div className="card tcard scroll">
            <table>
              <thead><tr><th>{a.variants.title}</th><th className="n">Return / yr</th><th className="n">Sharpe</th><th className="n">Worst fall</th><th className="n">2008–17 return</th><th className="n">2017–26 return</th><th className="n">2017–26 Sharpe</th></tr></thead>
              <tbody>
                {a.variants.rows.map((r) => (
                  <tr key={r[0]} className={r[0] === DEFAULT_VARIANT[id] ? "hl" : ""}>
                    <td>{r[0]}</td><td className="n">{pct(r[1])}</td><td className="n">{num(r[2])}</td><td className="n">{pct(r[3], 0)}</td><td className="n">{pct(r[4])}</td><td className="n">{pct(r[6])}</td><td className="n">{num(r[7])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="narrow">
        <h3>What trading costs do to it</h3>
        <p className="small muted">Return per year at different costs per trade. We use 0.1%. UK investors usually pay 0.1% to 0.5% once FX fees and spreads are included.</p>
        <div className="card tcard scroll">
          <table><thead><tr>{a.costs.map(([c]) => <th key={c} className="n">{c === 0 ? "No costs" : `${(c * 100).toFixed(c < 0.0025 ? 1 : 2)}% per trade`}</th>)}</tr></thead>
            <tbody><tr>{a.costs.map(([c, r]) => <td key={c} className="n">{pct(r)}</td>)}</tr></tbody></table>
        </div>
      </section>

      <section id="research" className="narrow prose">
        <h2>Why it might work</h2>
        {x.why.map((p, k) => <p key={k}>{p}</p>)}
        <h3>What the research says</h3>
        <ul className="evidence">
          {x.evidence.map((e, k) => <li key={k}>{e.text}<a className="src" href={e.url} target="_blank" rel="noopener noreferrer">{e.source} ↗</a></li>)}
        </ul>
      </section>

      <section id="verdict" className="narrow prose">
        <h2>Our verdict</h2>
        {x.our_result.map((p, k) => <p key={k}>{p}</p>)}
        <h3>What could go wrong</h3>
        <ul className="risks">{x.risks.map((r, k) => <li key={k}>{r}</li>)}</ul>
      </section>

      <section id="run" className="narrow prose">
        <h2>Running it from the UK</h2>
        <ul>{x.how_to_run.map((r, k) => <li key={k}>{r}</li>)}</ul>
        {cloneHref(s.id) && <div className="callout" style={{ marginTop: 14 }}><b>Clone and tweak it.</b> Open this rule in the tester, change the settings or the market (UK, Bitcoin, gold, forex), and publish your version to be paper-traded live. <a className="chipbtn" style={{ marginLeft: 6 }} href={cloneHref(s.id)!}>Clone this strategy →</a></div>}
        <div className="callout"><b>Who it suits.</b> {x.who_for}</div>
        <p className="tiny muted" style={{ marginTop: 14 }}>General information, not personal advice. Tax treatment depends on your circumstances and can change.</p>
      </section>

      {acrossMarkets(s.id) && (() => { const rows = acrossMarkets(s.id)!; const n = rows.filter((r) => r.pass).length; return (
        <section id="markets">
          <h2>The same rule on {rows.length} other markets</h2>
          <p className="muted narrow">Does it only work on the S&amp;P 500, or is it a general idea? Here it is unchanged on stocks, gold, silver, Bitcoin and currencies. It passes our keep test on <b>{n} of {rows.length}</b>.</p>
          <div className="card scroll" style={{ padding: 0 }}><table>
            <thead><tr><th>Market</th><th className="n">Rule / yr</th><th className="n">Holding / yr</th><th className="n">Sharpe</th><th className="n">Holding</th><th className="n">Worst fall</th><th className="n">Holding</th><th>Keep test</th><th></th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.a.sym}><td><a href={`/a/${r.a.slug}/`}>{r.a.short}</a></td><td className="n"><b>{pct(r.cagr)}</b></td><td className="n muted">{pct(r.bcagr)}</td><td className="n"><b>{r.sharpe.toFixed(2)}</b></td><td className="n muted">{r.bsharpe.toFixed(2)}</td><td className="n"><b>{pct(r.maxdd, 0)}</b></td><td className="n muted">{pct(r.bmaxdd, 0)}</td>
              <td>{r.pass ? <span className="badge good">Passes</span> : <span className="badge neutral">No</span>}</td><td><a className="chipbtn" href={r.href}>Tweak</a></td></tr>)}</tbody></table></div>
        </section>); })()}

      {s.per_asset && (
        <section>
          <h2>The same rule on {s.per_asset.length} markets and stocks</h2>
          <p className="sub">Beat buying and holding on return in {s.beat_count} of {s.per_asset.length}, and on Sharpe ratio in {s.sharpe_beat_count} of {s.per_asset.length}. Stocks were picked across large, mid and small caps by today&apos;s size, so the small caps are mostly companies that shrank.</p>
          <div className="card tcard scroll">
            <table>
              <thead><tr><th>Market</th><th className="n">Return / yr</th><th className="n">Holding</th><th className="n">Sharpe</th><th className="n">Holding</th><th className="n">Worst fall</th><th className="n">Holding</th><th className="n">Trades</th><th className="n">Time in</th></tr></thead>
              <tbody>
                {s.per_asset.map((p) => (
                  <tr key={p.asset}><td>{p.asset}</td>
                    <td className={`n ${p.cagr > p.bh_cagr ? "pos" : ""}`}>{pct(p.cagr)}</td><td className="n muted">{pct(p.bh_cagr)}</td>
                    <td className={`n ${p.sharpe > p.bh_sharpe ? "pos" : ""}`}>{num(p.sharpe)}</td><td className="n muted">{num(p.bh_sharpe)}</td>
                    <td className="n">{pct(p.maxdd, 0)}</td><td className="n muted">{pct(p.bh_maxdd, 0)}</td><td className="n">{p.trades}</td><td className="n">{pct(p.exposure, 0)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {x.faq && x.faq.length > 0 && (
        <section id="faq" className="narrow prose">
          <h2>Common questions</h2>
          {x.faq.map((f, k) => <div key={k} className="faq"><h3>{f.q}</h3><p>{f.a}</p></div>)}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: x.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
        </section>
      )}

      {!isSpy && <section className="narrow"><Platforms /></section>}
      <section className="narrow" style={{ marginTop: 40 }}><Signup /></section>

      <div className="grid2" style={{ marginTop: 48 }}>
        <Link className="card scard" href={`/s/${prev}/`}><span className="tiny muted">← Previous</span><span className="name">{byId(prev)!.name}</span></Link>
        <Link className="card scard" href={`/s/${next}/`} style={{ textAlign: "right" }}><span className="tiny muted">Next →</span><span className="name">{byId(next)!.name}</span></Link>
      </div>
    </div>
  );
}
