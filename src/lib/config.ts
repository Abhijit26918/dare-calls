import "server-only";

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  spekoApiKey: process.env.SPEKO_API_KEY ?? "",
  spekoAgentId: process.env.SPEKO_AGENT_ID ?? "",
  spekoApiBase: process.env.SPEKO_API_BASE ?? "https://api.speko.dev",
  maxSessionsPerIpPerDay: int("MAX_SESSIONS_PER_IP_PER_DAY", 3),
  maxSessionsPerDay: int("MAX_SESSIONS_PER_DAY", 40),
  interviewMaxSeconds: int("INTERVIEW_MAX_SECONDS", 240),
  /** Stop starting interviews when the Speko balance drops below this (USD). */
  minBalanceUsd: int("MIN_BALANCE_USD", 10),
};

export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}
