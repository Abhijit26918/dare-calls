// Creates (or updates) the "Survive the Screen" agent in your Speko workspace.
// Usage: npm run setup:agent
// The per-interview prompt is sent with each session; this agent holds the
// defaults (language routing, turn-taking, call cap) and shows up in the console.
import { Speko } from "@spekoai/sdk";

const apiKey = process.env.SPEKO_API_KEY;
if (!apiKey) {
  console.error("Set SPEKO_API_KEY in .env.local first.");
  process.exit(1);
}
const speko = new Speko({ apiKey });

const params = {
  name: "Survive the Screen - Interviewer",
  systemPrompt:
    "You are a professional job interviewer running a short spoken phone screen. Ask one question at a time and keep turns under three sentences.",
  intent: { language: "en", optimizeFor: "latency" },
  turnHandling: {
    profile: "conversational",
    interruption: { mode: "adaptive" },
  },
  llmOptions: { temperature: 0.7 },
  maxDurationSeconds: Number(process.env.INTERVIEW_MAX_SECONDS || 240),
};

const existingId = process.env.SPEKO_AGENT_ID;
const agent = existingId
  ? // eslint-disable-next-line @typescript-eslint/no-unused-vars
    await speko.agents.update(existingId, (({ maxDurationSeconds, turnHandling, ...rest }) => rest)(params))
  : await speko.agents.create(params);

console.log(existingId ? "Updated agent:" : "Created agent:", agent.id);
if (!existingId) console.log(`\nAdd this line to .env.local:\nSPEKO_AGENT_ID=${agent.id}`);
