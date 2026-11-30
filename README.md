# Survive the Call 📞

The calls everyone dreads, now with AI. Talk out loud to a cartoon character on a real-time voice call, get roasted, and get a verdict you can share.

| Call | Character | Verdicts |
|---|---|---|
| 💍 Convince Papa for your love marriage | Papa (Hinglish), with Mummy reacting | 🙏 Blessing granted … 🩴 Disowned |
| 🚀 Tell Papa you're quitting your job for a startup | Papa | 💸 Papa invests … 🩴 Disowned |
| 💰 Ask your boss for a raise | Brad, Senior Director of Synergy | 🚀 Raise + promotion … 📦 Circle back next year |
| 🎯 Survive the job interview | Rex / Dev / Maya | 🏆 Strong Hire … 💀 Strong No Hire |

Built on [Speko](https://speko.com): every call is a Speko cascade voice session (speech-to-text → LLM → text-to-speech, routed per language), and the live reactions and scorecards run on Speko's LLM router.

## How it works

- **`POST /api/session`**: validates the setup, applies spend guards, builds the character prompt, and creates a Speko browser session. Only short-lived transport credentials reach the browser.
- **Live call**: `@spekoai/client` joins the session. The character's mouth is driven by the real voice level (an `AnalyserNode` on the agent's audio stream). After each of your turns, **`POST /api/react`** asks a fast LLM for the character's expression, a meter change, and an optional joke pop-up.
- **`POST /api/score`**: ends the session, reads the transcript from Speko, and writes a JSON scorecard (score, outcome, funniest character line, best and worst moments).
- **`/s/[id]`**: the scorecard, with a generated share image (`opengraph-image.tsx`). The cartoon faces are pure SVG, so the same component renders in the browser and in share images.

## Setup

```bash
npm install
cp .env.example .env.local      # add SPEKO_API_KEY
npm run setup:agent             # prints SPEKO_AGENT_ID, add it to .env.local
npm run voices                  # optional: browse voices ("vendor|voiceId")
npm run dev
```

Without Redis credentials the app uses an in-memory store (fine locally). In development, `POST /api/dev/seed` creates a sample scorecard and `GET /api/dev/faces` renders every face and expression.

## Deploy (Vercel)

1. Import the repo in Vercel.
2. Add Upstash Redis from the Vercel Marketplace (free plan).
3. Set `SPEKO_API_KEY`, `SPEKO_AGENT_ID`, `NEXT_PUBLIC_SITE_URL`, and the `VOICE_*` variables.

## Spend guards

- Each call is capped by `INTERVIEW_MAX_SECONDS` (default 240), enforced by Speko and by the browser.
- New calls stop when the Speko balance drops below `MIN_BALANCE_USD`.
- `MAX_SESSIONS_PER_IP_PER_DAY` and `MAX_SESSIONS_PER_DAY` cap usage.
- Closing the tab ends the session (`/api/end` via `sendBeacon`).
