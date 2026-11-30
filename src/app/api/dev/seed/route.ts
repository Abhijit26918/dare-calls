import { json } from "@/lib/request";
import { getScenario, outcomeFor, type Scorecard } from "@/lib/scenarios";
import { saveScorecard } from "@/lib/scoring";

/** Development only: creates a sample scorecard so the UI can be previewed without a call. */
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") return json({ error: "Not found" }, 404);
  const score = Number(new URL(req.url).searchParams.get("score") ?? 3.2);
  const scenario = getScenario("love-marriage")!;
  const card: Scorecard = {
    id: "",
    createdAt: new Date().toISOString(),
    scenario: scenario.id,
    character: "papa",
    language: "hinglish",
    name: "Abhijit",
    context: "wants to marry Priya (DJ)",
    score,
    outcome: outcomeFor(scenario, score),
    headline: "Came in with love, left with Papa's BP tablets and zero blessings.",
    characterQuote: "DJ? Matlab shaadi mein bhi tum log khud hi gaana bajaoge? Paise bachaoge kya?",
    bestMoment: { quote: "Papa, she earns more than me, EMI ki tension aap mat lo.", why: "Hit Papa's #1 fear (money) with facts. Mummy nodded." },
    worstMoment: { quote: "Sharma ji ka beta bhi toh bhaag ke shaadi kiya tha.", why: "Never use Sharma ji against Papa. Never." },
    strengths: ["Stayed calm when the chappal was mentioned", "Brought numbers to an emotional fight"],
    improvements: ["Win Mummy over first, she controls the votes", "Have a 5-year plan ready", "Don't say 'chill Papa'"],
    durationSeconds: 214,
    turns: 16,
    pipeline: { providers: ["baseten/deepseek-ai/DeepSeek-V4.1-Flash"], medianResponseMs: 820 },
  };
  const saved = await saveScorecard(`dev-${Date.now()}`, card);
  return json({ id: saved.id, url: `/s/${saved.id}` });
}
