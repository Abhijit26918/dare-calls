import { json } from "@/lib/request";
import { speko } from "@/lib/speko";
import { keys, store } from "@/lib/store";

/** Kill switch for abandoned tabs (sent with navigator.sendBeacon on pagehide). */
export async function POST(req: Request) {
  const text = await req.text().catch(() => "");
  let sessionId = "";
  try {
    sessionId = String(JSON.parse(text).sessionId ?? "");
  } catch {
    return json({ ok: false }, 400);
  }
  if (!sessionId || !(await store().getJSON(keys.session(sessionId)))) {
    return json({ ok: false }, 404);
  }
  await speko().sessions.end(sessionId).catch(() => undefined);
  return json({ ok: true });
}
