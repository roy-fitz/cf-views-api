// cf-views-api — a live view counter for static sites, powered by
// Cloudflare Web Analytics. No database, no third-party counter.
//
// Required bindings (see wrangler.jsonc):
//   CF_ACCOUNT_ID  your Cloudflare account ID (variable)
//   CF_TOKEN       API token with Account Analytics Read (secret)
//   START_DATE     first day to count from, YYYY-MM-DD (variable)
export default {
  async fetch(request, env) {
    const today = new Date().toISOString().slice(0, 10);
    const q = `{ viewer { accounts(filter:{accountTag:"${env.CF_ACCOUNT_ID}"}) { rumPageloadEventsAdaptiveGroups(limit:100, filter:{date_geq:"${env.START_DATE}", date_leq:"${today}"}) { count } } } }`;
    const r = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.CF_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({ query: q })
    });
    const d = await r.json();
    const groups = d?.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];
    const views = groups.reduce((s, g) => s + (g.count || 0), 0);
    return new Response(JSON.stringify({ views }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};
