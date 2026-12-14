import RuleTester from "@/components/RuleTester";
import Signup from "@/components/Signup";

export const metadata = {
  title: "Backtest a trading strategy free: stocks, gold, silver, crypto, forex | EdgeCheck",
  description: "Type in a trading rule (moving averages, RSI, dips, momentum) and test it on 18 years of data with costs, an unseen second half, every crash since 2008 and a luck warning.",
};

export default function TestPage() {
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">Backtester</div>
        <h1>Backtest a trading rule</h1>
        <p className="lead">Build a rule from moving averages, RSI, dips and momentum on US and UK stocks, Bitcoin, gold, silver or forex, and compare it with holding since 2008. Results include trading costs, a split into two halves, every crash and each trade. After a few tries you&apos;ll also see a warning that luck may be doing the work.</p>
      </div>
      <RuleTester />
      <section style={{ marginTop: 48 }}><Signup /></section>
    </div>
  );
}
