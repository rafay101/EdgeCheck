import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

export const metadata = { title: "The evidence behind every strategy | EdgeCheck" };

export default function Research() {
  const md = fs.readFileSync(path.join(process.cwd(), "data", "report.md"), "utf8");
  const [first, ...rest] = md.split("\n");
  const html = marked.parse(rest.join("\n"), { async: false }) as string;
  return (
    <div className="wrap narrow">
      <div className="phead">
        <div className="kicker">Research report, December 2026</div>
        <h1>{first.replace(/^#\s*/, "")}</h1>
        <p className="lead">What the academic and practitioner research says about each family of strategies on this site, and how a UK investor should read our results. Every claim links to its source.</p>
      </div>
      <article className="md prose" dangerouslySetInnerHTML={{ __html: html.replaceAll("<a href=", '<a target="_blank" rel="noopener noreferrer" href=') }} />
    </div>
  );
}
