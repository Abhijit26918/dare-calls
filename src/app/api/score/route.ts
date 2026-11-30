import { z } from "zod";
import { json } from "@/lib/request";
import { NotEnoughSpeech, saveScorecard, scoreSession, type SessionRecord } from "@/lib/scoring";
import { speko } from "@/lib/speko";
import { keys, store } from "@/lib/store";

export const maxDuration = 60;

const bodySchema = z.object({ sessionId: z.string().min(4).max(128) });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const { sessionId } = parsed.data;
  const s = store();

  // Only sessions this app created can be scored.
  const session = await s.getJSON<SessionRecord>(keys.session(sessionId));
  if (!session) return json({ error: "Unknown interview" }, 404);

  const existing = await s.getJSON<string>(keys.sessionCard(sessionId));
  if (existing) return json({ id: existing });

  // One scorer per session; a second caller polls.
  if (!(await s.setNX(keys.scoringLock(sessionId), "1", 90))) {
    return json({ status: "scoring" }, 202);
  }

  try {
    // Make sure the call is over and billing stops before reading the transcript.
    await speko().sessions.end(sessionId).catch(() => undefined);
    const card = await scoreSession(session);
    const saved = await saveScorecard(sessionId, card);
    return json({ id: saved.id });
  } catch (err) {
    await s.del(keys.scoringLock(sessionId));
    if (err instanceof NotEnoughSpeech) {
      return json({ error: "too_short", message: "We didn't hear enough to score you. Give it another go!" }, 422);
    }
    console.error("scoring failed", err);
    return json({ error: "Scoring failed. Please retry." }, 500);
  }
}
