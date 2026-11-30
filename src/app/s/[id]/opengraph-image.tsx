import { ImageResponse } from "next/og";
import Face from "@/components/Face";
import { getScenario } from "@/lib/scenarios";
import { getScorecard } from "@/lib/scoring";

export const alt = "Survive the Call verdict";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function expressionFor(score: number) {
  if (score >= 8.5) return "laughing" as const;
  if (score >= 7) return "happy" as const;
  if (score >= 4) return "suspicious" as const;
  return "angry" as const;
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getScorecard(id);

  if (!card) {
    return new ImageResponse(
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff4dc", alignItems: "center", justifyContent: "center", fontSize: 80, fontWeight: 800 }}>
        Survive the Call
      </div>,
      size,
    );
  }

  const s = getScenario(card.scenario)!;
  const character = s.characters.find((c) => c.id === card.character) ?? s.characters[0];
  const big = card.scenario === "raise" && card.raisePercent ? `+${card.raisePercent}%` : `${card.score.toFixed(1)}/10`;
  const headline = card.headline.length > 80 ? `${card.headline.slice(0, 77)}…` : card.headline;
  const who = `${card.name || "Someone"} ${card.context}`.slice(0, 64);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff4dc", padding: 36, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flex: 1, background: "#ffffff", border: "6px solid #000", borderRadius: 36, boxShadow: "14px 14px 0 #000", overflow: "hidden" }}>
          <div style={{ display: "flex", width: 400, alignItems: "flex-end", justifyContent: "center", background: `${card.outcome.color}33`, borderRight: "6px solid #000" }}>
            <Face kind={character.face} expression={expressionFor(card.score)} heat={card.score < 4 && character.face === "papa" ? 0.9 : 0} size={360} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "40px 44px" }}>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#52525b" }}>
              {s.emoji} {s.title}
            </div>
            <div style={{ display: "flex", fontSize: 28, color: "#3f3f46", marginTop: 6 }}>{who}</div>
            <div style={{ display: "flex", fontSize: 120, fontWeight: 900, color: card.outcome.color, marginTop: 14, lineHeight: 1 }}>{big}</div>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                marginTop: 18,
                padding: "8px 22px",
                fontSize: 46,
                fontWeight: 900,
                color: "#fff",
                background: card.outcome.color,
                border: "5px solid #000",
                borderRadius: 18,
                transform: "rotate(-2deg)",
              }}
            >
              {card.outcome.emoji} {card.outcome.label.toUpperCase()}
            </div>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700, marginTop: 26, color: "#18181b" }}>&ldquo;{headline}&rdquo;</div>
            <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", fontSize: 26, fontWeight: 800 }}>
              <div style={{ display: "flex" }}>📞 SURVIVE THE CALL</div>
              <div style={{ display: "flex", color: "#16a34a" }}>Your turn →</div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
