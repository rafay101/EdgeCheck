/** Tiny growth chart for cards: strategy (solid) vs S&P 500 (dashed), log scale. Server-rendered. */
export default function Spark({ a, b }: { a: number[]; b: number[] }) {
  const W = 300, H = 70, P = 3;
  const all = [...a, ...b].filter((v) => v > 0);
  const lo = Math.log(Math.min(...all)), hi = Math.log(Math.max(...all));
  const pts = (v: number[]) => v.map((q, i) => `${i ? "L" : "M"}${(P + (i / (v.length - 1)) * (W - 2 * P)).toFixed(1)},${(P + (1 - (Math.log(q) - lo) / (hi - lo)) * (H - 2 * P)).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" aria-hidden="true" style={{ display: "block" }}>
      <path d={pts(b)} fill="none" stroke="var(--c2)" strokeWidth={1.5} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
      <path d={pts(a)} fill="none" stroke="var(--c1)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
