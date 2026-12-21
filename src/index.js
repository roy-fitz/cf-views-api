// cf-views-api — a live view counter for static sites, powered by
// Cloudflare Web Analytics. No database, no third-party counter.
//
// Required bindings (prompted on one-click deploy, see .dev.vars.example):
//   CF_ACCOUNT_ID  your Cloudflare account ID
//   CF_TOKEN       API token with Account Analytics Read
//   SITE_TAG       Web Analytics site tag to count (one site only)
//   START_DATE     first day to count from, YYYY-MM-DD
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS, ...extra },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    if (request.method !== "GET") {
      return json({ error: "method not allowed" }, 405, { Allow: "GET, OPTIONS" });
    }
    const { CF_ACCOUNT_ID, CF_TOKEN, SITE_TAG, START_DATE } = env;
    if (!CF_ACCOUNT_ID || !CF_TOKEN || !SITE_TAG || !/^\d{4}-\d{2}-\d{2}$/.test(START_DATE || "")) {
      return json({ error: "missing or invalid configuration" }, 500);
    }
    const today = new Date().toISOString().slice(0, 10);
    const query = `query($accountTag:String!,$siteTag:String!,$from:Date!,$to:Date!){
      viewer { accounts(filter:{accountTag:$accountTag}) {
        rumPageloadEventsAdaptiveGroups(limit:100, filter:{siteTag:$siteTag, date_geq:$from, date_leq:$to}) { count }
      } }
    }`;
    let d;
    try {
      const r = await fetch("https://api.cloudflare.com/client/v4/graphql", {
        method: "POST",
        headers: { Authorization: "Bearer " + CF_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { accountTag: CF_ACCOUNT_ID, siteTag: SITE_TAG, from: START_DATE, to: today } }),
      });
      d = await r.json();
      if (!r.ok || d.errors?.length) throw new Error("graphql error");
    } catch {
      return json({ error: "analytics query failed" }, 502);
    }
    const groups = d?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups;
    if (!Array.isArray(groups)) return json({ error: "analytics query failed" }, 502);
    const views = groups.reduce((s, g) => s + (g.count || 0), 0);
    return json({ views }, 200, { "Cache-Control": "public, max-age=60" });
  },
};
