import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Create a profile | EdgeCheck", robots: { index: false } };
export default function Page() {
  return (<div className="wrap narrow phead"><div className="kicker">Free profile</div><h1>Publish your strategies and see if they really work</h1>
    <p className="lead">Build a rule, publish it, and we paper-trade it every day from then on. The community leaderboard ranks strategies only on what they do after they were posted, so nobody can cherry-pick.</p>
    <AuthForm mode="join" /></div>);
}
