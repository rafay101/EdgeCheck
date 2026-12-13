import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "EdgeCheck: which trading strategies actually work?",
  description: "38 trading strategies backtested honestly over 18 years, with costs, an out-of-sample split and a deflated Sharpe ratio.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="brand">Edge<span>Check</span></Link>
            <nav>
              <Link href="/">Strategies</Link>
              <Link href="/research/">Research</Link>
              <Link href="/method/">How we test</Link>
            </nav>
          </div>
        </header>
        <main><div className="wrap">{children}</div></main>
        <footer>
          <div className="wrap">
            Educational research only, not financial advice. Results describe how rules behaved on past data, which may not repeat.
            Prices from public sources; figures are derived statistics, not market data.
          </div>
        </footer>
      </body>
    </html>
  );
}
