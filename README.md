<div align="center">

# Dare Calls 📞

**The calls everyone dreads, now with AI.**

Talk out loud to a cartoon character on a real-time voice call. Get roasted. Get a verdict you can share.

### [▶ Try it live: dare-calls.vercel.app](https://dare-calls.vercel.app)

<img src="docs/og.png" alt="Dare Calls: Papa, Mummy, Brad and Rex" width="760" />

</div>

---

## The calls

| | Call | Who picks up | How it can end |
|---|---|---|---|
| 💍 | **Convince Papa for your love marriage** | Papa (Hinglish), with Mummy reacting silently | 🙏 Blessing granted · ☕ Bring them for chai · 🚪 Go to your room · 🩴 **Disowned** |
| 🚀 | **Tell Papa you're quitting your job for a startup** | Papa, who just heard Sharma ji's son got promoted | 💸 Papa invests · ⏳ 6 months, then back to job · 📞 Sharma ji will hear about this · 🩴 Disowned |
| 💰 | **Ask your boss for a raise** | Brad, Senior Director of Synergy | 🚀 Raise + promotion · 💰 Raise approved · 🍕 Pizza party instead · 📦 Let's circle back next year |
| 🎯 | **Survive the job interview** | Rex (brutal), Dev (bar raiser) or Maya (friendly) | 🏆 Strong Hire · ✅ Hire · 😬 No Hire · 💀 Strong No Hire |

Each call lasts up to 4 minutes. While you talk:
- **The character reacts live:** their mouth moves with their voice, and their face changes with what you say.
- **A meter moves:** Papa's BP goes up (his face goes red and steams), and Brad's "raise chances" rise and fall.
- **Joke notes pop up**, like *"📞 Papa is now calling Sharma ji"*.

When you hang up, you get a scorecard: a score and verdict, the character's funniest line, your best and worst moment, and a share card made for LinkedIn, X and WhatsApp.

<div align="center">
<img src="docs/mobile.png" alt="Home, a live call with Papa, and a Disowned scorecard on mobile" width="900" />
</div>

## How it works

```mermaid
flowchart LR
  U([You, talking]) -->|mic| C[Browser<br/>@spekoai/client]
  C <-->|real-time audio| S[(Speko voice session<br/>STT → LLM → TTS)]
  C -->|after each turn| R[/api/react/]
  R -->|fast LLM via Speko router| F[Face · meter · joke pop-up]
  C -->|hang up| SC[/api/score/]
  SC -->|transcript| S
  SC -->|LLM via Speko router| CARD[Scorecard + share image]
  CARD --> DB[(Upstash Redis)]
```

**Voice: [Speko](https://speko.com)**
- Every call is a Speko cascade session. Speko picks the best speech-to-text, LLM and text-to-speech models for the call's language and fails over automatically. That's why Hinglish (Hindi and English mixed mid-sentence) works.
- `POST /api/session` builds the character's prompt from what you entered (your partner's job, your startup idea, the job post) and creates the session on the server. The browser only receives short-lived connection credentials, never the API key.
- Each character has its own voice, pinned to its provider. Papa uses a native Hindi ElevenLabs voice, Brad uses Cartesia, Rex uses OpenAI, and so on.
- How quickly each character jumps in is tuned per persona. Rex interrupts fast; Maya waits for you to finish.

**Characters that feel alive**
- **Faces:** they're pure SVG with no image files, so the same component draws the animated face in the browser and the static face in each share image.
- **Lip-sync:** the mouth follows the real voice. An `AnalyserNode` reads the loudness of the agent's audio stream without changing what you hear.
- **Reactions:** after each of your turns, `/api/react` asks a fast model (through Speko's LLM router) for the character's expression, whether your chances went up or down, and an optional joke pop-up.

**Scorecards**
- `/api/score` ends the call, fetches the transcript from Speko, and has an LLM write a structured scorecard. The output is validated with zod.
- Every scorecard has its own page (`/s/[id]`) with a share image generated on the fly by `next/og`.
- The leaderboard and stats live in Upstash Redis.

## Tech stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Speko (`@spekoai/sdk`, `@spekoai/client`) · Upstash Redis · Vercel

## Project structure

```
src/
  app/
    page.tsx                  home: pick a call
    play/[scenario]/          setup form + live call
    s/[id]/                   scorecard page + opengraph-image (share card)
    leaderboard/              hall of fame (and shame)
    api/session|react|score|end
  components/
    Face.tsx                  the cartoon characters (pure SVG)
    AnimatedFace.tsx          blinking, nodding, lip-sync
    CallExperience.tsx        ringing → live call → verdict
  lib/
    scenarios.ts              every call: characters, fields, meters, verdicts
    prompts.ts                character personalities and the scoring judge
    agent-audio.ts            reads the agent's voice level for lip-sync
    speko.ts                  Speko client + session creation
```

Want to add a new call? Most of it is a new entry in `scenarios.ts` and a new prompt in `prompts.ts`.

## Run it locally

You need Node.js 20+ and a Speko account (sign up at [platform.speko.ai](https://platform.speko.ai)).

```bash
git clone https://github.com/Abhijit26918/dare-calls.git
cd dare-calls
npm install
cp .env.example .env.local      # add your SPEKO_API_KEY
npm run setup:agent             # prints SPEKO_AGENT_ID, add it to .env.local
npm run dev                     # http://localhost:3000
```

Without Redis credentials, the app keeps scorecards in memory, which is fine for local use. `npm run voices` lists available voices; set them per character in `.env.local` as `vendor|voiceId`.

## Deploy

1. Import the repo into [Vercel](https://vercel.com/new).
2. Add the variables from `.env.example`.
3. Add **Upstash for Redis** (free plan) from the Vercel Marketplace.
4. Deploy.

## Suggest the next call

Got a call you dread? Rent negotiation with your landlord, explaining a gap year to relatives, calling customer support… [Open an issue](https://github.com/Abhijit26918/dare-calls/issues) with your idea.

---

<div align="center">

Built by [Abhijit](https://github.com/Abhijit26918) on [Speko](https://speko.com) for their "build the most viral thing you can" challenge.

</div>
