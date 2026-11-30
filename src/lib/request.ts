import "server-only";
import { createHash } from "node:crypto";

export function clientIpHash(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const ip = fwd.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return createHash("sha256").update(`sts:${ip}`).digest("hex").slice(0, 16);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
