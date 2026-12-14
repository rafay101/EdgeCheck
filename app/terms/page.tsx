import Link from "next/link";
import { CONTACT, OPERATOR, LEGAL_UPDATED } from "@/lib/site";

export const metadata = { title: "Terms of use | EdgeCheck", description: "The rules for using EdgeCheck: education only, no financial advice, paper money only." };

export default function Terms() {
  return (
    <div className="wrap narrow prose">
      <div className="phead"><div className="kicker">Last updated {LEGAL_UPDATED}</div><h1>Terms of use</h1></div>
      <p>These terms are an agreement between you and {OPERATOR} about using this site. By creating a profile you accept them. If you don&apos;t agree, please don&apos;t create a profile.</p>

      <h2>1. Education, not advice</h2>
      <p>Everything on EdgeCheck, including backtests, strategy pages, the scoreboard, market pages, emails and paper trading, is general information for learning. None of it is financial, investment, tax or legal advice, and none of it is a recommendation to buy or sell anything. We aren&apos;t authorised by the Financial Conduct Authority. Past results, real or simulated, don&apos;t predict future results. If you trade with real money you can lose some or all of it, and leveraged products can lose more than you put in. Think about speaking to an authorised adviser first.</p>

      <h2>2. Paper trading is pretend</h2>
      <p>Paper accounts use made-up money. Orders aren&apos;t sent to any exchange or broker. Fills are simulated at the last price we have, which can be delayed by 15 minutes or more, and they ignore real-world spreads, slippage, liquidity, financing charges and market hours in ways a real broker wouldn&apos;t. Paper profits can&apos;t be withdrawn and have no value.</p>

      <h2>3. Data accuracy</h2>
      <p>Prices come from free public sources and can be late, wrong or missing. Backtests make simplifying assumptions that we explain on the <Link href="/method/">How we test</Link> page. We provide the site &quot;as is&quot; and don&apos;t promise it will be accurate, complete or always available. We don&apos;t offer an uptime guarantee or service level agreement.</p>

      <h2>4. Your account</h2>
      <ul>
        <li>You must be 18 or over.</li>
        <li>Keep your password to yourself. You are responsible for what happens under your account.</li>
        <li>One person, one account. Don&apos;t impersonate anyone.</li>
      </ul>

      <h2>5. What you post</h2>
      <p>You keep ownership of strategies and text you publish. You give us a free, worldwide licence to store, display, backtest, paper-trade and show them to other users, and to let other users clone them, for as long as they stay on the site. You can make a strategy private or delete it at any time. Follow the <Link href="/community/rules/">community rules</Link>: no promotion, links, paid signals, guaranteed-return claims, abuse or anything illegal. We can hide or remove content and suspend accounts that break them.</p>

      <h2>6. Price and renewal</h2>
      <p>EdgeCheck is free. There is no subscription, no trial that turns into a payment and nothing renews automatically. If we ever add a paid plan, we will show the price, the renewal date and how to cancel before you pay, and you will be able to cancel online from your settings in a couple of clicks.</p>

      <h2>7. Our liability</h2>
      <p>We aren&apos;t liable for any trading or investment losses, lost profits, or decisions you make using the site, and we aren&apos;t liable for losses that weren&apos;t reasonably foreseeable. Because the service is free, our total liability to you for anything to do with the site is limited to £100. Nothing in these terms limits liability for death or personal injury caused by negligence, for fraud, or for anything else the law doesn&apos;t allow us to limit. If you use the site as a consumer, your statutory rights aren&apos;t affected.</p>

      <h2>8. Ending</h2>
      <p>You can delete your account at any time from <Link href="/settings/">Settings</Link>. We can close the site or an account, with notice where we reasonably can.</p>

      <h2>9. Changes and law</h2>
      <p>We may update these terms. If a change matters we will update the date above and tell people with an email on file before it applies. These terms are governed by the law of England and Wales, and the courts of England and Wales handle disputes, though if you live elsewhere in the UK you can also use your local courts.</p>

      {CONTACT && <p>Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>}
      <p className="small muted">See also the <Link href="/privacy/">privacy policy</Link>.</p>
    </div>
  );
}
