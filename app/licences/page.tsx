export const metadata = { title: "Open-source licences | EdgeCheck" };

const PKGS: [string, string, string][] = [
  ["Next.js", "MIT", "https://github.com/vercel/next.js/blob/canary/license.md"],
  ["React and React DOM", "MIT", "https://github.com/facebook/react/blob/main/LICENSE"],
  ["@vercel/analytics", "MIT", "https://github.com/vercel/analytics/blob/main/LICENSE"],
  ["@vercel/blob", "Apache-2.0", "https://github.com/vercel/storage/blob/main/LICENSE"],
  ["marked", "MIT", "https://github.com/markedjs/marked/blob/master/LICENSE.md"],
  ["sharp and libvips (image processing in Next.js)", "Apache-2.0 / LGPL-3.0, linked dynamically", "https://github.com/lovell/sharp/blob/main/LICENSE"],
  ["caniuse-lite (browser data used at build time)", "CC-BY-4.0", "https://github.com/browserslist/caniuse-lite/blob/main/LICENSE"],
  ["Inter typeface by Rasmus Andersson", "SIL Open Font License 1.1", "https://github.com/rsms/inter/blob/master/LICENSE.txt"],
  ["Fraunces typeface by Undercase Type", "SIL Open Font License 1.1", "https://github.com/undercasetype/Fraunces/blob/master/OFL.txt"],
];

export default function Licences() {
  return (
    <div className="wrap narrow prose">
      <div className="phead"><h1>Open-source licences</h1></div>
      <p>EdgeCheck is built with these open-source projects. All charts and icons are drawn by our own code, and the site uses no stock photos or third-party logos.</p>
      <table>
        <thead><tr><th>Project</th><th>Licence</th></tr></thead>
        <tbody>{PKGS.map(([n, l, u]) => <tr key={n}><td>{n}</td><td><a href={u}>{l}</a></td></tr>)}</tbody>
      </table>
      <p className="small muted">Smaller dependencies are under MIT, ISC, BSD-3-Clause and 0BSD licences. Price data comes from Yahoo Finance and is used for personal research only. News headlines link to the publisher and aren&apos;t copied.</p>
    </div>
  );
}
