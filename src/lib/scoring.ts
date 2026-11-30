import "server-only";
import { z } from "zod";
import type { SessionTranscriptEntry } from "@spekoai/sdk";
import { speko } from "./speko";
import { scorerSystem, scorerUserMessage } from "./prompts";
import { getScenario, outcomeFor, type Scorecard, type StartRequest } from "./scenarios";
import { keys, store } from "./store";

export interface SessionRecord extends StartRequest {
  sessionId: string;
  createdAt: string;
  context: string;
  reactions?: number;
}

const llmCardSchema = z.object({
  score: z.coerce.number().min(0).max(10),
  headline: z.string().min(1).max(200),
  characterQuote: z.string().max(300).optional().default(""),
  bestMoment: z.object({ quote: z.string(), why: z.string() }),
  worstMoment: z.object({ quote: z.string(), why: z.string() }),
  strengths: z.array(z.string()).min(1).max(4),
  improvements: z.array(z.string()).min(1).max(5),
  raisePercent: z.coerce.number().min(0).max(100).optional(),
});

export class NotEnoughSpeech extends Error {}

/**
 * Pulls a JSON object out of LLM text. Tolerates code fences, chatter around the
 * object, and a missing closing brace (some fast models drop it).
 */
export function extractJSON(text: string): unknown {
  const start = text.indexOf("{");
  if (start === -1) throw new Error("No JSON object in model output");
  let body = text.slice(start).replace(/```[a-z]*\s*$/i, "").trim();
  const end = body.lastIndexOf("}");
  try {
    if (end !== -1) return JSON.parse(body.slice(0, end + 1));
  } catch {
    // fall through to repair
  }
  // Repair: drop trailing fence/garbage, close any open braces.
  body = body.replace(/```[\s\S]*$/, "").trim().replace(/,\s*$/, "");
  let depth = 0;
  let inString = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '"' && body[i - 1] !== "\\") inString = !inString;
    else if (!inString && ch === "{") depth++;
    else if (!inString && ch === "}") depth--;
  }
  return JSON.parse(body + "}".repeat(Math.max(0, depth)));
}

function median(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The transcript can lag a few seconds behind the end of the call. */
async function fetchTranscript(sessionId: string): Promise<SessionTranscriptEntry[]> {
  let entries: SessionTranscriptEntry[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const t = await speko().sessions.transcript(sessionId);
    entries = t.entries.filter((e) => e.source !== "system" && e.text.trim());
    if (entries.filter((e) => e.source === "user").length >= 2) return entries;
    await sleep(1500);
  }
  return entries;
}

export async function scoreSession(session: SessionRecord): Promise<Scorecard> {
  const scenario = getScenario(session.scenario)!;
  const character = scenario.characters.find((c) => c.id === session.character) ?? scenario.characters[0];

  const entries = await fetchTranscript(session.sessionId);
  const userTurns = entries.filter((e) => e.source === "user");
  const userWords = userTurns.reduce((n, e) => n + e.text.split(/\s+/).length, 0);
  if (userTurns.length < 2 || userWords < 15) throw new NotEnoughSpeech();

  const transcript = entries.map((e) => ({
    speaker: e.source === "agent" ? character.name : "User",
    text: e.text.trim(),
  }));

  const messages: { role: "user" | "assistant"; content: string }[] = [
    { role: "user", content: scorerUserMessage({ context: session.context, characterName: character.name, transcript }) },
  ];

  let parsed: z.infer<typeof llmCardSchema> | null = null;
  let lastError = "";
  for (let attempt = 0; attempt < 2 && !parsed; attempt++) {
    const res = await speko().complete({
      systemPrompt: scorerSystem(scenario.id),
      messages,
      intent: { language: "en", optimizeFor: "accuracy" },
      temperature: 0.6,
      maxTokens: 1400,
    });
    try {
      parsed = llmCardSchema.parse(extractJSON(res.text));
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      messages.push(
        { role: "assistant", content: res.text },
        { role: "user", content: `That was not valid. Error: ${lastError}. Reply with only the JSON object.` },
      );
    }
  }
  if (!parsed) throw new Error(`Scoring failed: ${lastError}`);

  const score = Math.round(parsed.score * 10) / 10;
  const first = Date.parse(entries[0]?.startedAt ?? "");
  const lastEntry = entries[entries.length - 1];
  const last = Date.parse(lastEntry?.endedAt ?? lastEntry?.startedAt ?? "");
  const durationSeconds = Number.isFinite(first) && Number.isFinite(last) ? Math.round((last - first) / 1000) : 0;

  const providers = [
    ...new Set(entries.filter((e) => e.provider).map((e) => (e.model ? `${e.provider}/${e.model}` : String(e.provider)))),
  ].slice(0, 4);
  const latencies = entries
    .map((e) => e.conversationalLatencyMs)
    .filter((n): n is number => typeof n === "number" && n > 0);

  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  return {
    id: "",
    createdAt: new Date().toISOString(),
    scenario: scenario.id,
    character: character.id,
    language: session.language,
    name: session.name,
    context: session.context,
    score,
    outcome: outcomeFor(scenario, score),
    headline: cut(parsed.headline, 120),
    characterQuote: cut(parsed.characterQuote, 180),
    bestMoment: { quote: cut(parsed.bestMoment.quote, 220), why: cut(parsed.bestMoment.why, 200) },
    worstMoment: { quote: cut(parsed.worstMoment.quote, 220), why: cut(parsed.worstMoment.why, 200) },
    strengths: parsed.strengths.slice(0, 2),
    improvements: parsed.improvements.slice(0, 3),
    raisePercent: scenario.id === "raise" ? Math.round(parsed.raisePercent ?? 0) : undefined,
    durationSeconds,
    turns: entries.length,
    pipeline: { providers, medianResponseMs: median(latencies) },
  };
}

const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export function newCardId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

export async function saveScorecard(sessionId: string, card: Scorecard): Promise<Scorecard> {
  const s = store();
  const saved = { ...card, id: newCardId() };
  const rank = saved.score * 1e10 + Date.now() / 1000; // tie-break by recency
  await s.setJSON(keys.card(saved.id), saved);
  await s.setJSON(keys.sessionCard(sessionId), saved.id);
  await s.zadd(keys.leaderboard(saved.scenario), rank, saved.id);
  await s.lpushCapped(keys.recent, saved.id, 50);
  await s.hincr(keys.stats, "total");
  await s.hincr(keys.stats, `total:${saved.scenario}`);
  await s.hincr(keys.stats, `win:${saved.scenario}`, saved.score >= 7 ? 1 : 0);
  await s.hincr(keys.stats, `lose:${saved.scenario}`, saved.score < 4 ? 1 : 0);
  await s.hincr(keys.stats, `scoreX10:${saved.scenario}`, Math.round(saved.score * 10));
  return saved;
}

export async function getScorecard(id: string): Promise<Scorecard | null> {
  if (!/^[a-z0-9]{6,16}$/.test(id)) return null;
  const card = await store().getJSON<Scorecard>(keys.card(id));
  return card && card.scenario && card.outcome ? card : null;
}
