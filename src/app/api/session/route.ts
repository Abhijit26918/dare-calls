import { config } from "@/lib/config";
import { characterPrompt, contextLine, firstMessage } from "@/lib/prompts";
import { clientIpHash, json, today } from "@/lib/request";
import { getScenario, startRequestSchema, validateStart } from "@/lib/scenarios";
import type { SessionRecord } from "@/lib/scoring";
import { createBrowserSession, creditBalanceUsd } from "@/lib/speko";
import { keys, store } from "@/lib/store";

export async function POST(req: Request) {
  const parsed = startRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const input = parsed.data;
  const invalid = validateStart(input);
  if (invalid) return json({ error: invalid }, 400);

  const scenario = getScenario(input.scenario)!;
  const character = scenario.characters.find((c) => c.id === input.character)!;
  const language = scenario.languages.find((l) => l.id === input.language)!;
  const s = store();
  const day = today();

  // Hard floor on spend: never let the app drain the Speko balance.
  const balance = await creditBalanceUsd().catch(() => 0);
  if (balance < config.minBalanceUsd) {
    console.warn(`Speko balance $${balance.toFixed(2)} is below the floor; refusing new calls.`);
    return json({ error: `${character.name} is busy right now. Try again later!` }, 503);
  }
  if ((await s.incr(keys.ipDaily(clientIpHash(req), day), 86_400)) > config.maxSessionsPerIpPerDay) {
    return json({ error: "You've used today's calls. Come back tomorrow!" }, 429);
  }
  if ((await s.incr(keys.globalDaily(day), 86_400)) > config.maxSessionsPerDay) {
    return json({ error: "Everyone's on a call right now. Try again tomorrow!" }, 503);
  }

  try {
    const session = await createBrowserSession({
      systemPrompt: characterPrompt(input, config.interviewMaxSeconds),
      firstMessage: firstMessage(input),
      language: language.code,
      voice: process.env[character.voiceEnv],
      maxDurationSeconds: config.interviewMaxSeconds,
      endpointingMs: character.endpointingMs,
      metadata: { scenario: scenario.id, character: character.id },
    });

    const record: SessionRecord = {
      ...input,
      sessionId: session.sessionId,
      createdAt: new Date().toISOString(),
      context: contextLine(input),
    };
    await s.setJSON(keys.session(session.sessionId), record, 86_400);

    return json({
      sessionId: session.sessionId,
      transport: session.transport,
      transportToken: session.transportToken,
      transportUrl: session.transportUrl,
      maxSeconds: config.interviewMaxSeconds,
    });
  } catch (err) {
    console.error("session create failed", err);
    return json({ error: `Couldn't reach ${character.name}. Please try again.` }, 502);
  }
}
