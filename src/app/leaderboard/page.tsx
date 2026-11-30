import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Face from "@/components/Face";
import { SCENARIOS } from "@/lib/scenarios";
import { getStats, topCards } from "@/lib/stats";

export const metadata: Metadata = { title: "Leaderboard · Dare Calls" };

export default function LeaderboardPage() {
  return (
    <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-5 sm:py-8">
      <Link href="/" className="w-fit font-bold text-zinc-600 hover:text-black">
        ← Dare Calls
      </Link>
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">🏆 Hall of Fame (and Shame)</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <Boards />
      </Suspense>
    </main>
  );
}

async function Boards() {
  await connection();
  const [stats, tops] = await Promise.all([getStats(), Promise.all(SCENARIOS.map((s) => topCards(s.id, 8)))]);

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {SCENARIOS.map((s, i) => {
        const st = stats.byScenario[s.id];
        const c = s.characters[0];
        return (
          <section key={s.id} className="toon-card p-5">
            <div className="flex items-center gap-3">
              <Face kind={c.face} expression="suspicious" size={70} />
              <div>
                <div className="font-display text-lg leading-tight font-extrabold">
                  {s.emoji} {s.title}
                </div>
                <div className="text-sm text-zinc-600">
                  {st.total} calls
                  {st.loseRate !== null ? ` · ${st.loseRate}% got "${s.outcomes[s.outcomes.length - 1].label}"` : ""}
                </div>
              </div>
            </div>
            {tops[i].length === 0 ? (
              <p className="mt-4 text-zinc-500">
                Nobody yet.{" "}
                <Link className="font-bold underline" href={`/play/${s.id}`}>
                  Be the first.
                </Link>
              </p>
            ) : (
              <ol className="mt-4 divide-y-2 divide-zinc-200">
                {tops[i].map((card, rank) => (
                  <li key={card.id}>
                    <Link href={`/s/${card.id}`} className="flex items-center gap-3 py-2 hover:bg-amber-50">
                      <span className="w-6 text-right font-extrabold text-zinc-400">{rank + 1}</span>
                      <span className="flex-1 truncate">
                        <span className="font-bold">{card.name || "Anonymous"}</span>
                        <span className="text-sm text-zinc-500"> {card.outcome.emoji} {card.outcome.label}</span>
                      </span>
                      <span className="font-extrabold" style={{ color: card.outcome.color }}>
                        {card.scenario === "raise" && card.raisePercent ? `+${card.raisePercent}%` : card.score.toFixed(1)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
