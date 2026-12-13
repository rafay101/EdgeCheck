import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { allStrategies } from "@/lib/community";
import { readAll } from "@/lib/store";
import { AdminLogin, AdminActions } from "@/components/AdminPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Moderation | EdgeCheck", robots: { index: false } };

export default async function Page() {
  if (!(await isAdmin())) return (<div className="wrap narrow phead"><h1>Moderation</h1>{process.env.ADMIN_KEY ? <AdminLogin /> : <p>Set ADMIN_KEY in the Vercel project to enable moderation.</p>}</div>);
  const list = await allStrategies(true);
  const reports = await readAll<{ id: string; by: string; reason: string; at: string }>("reports/");
  const subs = (await readAll<{ markets?: string[] }>("signups/"));
  const flagged = list.filter((s) => s.status === "hidden" || s.reports.length);
  const counts: Record<string, number> = {}; subs.forEach((s) => (s.markets ?? []).forEach((m) => (counts[m] = (counts[m] ?? 0) + 1)));
  const Row = ({ s }: { s: (typeof list)[number] }) => (<tr><td><Link href={`/c/${s.id}/`}>{s.title}</Link><div className="tiny muted">@{s.handle} · {s.created.slice(0, 10)}</div><div className="tiny">{s.desc}</div>
    {reports.filter((r) => r.id === s.id).map((r) => <div key={r.by} className="tiny neg">@{r.by}: {r.reason}</div>)}</td><td>{s.reports.length}</td><td><AdminActions id={s.id} status={s.status} /></td></tr>);
  return (
    <div className="wrap phead">
      <h1>Moderation</h1>
      <p className="small muted">{subs.length} email subscribers ({Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ") || "no market lists yet"}). {list.length} community strategies.</p>
      <h2>Needs review ({flagged.length})</h2>
      <div className="card scroll"><table><thead><tr><th>Strategy</th><th>Reports</th><th>Action</th></tr></thead><tbody>{flagged.map((s) => <Row key={s.id} s={s} />)}</tbody></table></div>
      <h2>Latest posts</h2>
      <div className="card scroll"><table><thead><tr><th>Strategy</th><th>Reports</th><th>Action</th></tr></thead><tbody>{list.slice(0, 50).map((s) => <Row key={s.id} s={s} />)}</tbody></table></div>
    </div>
  );
}
