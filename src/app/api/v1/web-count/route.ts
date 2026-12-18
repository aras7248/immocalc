import { hosts, validCounter, type Counter } from "../../../web-measure";

const endpoint = "https://marketing-monkey-cockpit.sunny-ocean-8799.chatgpt.site/collect";
const empty = (status: number) => new Response(null, {status, headers: {"Cache-Control":"no-store"}});
let windowStart = 0, requests = 0;
async function relay(request: Request, probe: boolean) {
  const host = new URL(request.url).hostname;
  if (!hosts.includes(host)) return empty(404);
  const token = process.env.MARKETING_MONKEY_SITE_TOKEN;
  if (!token) return empty(503);
  // Best-effort ceiling per running instance. No IP or user keys.
  if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); requests = 0; }
  if (++requests > 300) return empty(429);
  const events: Counter[] = [];
  if (!probe) {
    if (request.headers.get("origin") !== "https://" + host ||
        request.headers.get("content-type") !== "application/json" ||
        request.headers.get("x-measure") !== "consented-v1") return empty(403);
    if (Number(request.headers.get("content-length")) > 1200) return empty(413);
    try {
      const raw = await request.text();
      if (raw.length > 1200) return empty(413);
      const data: unknown = JSON.parse(raw);
      if (!Array.isArray(data) || !data.length || data.length > 16 || !data.every(validCounter)) return empty(400);
      for (const [kind,label] of data) events.push([kind,label]);
      if (events.some(([kind])=>kind === "source")) {
        const cc = request.headers.get("x-vercel-ip-country") || "";
        events.push(["country", /^[A-Z]{2}$/.test(cc) ? cc : "XX"]);
      }
    } catch { return empty(400); }
  }
  try {
    const response = await fetch(endpoint, {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(4500),
      headers:{"Content-Type":"application/json","OAI-Sites-Authorization":"Bearer " + token},
      body:JSON.stringify(probe ? {host,probe:true} : {host,events})
    });
    if (!response.ok) return empty(502);
    const result = await response.json();
    return empty((probe ? result.ready === host : result.ok === true) ? 204 : 502);
  } catch { return empty(503); }
}
export function POST(request: Request) { return relay(request,false); }
// Readiness probe exercises the private link and the counter table without creating events.
export async function GET(request: Request) {
  const result = await relay(request,true);
  return Response.json({ready: result.ok},{status:result.ok ? 200 : result.status,headers:{"Cache-Control":"no-store"}});
}
