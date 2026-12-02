# RouteWise — Flocta router dashboard (demo)

A small demo dashboard built around the real Flocta staging API. It shows what
a model router saves: every LLM call picks the cheapest model that is good
enough, and inside each session you can run the same task live against a model
you pick and compare it with the router's recorded answer.

## What is real and what is simulated

- SIMULATED: the dashboard numbers. 300 sessions and their calls are generated
  (seeded, deterministic). The 7-step routing reasons, verdicts, cache hits and
  quality scores are illustrative. Savings are measured against one strong
  default model (Claude Sonnet), which is the realistic alternative to a router.
- REAL (recorded): each session's task has one recorded answer from the real
  Flocta router (`flocta/auto` on the staging API), stored in
  `data/router-answers.json`. That is the left panel in "Try a different model".
- REAL (live): the right panel calls the Flocta staging API when you press
  "Run live", through a small server route that keeps the API key on the
  server. Model prices come from the Flocta API (`/models` + `/endpoints`).
- The "Try a task" tab calls free providers (Groq, Gemini, NVIDIA), not Flocta.

## Run it

```bash
npm install
npm run generate   # writes data/sessions.json, calls.json, daily.json (seeded)
npm run build
npm start          # or: npm run dev
npm test           # router, pricing and totals tests
```

For the live compare panels, copy `.env.example` to `.env.local` and set
`FLOCTA_API_KEY` (Flocta staging key) plus the free-provider keys for /try.
Without keys the dashboard still works; live panels show a clear error.
`FLOCTA_ENABLED=false` pauses live calls without a redeploy.

## Live-call safety (app/api/flocta)

- The browser sends only a task id and a model id. Prompts live server-side
  (`data/tasks.ts`, 24 hand-written tasks), so the key cannot be used as a
  free chatbot.
- Model allowlist: `data/model-allowlist.json` (8 curated models + flocta/auto).
- Limits (per serverless instance, best effort): 6/min per IP, 40/min and
  400/day globally. Answers capped at 500 tokens.

## How the simulated router works (7 steps)

Cache → compress → read the task → set the quality bar → filter candidates →
pick the cheapest survivor → label the losers from the numbers in the data.
The decision drawer on each session lets you click any losing model to see
what the call would have cost on it.

## Layout

- `/` overview: spend, savings vs one strong default, model mix, daily chart.
- `/sessions` table with task, status, progress, models, calls, tokens, cost.
- `/sessions/[id]` model stack, decision drawer, and the live compare panels.
- `/try` side-by-side answers from free providers.

Not affiliated with Flocta. Demo for discussion only.
