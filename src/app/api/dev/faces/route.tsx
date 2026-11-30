import { ImageResponse } from "next/og";
import Face from "@/components/Face";
import type { Expression, FaceKind } from "@/lib/scenarios";

/** Development only: renders every face × expression into one PNG for review. */
export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const sp = new URL(req.url).searchParams;
  const kinds: FaceKind[] = ["papa", "mummy", "boss", "rex", "dev", "maya"];
  const exprs: Expression[] = ["neutral", "happy", "laughing", "angry", "shocked", "sad", "suspicious"];
  const mouth = Number(sp.get("mouth") ?? 0);
  const heat = Number(sp.get("heat") ?? 0);
  const cell = 150;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", background: "#fef3c7", padding: 10 }}>
        {kinds.map((k) => (
          <div key={k} style={{ display: "flex" }}>
            {exprs.map((e) => (
              <div key={e} style={{ display: "flex", width: cell, height: cell + 16 }}>
                <Face kind={k} expression={e} size={cell} mouth={mouth} heat={k === "papa" ? heat : 0} />
              </div>
            ))}
          </div>
        ))}
      </div>
    ),
    { width: cell * exprs.length + 20, height: (cell + 16) * kinds.length + 20 },
  );
}
