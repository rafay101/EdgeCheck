import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { Inter, Fraunces } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SITE } from "@/lib/data";
import NavUser from "@/components/NavUser";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap", axes: ["opsz"] });

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f5f1" }, { media: "(prefers-color-scheme: dark)", color: "#0c0e12" }] };

export const metadata: Metadata = {
  applicationName: "EdgeCheck",
  appleWebApp: { capable: true, title: "EdgeCheck", statusBarStyle: "default" },
  openGraph: { siteName: "EdgeCheck", type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  metadataBase: new URL(SITE),
  title: "EdgeCheck: backtest a trading idea, then paper-trade it on live prices",
  description: "Backtest trading rules on 18 years of prices with costs, paper-trade them with $100,000 of pretend money on live prices, and see which of 56 popular strategies held up.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <header className="top">
          <div className="wrap">
            <Link href="/" className="brand"><span className="mark">↗</span>EdgeCheck</Link>
            <nav>
              <Link href="/strategies/">Strategies</Link>
              <Link href="/backtest/">Backtest</Link>
              <Link href="/trade/">Paper trade</Link>
              <Link href="/community/">Community</Link>
              <Link href="/markets/">Markets</Link>
              <Link href="/monthly/">Scoreboard</Link>
            </nav>
            <NavUser />
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            <p><b>Educational research, not financial advice.</b> Every figure describes how a rule behaved on past data from June 2008 to December 2026, after costs. Past results may not repeat, and nothing here is a recommendation to buy or sell anything.</p>
            <p className="flinks"><Link href="/method/">How we test</Link> · <Link href="/research/">Research</Link> · <Link href="/dropped/">Strategies that failed</Link> · <Link href="/community/rules/">Community rules</Link> · <Link href="/terms/">Terms</Link> · <Link href="/privacy/">Privacy</Link> · <Link href="/licences/">Licences</Link></p>
            <p>Returns are in US dollars from US-listed funds and include dividends. UK investors would normally use UCITS funds tracking the same indices; returns in pounds differ with the exchange rate.</p>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
