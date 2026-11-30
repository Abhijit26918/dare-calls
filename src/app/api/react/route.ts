import { z } from "zod";
import { reactionSystem } from "@/lib/prompts";
import { json } from "@/lib/request";
import { reactionSchema } from "@/lib/scenarios";
import { extractJSON, type SessionRecord } from "@/lib/scoring";
import { speko } from "@/lib/speko";
import { keys, store } from "@/lib/store";

const MAX_REACTIONS_PER_SESSION = 25;

const bodySchema = z.object({
  sessionId: z.string().min(4).max(128),
  lines: z
    .array(z.object({ speaker: z.enum(["character", "user"]), text: z.string().max(1200) }))
    .min(1)
    .max(6),
});

/**
 * Live face/meter reaction after each user turn. A small, fast LLM call through
 * the Speko router: costs a fraction of a cent and only drives the visuals.
 */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const { sessionId, lines } = parsed.data;
  const s = store();

  const session = await s.getJSON<SessionRecord>(keys.session(sessionId));
  if (!session) return json({ error: "Unknown call" }, 404);
  if ((await s.incr(keys.reactions(sessionId), 3600)) > MAX_REACTIONS_PER_SESSION) {
    return json({ error: "Enough reactions" }, 429);
  }

  const transcript = lines.map((l) => `${l.speaker === "user" ? "USER" : "CHARACTER"}: ${l.text}`).join("\n");
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw = "";
    try {
      const res = await speko().complete({
        systemPrompt: reactionSystem(session.scenario),
        messages: [{ role: "user", content: `Context: the user ${session.context}.\n\nLAST EXCHANGE\n<<<\n${transcript}\n>>>` }],
        intent: { language: "en", optimizeFor: "latency" },
        temperature: 0.8,
        maxTokens: 300,
        reasoningEffort: "none",
      });
      raw = res.text;
      return json(reactionSchema.parse(extractJSON(raw)));
    } catch (err) {
      console.warn("reaction attempt failed", err instanceof Error ? err.message : err, JSON.stringify(raw.slice(0, 200)));
    }
  }
  return json({ expression: "neutral", vibe: 0, aside: "" });
}
