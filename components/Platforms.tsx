import { PLATFORMS } from "@/lib/platforms";

export default function Platforms() {
  const aff = PLATFORMS.some((p) => p.affiliate);
  return (
    <div className="card flat" style={{ marginTop: 32 }}>
      <h3 style={{ marginTop: 0 }}>Where UK investors can run strategies like this</h3>
      <p className="small muted">Running a rule inside a Stocks and Shares ISA or SIPP keeps frequent switches free of capital gains tax. Check each platform&apos;s fees and fund list yourself; we don&apos;t rank them.</p>
      <ul className="plist">
        {PLATFORMS.map((p) => (
          <li key={p.name}><a href={p.url} target="_blank" rel={`noopener noreferrer${p.affiliate ? " sponsored" : ""}`}><b>{p.name}</b> ↗</a><span className="small muted">{p.note}</span></li>
        ))}
      </ul>
      <p className="tiny muted">Capital at risk. {aff ? "Some links are affiliate links: we may earn a commission at no cost to you, which never affects our test results." : "We don't earn anything from these links."}</p>
    </div>
  );
}
