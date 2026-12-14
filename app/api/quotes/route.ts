import { quotes } from "@/lib/broker";
export async function GET(req: Request) {
  const s = (new URL(req.url).searchParams.get("s") ?? "").split(",").filter(Boolean).slice(0, 40);
  return Response.json(await quotes(s), { headers: { "cache-control": "public, s-maxage=15, stale-while-revalidate=30" } });
}
