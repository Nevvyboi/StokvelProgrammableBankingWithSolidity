import { NextResponse } from "next/server";
import { serverConfig, upstreamRpcUrl } from "@/lib/serverConfig";

export const dynamic = "force-dynamic";

/**
 * A read-only JSON-RPC proxy for the browser, so the audience's phones only ever talk to this site.
 * Set PUBLIC_RPC_URL=/api/rpc to use it (deploy/README.md does).
 *
 * It forwards only what the pages need to read, and only about the two Stokvel contracts: no
 * transactions, no Anvil admin methods, and no free node for anyone holding the URL.
 */
const READ_ANYTHING = new Set(["eth_blockNumber", "eth_chainId", "net_version", "eth_getBlockByNumber", "eth_getBlockByHash"]);
const MAX_BATCH = 100;
const MAX_BODY = 64 * 1024;

type Call = { jsonrpc?: string; id?: unknown; method?: unknown; params?: unknown };

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) return NextResponse.json({ error: "too large" }, { status: 413 });
  let body: Call | Call[];
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }, { status: 400 });
  }
  const calls = Array.isArray(body) ? body : [body];
  if (calls.length === 0 || calls.length > MAX_BATCH) return NextResponse.json({ error: "batch size" }, { status: 400 });

  const cfg = serverConfig();
  const ours = new Set([cfg.stokvel, cfg.stokvelV1].filter(Boolean).map((a) => a!.toLowerCase()));
  const refused = calls.find((c) => !allowed(c, ours));
  if (refused) {
    const error = { code: -32601, message: `not served here: ${String(refused.method)}` };
    const out = calls.map((c) => ({ jsonrpc: "2.0", id: c.id ?? null, error }));
    return NextResponse.json(Array.isArray(body) ? out : out[0], { status: 403 });
  }

  // Every phone in the room asks the same questions every two seconds. Answer identical batches
  // from one upstream call per second, so a full room costs the chain about what one phone does.
  const key = JSON.stringify(calls.map((c) => [c.method, c.params]));
  try {
    const answers = await shared(key, calls);
    const out = answers.map((a, i) => ({ ...a, id: calls[i].id ?? null }));
    return NextResponse.json(Array.isArray(body) ? out : out[0]);
  } catch {
    return NextResponse.json({ error: "chain unreachable" }, { status: 502 });
  }
}

type Answer = { jsonrpc: string; id: unknown; result?: unknown; error?: unknown };
const TTL_MS = 1000;
const cache = new Map<string, { at: number; answers: Promise<Answer[]> }>();

function shared(key: string, calls: Call[]): Promise<Answer[]> {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL_MS) return hit.answers;
  const answers = upstream(calls);
  cache.set(key, { at: now, answers });
  // a failed call is never served to anyone else
  answers.catch(() => cache.get(key)?.answers === answers && cache.delete(key));
  if (cache.size > 500) for (const [k, v] of cache) if (now - v.at >= TTL_MS) cache.delete(k);
  return answers;
}

async function upstream(calls: Call[]): Promise<Answer[]> {
  const numbered = calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: c.method, params: c.params ?? [] }));
  const r = await fetch(upstreamRpcUrl(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(numbered), cache: "no-store" });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  const got = (await r.json()) as Answer[];
  if (!Array.isArray(got)) throw new Error("upstream answered a batch with one object");
  const byId = new Map(got.map((a) => [a.id, a]));
  return numbered.map((c) => byId.get(c.id) ?? { jsonrpc: "2.0", id: c.id, error: { code: -32603, message: "no answer" } });
}

function allowed(c: Call, ours: Set<string>): boolean {
  if (typeof c.method !== "string") return false;
  if (READ_ANYTHING.has(c.method)) return true;
  const p = Array.isArray(c.params) ? (c.params[0] as Record<string, unknown> | undefined) : undefined;
  if (!p || typeof p !== "object") return false;
  // a read of one of our contracts, never a state override or a call to anything else
  if (c.method === "eth_call") return typeof p.to === "string" && ours.has(p.to.toLowerCase()) && (c.params as unknown[]).length <= 2;
  if (c.method === "eth_getLogs") {
    const a = p.address;
    const list = Array.isArray(a) ? a : [a];
    return list.length > 0 && list.every((x) => typeof x === "string" && ours.has(x.toLowerCase()));
  }
  return false;
}
