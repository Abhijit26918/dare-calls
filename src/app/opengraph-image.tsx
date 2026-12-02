import { ImageResponse } from "next/og";
import Face from "@/components/Face";

export const alt = "Dare Calls: the calls everyone dreads, now with AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CAST = [
  { kind: "papa", expression: "angry", heat: 0.7, label: "Convince Papa 💍" },
  { kind: "mummy", expression: "shocked", heat: 0, label: "" },
  { kind: "boss", expression: "suspicious", heat: 0, label: "Ask for a raise 💰" },
  { kind: "rex", expression: "angry", heat: 0, label: "Survive the interview 🎯" },
] as const;

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fff4dc", alignItems: "center", padding: "44px 40px 0", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 120, fontWeight: 900, color: "#1c1917", letterSpacing: -3 }}>
          Dare
          <div style={{ display: "flex", marginLeft: 26, padding: "0 26px", background: "#fde047", border: "8px solid #000", borderRadius: 30, boxShadow: "10px 10px 0 #000", transform: "rotate(-2deg)" }}>
            Calls
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 40, fontWeight: 700, color: "#3f3f46" }}>
          The calls everyone dreads, now with AI. 📞
        </div>
        <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end", gap: 10 }}>
          {CAST.map((c) => (
            <div key={c.kind} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {c.label ? (
                <div style={{ display: "flex", marginBottom: 8, padding: "6px 16px", background: "#fff", border: "4px solid #000", borderRadius: 16, fontSize: 24, fontWeight: 800 }}>{c.label}</div>
              ) : null}
              <Face kind={c.kind} expression={c.expression} heat={c.heat} size={c.kind === "mummy" ? 230 : 270} />
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
