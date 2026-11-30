import "server-only";
import { Speko } from "@spekoai/sdk";
import { config } from "./config";

let client: Speko | null = null;

export function speko(): Speko {
  if (!config.spekoApiKey) throw new Error("SPEKO_API_KEY is not set");
  client ??= new Speko({ apiKey: config.spekoApiKey, baseUrl: config.spekoApiBase });
  return client;
}

let balanceCache: { usd: number; at: number } | null = null;

/** Speko credit balance in USD, cached for 30 seconds. */
export async function creditBalanceUsd(): Promise<number> {
  if (balanceCache && Date.now() - balanceCache.at < 30_000) return balanceCache.usd;
  const { balanceUsd } = await speko().credits.getBalance();
  balanceCache = { usd: balanceUsd, at: Date.now() };
  return balanceUsd;
}

export interface BrowserSession {
  sessionId: string;
  transport?: "livekit" | "daily";
  transportToken: string;
  transportUrl: string;
  expiresAt?: string;
}

export class SpekoHttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/**
 * POST /v1/sessions (cascade). The SDK does not wrap browser cascade sessions,
 * so this calls the REST endpoint directly. Only transport credentials go to
 * the browser; the API key stays on the server.
 */
export async function createBrowserSession(body: {
  systemPrompt: string;
  firstMessage: string;
  language: string;
  /** Env value "vendor|voiceId", e.g. "azure|hi-IN-Arjun:MAI-Voice-2.1". */
  voice?: string;
  maxDurationSeconds: number;
  endpointingMs: number;
  metadata: Record<string, string>;
}): Promise<BrowserSession> {
  // A voice id only means something to its own vendor, so pin TTS to that vendor.
  // Speko still adds one cross-vendor fallback model so an outage isn't silence.
  const [vendor, voiceId] = body.voice?.includes("|") ? body.voice.split("|", 2) : [undefined, body.voice];
  const res = await fetch(`${config.spekoApiBase}/v1/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.spekoApiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({
      mode: "cascade",
      agentId: config.spekoAgentId || undefined,
      intent: { language: body.language, optimizeFor: "latency" },
      systemPrompt: body.systemPrompt,
      firstMessage: body.firstMessage,
      voice: voiceId || undefined,
      constraints: vendor ? { allowedProviders: { tts: [vendor] } } : undefined,
      maxDurationSeconds: body.maxDurationSeconds,
      turnHandling: {
        profile: "conversational",
        endpointing: { minDelay: body.endpointingMs },
        interruption: { mode: "adaptive" },
      },
      ttlSeconds: 120,
      metadata: body.metadata,
      webhookTags: { app: "survive-the-screen" },
    }),
    cache: "no-store",
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new SpekoHttpError(
      res.status,
      String(json.code ?? "UNKNOWN"),
      String(json.error ?? `Speko session failed (${res.status})`),
    );
  }
  const transportToken = (json.transportToken ?? json.conversationToken) as string | undefined;
  const transportUrl = (json.transportUrl ?? json.livekitUrl) as string | undefined;
  if (!json.sessionId || !transportToken || !transportUrl) {
    throw new SpekoHttpError(502, "BAD_SESSION_RESPONSE", "Speko returned an incomplete session");
  }
  return {
    sessionId: String(json.sessionId),
    transport: json.transport as BrowserSession["transport"],
    transportToken,
    transportUrl,
    expiresAt: json.expiresAt as string | undefined,
  };
}
