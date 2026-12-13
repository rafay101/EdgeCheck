"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
export default function NavUser() {
  const [h, setH] = useState<string | null | undefined>();
  useEffect(() => { fetch("/api/me/").then((r) => r.json()).then((j) => setH(j.user?.handle ?? null)).catch(() => setH(null)); }, []);
  if (h === undefined) return <span className="navuser" />;
  return h ? <Link className="navuser" href={`/u/${h}/`}>@{h}</Link> : <Link className="navuser join" href="/join/">Join free</Link>;
}
