export const metadata = { title: "Community rules and the honesty score | EdgeCheck" };
export default function Page() {
  return (
    <div className="wrap narrow phead prose">
      <div className="kicker">Community</div>
      <h1>Community rules</h1>
      <p className="lead">EdgeCheck is for testing ideas honestly. These rules keep it useful and safe.</p>
      <h2>What you can post</h2>
      <ul>
        <li>Rules built in our tester, with a name and a short explanation of why you think they work.</li>
        <li>No links, social handles, phone numbers or invitations to message you. No paid groups, signals services or referral codes.</li>
        <li>No promises of returns. Words like &quot;guaranteed&quot; are blocked.</li>
        <li>No abuse, hate, or anything sexual or illegal.</li>
        <li>Up to five strategies a day per profile.</li>
      </ul>
      <h2>Moderation</h2>
      <p>Posts are checked automatically before they go live. Any logged-in member can report a post. A post reported by three different members is hidden until a moderator reviews it. Moderators can remove posts and ban profiles that break the rules.</p>
      <h2 id="honesty">How the honesty score works</h2>
      <p>Every published rule gets a score out of 100 from its backtest. It measures how much you can trust the backtest, not how much money the rule will make.</p>
      <ul>
        <li><b>30 points</b>: worked in both halves of the history (Sharpe above 0.4 before and after mid-2017), so it isn&apos;t one lucky stretch.</li>
        <li><b>25 points</b>: a better return for the risk than simply holding the same market.</li>
        <li><b>15 points</b>: a worst fall at least a third smaller than holding.</li>
        <li><b>15 points</b>: at least 20 trades, enough to judge.</li>
        <li><b>15 points</b>: a simple rule with standard settings. Oddly specific numbers (a 37-day average) are a classic sign of tuning a rule to the past.</li>
      </ul>
      <p>75 or more is <b>Robust</b>, 45 to 74 is <b>Mixed</b>, under 45 is <b>Fragile</b>.</p>
      <h2>Paper trading</h2>
      <p>From the close after a strategy is published, we apply its rule every trading day to real closing prices, with its trading cost. The leaderboard uses only these results, once a strategy has been live for 20 trading days. Paper results are simulations, not real trades, and nothing on EdgeCheck is financial advice.</p>
    </div>
  );
}
