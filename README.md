# anvl-analytics

Self-hosted analytics for [ANVL](https://anvl.site) coin sites. Track pageviews, wallet connects, buy clicks, and referrers — no third-party, no cookies, no GDPR headaches.

## Features

- **Tracker script** ~1.5KB gzipped — inject into any ANVL coin site
- **SQLite backend** — all data stays on your server
- **Dashboard** — built-in web UI, no extra setup
- **Events tracked**: `pageview`, `buy_click`, `wallet_connect`, `dex_click`, `social_click`
- Rate limited (60 events/min per IP)

## Quick Start

```bash
git clone https://github.com/yourname/anvl-analytics
cd anvl-analytics
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3002` to view the dashboard.

## Add Tracker to Your Coin Site

```html
<!-- In <head> of your ANVL coin site -->
<script
  src="https://your-analytics-server.com/api/tracker.js"
  data-anvl-site="your-coin-slug"
  async>
</script>
```

### Auto-tracked Events

Add `data-anvl-*` attributes to your HTML elements:

```html
<!-- Auto-tracked as buy_click -->
<a href="https://jup.ag/..." data-anvl-buy="jupiter">Buy Now</a>

<!-- Auto-tracked as dex_click -->
<a href="https://dexscreener.com/..." data-anvl-dex>DexScreener</a>

<!-- Auto-tracked as social_click -->
<a href="https://t.me/..." data-anvl-social="telegram">Telegram</a>
```

### Manual Events

```js
// After wallet connect
AnvlTrack.wallet(publicKey.toBase58());

// Custom event
AnvlTrack.event("presale_signup", { plan: "whitelist" });
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/event` | Ingest tracker event |
| GET | `/api/stats/:siteId` | Stats for one site |
| GET | `/api/sites` | List all tracked sites |
| GET | `/api/tracker.js` | Serve tracker snippet |

## Deploy

Works on Railway, Render, Fly.io, or any Node.js host.  
Set `ALLOWED_ORIGIN` to your coin site's URL to restrict CORS.

## License

MIT
