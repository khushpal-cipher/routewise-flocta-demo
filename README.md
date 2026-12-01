# RouteWise — Flocta-style AI router dashboard (demo)

A static demo dashboard that shows how an AI model router saves money: for every
LLM call it picks the cheapest model that is good enough, and it can show why
every other model lost. Built in the visual style of Flocta's router analytics
(light UI, "Economy / Standard / Frontier" tiers, "% cheaper modelled",
"blended price per 1M tokens").

**All data is simulated.** Prices are illustrative (not live vendor prices),
quality scores are made up, and the sessions are generated. This is a demo for
discussion, not a product, and it is not affiliated with Flocta.

## Run it

```bash
npm install
npm run generate   # writes data/calls.json, sessions.json, daily.json (seeded, deterministic)
npm run build      # static export to out/
npx serve out      # or: npm run dev for development
npm test           # router, pricing and totals tests
```

## Try a task: simulated vs REAL

The `/try` page and `app/api/try/route.ts` call real free-tier models.

- **Simulated:** the dashboard data, prices, quality scores, the "router would pick (demo table)" box, and the cost numbers.
- **REAL:** the answer on `/try`, and which provider gave it (Groq, then Gemini, then NVIDIA as fallback, depending on difficulty). Real runs show in Overview "Live activity" with a REAL tag.
- Difficulty uses simple keyword rules, not a trained classifier.
- Saved tries and REAL Live-activity items live in the browser (localStorage) only.
- Limits (in memory per server instance, best effort): 6 tries per 10 min and 30 per day per IP, 400 per day in total, 700 characters.
- The NVIDIA fallback was not seen live.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the keys. Names only are in the repo: `GROQ_API_KEY`, `GEMINI_API_KEY`, `NVIDIA_API_KEY`. Without keys the dashboard still works; `/try` just cannot return real answers. The API route needs a server (for example Vercel or `npm run dev`), not a static export.

## How the router works (7 steps)

1. **Cache** — if a near-identical request was seen recently, serve it from
   cache. Cost is ~zero, pipeline stops here.
2. **Compress** — long prompts get redundancy stripped; saved tokens are counted.
3. **Read the task** — task type, complexity (1-5), risk (low/med/high), JSON
   output needed.
4. **Set the quality bar** — low risk needs quality 70, medium 80, high 90.
5. **Filter candidates** — remove models under the bar (`too_weak`), too small a
   context window or non-EU-hosted (`policy`), or over the latency limit
   (`too_slow`).
6. **Pick** — the cheapest survivor; ties go to the faster model.
7. **Label the losers** — every verdict reason is built from the numbers in the
   data, never typed by hand. In the decision drawer you can click any losing
   model to see what the call would have cost on it.

## What's simulated

- `data/models.json` — 9 models (AWS, Scaleway, azure-eu). Prices are
  illustrative, labeled "not live". Quality scores (0-100 per task type) are
  made up; in a real system they come from evals on real tasks.
- `scripts/generate-data.ts` — seeded generator: ~300 sessions, ~1,900 calls
  over 1-30 Nov 2026, weekday-heavy, ~55/30/15 Economy/Standard/Frontier,
  15-20% cache hits, overall savings ~69% (kept in the honest 55-70% band).

## Single source of truth

`priceCall()` in `lib/pricing.ts` computes cost, baseline ("without router" =
best frontier model, no cache or compression), savings % and the
routing/caching/compression breakdown for every call. Every card, chart and
table only sums those numbers. `tests/totals.test.ts` asserts the daily totals
equal the sum of the calls.

## With real router logs, what changes

- Replace generated calls with real router logs (same `Call` shape).
- Replace simulated quality scores with eval results per task type.
- Replace illustrative prices with live vendor pricing.
- The UI, the router logic and the "why" presentation stay as they are.

## Stack

Next.js (App Router, static export), TypeScript, Tailwind, Recharts. No
backend, no database, no paid APIs. Deployable on any static host (Vercel free
tier, Netlify, GitHub Pages).
