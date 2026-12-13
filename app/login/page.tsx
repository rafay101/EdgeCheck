import AuthForm from "@/components/AuthForm";
export const metadata = { title: "Log in | EdgeCheck", robots: { index: false } };
export default function Page() { return (<div className="wrap narrow phead"><h1>Log in</h1><AuthForm mode="login" /></div>); }
