import RuleTester from "@/components/RuleTester";
import Signup from "@/components/Signup";

export const metadata = {
  title: "Backtest your own trading rule, free | EdgeCheck",
  description: "Type in a trading rule (moving averages, RSI, dips, momentum) and test it on 18 years of data with costs, an unseen second half, every crash since 2008 and a luck warning.",
};

export default function TestPage() {
  return (
    <div className="wrap">
      <div className="phead narrow">
        <div className="kicker">Free tool</div>
        <h1>Test your own trading rule</h1>
        <p className="lead">Build a rule from moving averages, RSI, dips and momentum, and see how it would have done since 2008 against simply holding. You get the same honest checks as every strategy on this site: costs, both halves of the test, every crash, and a warning when you&apos;ve tried enough rules for luck to fool you.</p>
      </div>
      <RuleTester />
      <section style={{ marginTop: 48 }}><Signup /></section>
    </div>
  );
}
