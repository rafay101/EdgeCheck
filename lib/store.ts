/** Tiny JSON document store on private Vercel Blob. Falls back to local files in development when no token is set. */
import { put, get, list, del } from "@vercel/blob";
import fs from "node:fs";
import path from "node:path";

const LOCAL = !process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID;
const dir = path.join(process.cwd(), "data", "private", "store");

export async function readJSON<T>(key: string): Promise<T | null> {
  if (LOCAL) {
    const f = path.join(dir, key);
    return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as T) : null;
  }
  try {
    const r = await get(key, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  } catch {
    return null;
  }
}

export async function writeJSON(key: string, value: unknown) {
  if (LOCAL) {
    const f = path.join(dir, key);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(value));
    return;
  }
  await put(key, JSON.stringify(value), { access: "private", contentType: "application/json", allowOverwrite: true, addRandomSuffix: false });
}

export async function remove(key: string) {
  if (LOCAL) { const f = path.join(dir, key); if (fs.existsSync(f)) fs.unlinkSync(f); return; }
  await del(key).catch(() => {});
}

/** Keys under a prefix, e.g. "strategies/". */
export async function keys(prefix: string): Promise<string[]> {
  if (LOCAL) {
    const d = path.join(dir, prefix);
    return fs.existsSync(d) ? fs.readdirSync(d).map((f) => prefix + f) : [];
  }
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs.map((b) => b.pathname));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export async function readAll<T>(prefix: string): Promise<T[]> {
  const ks = await keys(prefix);
  const docs = await Promise.all(ks.map((k) => readJSON<T>(k)));
  return docs.filter(Boolean) as T[];
}
