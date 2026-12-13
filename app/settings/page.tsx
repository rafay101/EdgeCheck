import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import Settings from "@/components/Settings";
export const metadata = { title: "Settings | EdgeCheck", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page() {
  const u = await currentUser(); if (!u) redirect("/login/?next=/settings/");
  return (<div className="wrap narrow phead"><h1>Your profile</h1><Settings name={u.name} bio={u.bio} email={u.email ?? ""} handle={u.handle} /></div>);
}
