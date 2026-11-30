import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Face from "@/components/Face";
import ShareButtons from "@/components/ShareButtons";
import { siteUrl } from "@/lib/config";
import { getScenario, type Expression, type Scorecard } from "@/lib/scenarios";
import { getScorecard } from "@/lib/scoring";

function cardTitle(card: Scorecard): string {
  const who = card.name || "Someone";
  if (card.scenario === "raise" && card.raisePercent !== undefined) {
    return `${who} asked for a raise and got: ${card.raisePercent > 0 ? `+${card.raisePercent}%` : card.outcome.label} ${card.outcome.emoji}`;
  }
  return `${who}: ${card.outcome.label} ${card.outcome.emoji} (${card.score}/10)`;
}

function verdictExpression(score: number): Expression {
  if (score >= 8.5) return "laughing";
  if (score >= 7) return "happy";
  if (score >= 4) return "suspicious";
  return "angry";
}

export async function generateMetadata({ params }: PageProps<"/s/[id]">): Promise<Metadata> {
  const { id } = await params;
  const card = await getScorecard(id);
  if (!card) return { title: "Scorecard not found" };
  const s = getScenario(card.scenario)!;
  const title = `${cardTitle(card)} · Dare Calls`;
  return {
    title,
    description: `"${card.headline}" ${s.emoji} ${s.title}. Can you do better?`,
    openGraph: { title, type: "article" },
    twitter: { card: "summary_large_image", title },
  };
}

export default function ScorecardPage(props: PageProps<"/s/[id]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-2xl px-5 py-10">Loading the verdict…</main>}>
      <ScorecardView {...props} />
    </Suspense>
  );
}

async function ScorecardView({ params, searchParams }: PageProps<"/s/[id]">) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const card = await getScorecard(id);
  if (!card) notFound();

  const s = getScenario(card.scenario)!;
  const character = s.characters.find((c) => c.id === card.character) ?? s.characters[0];
  const url = `${siteUrl()}/s/${card.id}`;
  const shareText = `I just ${s.shareVerb} on a real AI voice call 😭 Verdict: ${card.outcome.label} ${card.outcome.emoji}. Think you'd do better?`;
  const big = card.scenario === "raise" && card.raisePercent ? `+${card.raisePercent}%` : card.score.toFixed(1);

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-5 sm:py-8">
      <Link href="/" className="w-fit font-bold text-zinc-600 hover:text-black">
        ← Dare Calls
      </Link>

      <article className="toon-card overflow-hidden">
        <div className="flex flex-col items-center gap-4 p-6 sm:flex-row sm:p-8" style={{ background: `${card.outcome.color}22` }}>
          <div className="shrink-0">
            <Face kind={character.face} expression={verdictExpression(card.score)} heat={card.score < 4 && character.face === "papa" ? 0.9 : 0} size={170} />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="text-sm font-bold tracking-wide text-zinc-600 uppercase">
              {s.emoji} {card.name || "Someone"} {card.context}
            </div>
            <div className="mt-2 flex flex-wrap items-end justify-center gap-3 sm:justify-start">
              <span className="font-display text-6xl leading-none font-extrabold sm:text-7xl" style={{ color: card.outcome.color }}>
                {big}
              </span>
              {card.scenario !== "raise" && <span className="pb-2 text-xl font-bold text-zinc-500">/ 10</span>}
            </div>
            <div
              className="mt-3 inline-block -rotate-2 rounded-xl border-[3px] border-black px-4 py-1 text-2xl font-extrabold text-white shadow-[4px_4px_0_#000]"
              style={{ background: card.outcome.color }}
            >
              {card.outcome.emoji} {card.outcome.label.toUpperCase()}
            </div>
            <p className="mt-4 text-xl font-bold">&ldquo;{card.headline}&rdquo;</p>
          </div>
        </div>

        {card.characterQuote && (
          <div className="border-t-[3px] border-black bg-yellow-100 px-6 py-4 sm:px-8">
            <div className="text-xs font-extrabold tracking-wide uppercase">Best line from {character.name}</div>
            <p className="mt-1 text-lg italic">&ldquo;{card.characterQuote}&rdquo;</p>
          </div>
        )}

        <div className="grid gap-4 border-t-[3px] border-black p-6 sm:grid-cols-2 sm:p-8">
          <div className="rounded-2xl border-[3px] border-black bg-green-100 p-4">
            <div className="text-xs font-extrabold tracking-wide text-green-800 uppercase">Your best moment</div>
            <p className="mt-2 italic">&ldquo;{card.bestMoment.quote}&rdquo;</p>
            <p className="mt-2 text-sm text-zinc-700">{card.bestMoment.why}</p>
          </div>
          <div className="rounded-2xl border-[3px] border-black bg-red-100 p-4">
            <div className="text-xs font-extrabold tracking-wide text-red-800 uppercase">Your worst moment</div>
            <p className="mt-2 italic">&ldquo;{card.worstMoment.quote}&rdquo;</p>
            <p className="mt-2 text-sm text-zinc-700">{card.worstMoment.why}</p>
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wide text-zinc-500 uppercase">What worked</div>
            <ul className="mt-2 space-y-1">
              {card.strengths.map((x) => (
                <li key={x}>✅ {x}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wide text-zinc-500 uppercase">Try next time</div>
            <ul className="mt-2 space-y-1">
              {card.improvements.map((x) => (
                <li key={x}>👉 {x}</li>
              ))}
            </ul>
          </div>
        </div>

        {card.pipeline.providers.length > 0 && (
          <div className="border-t-[3px] border-black bg-zinc-900 px-6 py-2 font-mono text-[11px] text-zinc-400 sm:px-8">
            live voice routed by speko · {card.pipeline.providers.join(" · ")}
            {card.pipeline.medianResponseMs ? ` · median response ${card.pipeline.medianResponseMs}ms` : ""}
          </div>
        )}
      </article>

      {isNew ? (
        <div className="toon-card flex flex-col gap-3 bg-yellow-100 p-5">
          <div className="text-lg font-extrabold">Share it. Tag the friend who&apos;d get disowned faster. 😈</div>
          <ShareButtons url={url} text={shareText} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Link href={`/play/${s.id}`} className="toon-btn bg-green-400">
          {isNew ? "🔁 Try again" : `📞 Your turn: call ${character.name}`}
        </Link>
        <Link href="/" className="toon-btn bg-white">
          Other calls
        </Link>
        <Link href="/leaderboard" className="toon-btn bg-white">
          🏆 Leaderboard
        </Link>
      </div>
    </main>
  );
}
