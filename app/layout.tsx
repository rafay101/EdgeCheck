import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap", axes: ["opsz"] });

export const metadata: Metadata = {
  title: "EdgeCheck: trading strategies that survived an honest backtest",
  description: "42 trading strategies tested on 18 years of data with costs and an unseen second half. The 13 worth knowing about, explained in full with the research behind them.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="brand"><span className="mark">↗</span>EdgeCheck</Link>
            <nav>
              <Link href="/#strategies">Strategies</Link>
              <Link href="/dropped/">What failed</Link>
              <Link href="/research/">Research</Link>
              <Link href="/method/">How we test</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            <p><b>Educational research, not financial advice.</b> Every figure describes how a rule behaved on past data from June 2008 to December 2026, after costs. Past results may not repeat, and nothing here is a recommendation to buy or sell anything.</p>
            <p>Returns are in US dollars from US-listed funds and include dividends. UK investors would normally use UCITS funds tracking the same indices; returns in pounds differ with the exchange rate.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
