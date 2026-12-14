import Trade from "@/components/Trade";
export const metadata = { title: "Paper trading: practise on live prices with $100,000 | EdgeCheck", description: "A free paper-trading account on live prices for US and UK stocks, gold, silver, Bitcoin and eight currency pairs. Market, limit and stop orders, shorting, and a full trade history." };
export default function Page() {
  return (
    <div className="wrap wide">
      <div className="phead" style={{ paddingBottom: 14 }}>
        <div className="kicker">Paper trading</div>
        <h1 style={{ marginBottom: 6 }}>Trade on live prices with fake money</h1>
        <p className="muted" style={{ margin: 0 }}>Start with $100,000. Test an idea here before you risk anything real.</p>
      </div>
      <Trade />
    </div>
  );
}
