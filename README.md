# cf-views-api

A live view counter for static sites, in one tiny Cloudflare Worker.
No database, no third-party counter widget, no tracking script of your own —
Cloudflare Web Analytics already counts your pageviews; this Worker just
reads one number back out and returns it as JSON:

```json
{"views": 2618}
```

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/roy-fitz/cf-views-api)

One click: Cloudflare forks this repo to your account and prompts for the
account ID, start date, and API token during setup.

## How it works

1. Cloudflare Web Analytics counts pageviews on your site (free, privacy-friendly).
2. This Worker queries Cloudflare's GraphQL analytics API
   (`rumPageloadEventsAdaptiveGroups`) for total pageviews since your start date.
3. Your page fetches the JSON and prints the number. The API token stays
   server-side as a Worker secret; the response is cached for 60 seconds.

## Deploy

Requires a Cloudflare account with Web Analytics enabled on your site, and an
API token with **Account Analytics Read** permission.

```bash
git clone https://github.com/roy-fitz/cf-views-api.git
cd cf-views-api
npx wrangler secret put CF_ACCOUNT_ID
npx wrangler secret put SITE_TAG       # Web Analytics site tag, one site only
npx wrangler secret put START_DATE     # YYYY-MM-DD
npx wrangler secret put CF_TOKEN   # paste your API token
npx wrangler deploy
```

Then bind a route (e.g. `blog.example.com/api/views`) to the Worker in the
Cloudflare dashboard, or use its `workers.dev` URL directly.

## Use it on the page

```html
<span id="views">–</span>
<script>
  fetch("/api/views")
    .then(r => r.json())
    .then(d => document.getElementById("views").textContent = d.views)
    .catch(() => {});
</script>
```

If the Worker is ever down, the placeholder simply stays — the page never breaks.

## Configuration

| Binding | Type | Meaning |
|---|---|---|
| `CF_ACCOUNT_ID` | variable | Your Cloudflare account ID |
| `SITE_TAG` | variable | Web Analytics site tag of the one site to count |
| `START_DATE` | variable | First day to count from, `YYYY-MM-DD` |
| `CF_TOKEN` | secret | API token with Account Analytics Read |

## License

MIT
