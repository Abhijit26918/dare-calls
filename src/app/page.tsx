import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Face from "@/components/Face";
import { SCENARIOS, type ScenarioId } from "@/lib/scenarios";
import { getStats } from "@/lib/stats";

const CARD_BG: Record<ScenarioId, string> = {
  "love-marriage": "#ffe4e6",
  startup: "#ede9fe",
  raise: "#fef3c7",
  interview: "#dcfce7",
};

const HERO = [
  { kind: "papa", expression: "angry", heat: 0.6, delay: "0s" },
  { kind: "mummy", expression: "shocked", heat: 0, delay: "0.4s" },
  { kind: "boss", expression: "suspicious", heat: 0, delay: "0.8s" },
  { kind: "rex", expression: "angry", heat: 0, delay: "1.2s" },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col items-center px-4 py-8 sm:px-5 sm:py-14">
      <header className="mb-8 flex w-full flex-col items-center text-center sm:mb-10">
        <div className="mb-2 flex w-full max-w-md items-end justify-center gap-1">
          {HERO.map((h) => (
            <div key={h.kind} className="wobble w-1/4 max-w-[110px]" style={{ animationDelay: h.delay }}>
              <Face kind={h.kind} expression={h.expression} heat={h.heat} fluid />
            </div>
          ))}
        </div>
        <h1 className="font-display text-6xl leading-none font-extrabold tracking-tight sm:text-8xl">
          Dare{" "}
          <span className="inline-block -rotate-2 rounded-2xl border-[4px] border-black bg-yellow-300 px-3 shadow-[5px_5px_0_#000]">
            Calls
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-zinc-700 sm:mt-6 sm:text-xl">
          The calls everyone dreads, now with AI. Talk out loud, get roasted, get a verdict you can share.
        </p>
        <Suspense fallback={null}>
          <LiveCount />
        </Suspense>
      </header>

      <section className="grid w-full gap-5 sm:grid-cols-2 sm:gap-6">
        {SCENARIOS.map((s) => {
          const c = s.characters[0];
          return (
            <Link
              key={s.id}
              href={`/play/${s.id}`}
              className="group toon-card flex min-w-0 items-center gap-3 overflow-hidden p-4 transition active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_#000] sm:gap-4 sm:p-5 sm:hover:-translate-x-1 sm:hover:-translate-y-1 sm:hover:shadow-[10px_10px_0_#000]"
              style={{ background: CARD_BG[s.id] }}
            >
              <div className="w-24 shrink-0 transition group-hover:rotate-[-4deg] sm:w-32">
                <Face kind={c.face} expression={s.id === "raise" ? "suspicious" : s.id === "interview" ? "neutral" : "shocked"} fluid />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="text-2xl sm:text-3xl">{s.emoji}</div>
                <div className="font-display text-lg leading-tight font-extrabold sm:text-xl">{s.title}</div>
                <div className="text-sm text-zinc-600">{s.hook}</div>
                <div className="mt-2 w-fit rounded-xl border-[3px] border-black bg-green-400 px-3 py-1 text-sm font-extrabold shadow-[3px_3px_0_#000]">
                  📞 Call {c.name}
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      <footer className="mt-12 flex flex-col items-center gap-1 text-center text-sm text-zinc-600 sm:mt-14">
        <Link href="/leaderboard" className="font-bold underline">
          🏆 Leaderboard
        </Link>
        <div>
          Real-time voice routed by{" "}
          <a href="https://speko.com" target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Speko
          </a>{" "}
          · built by{" "}
          <a href="https://github.com/Abhijit26918" target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Abhijit
          </a>
        </div>
      </footer>
    </main>
  );
}

async function LiveCount() {
  await connection();
  const stats = await getStats().catch(() => null);
  if (!stats || stats.total === 0) return null;
  const disowned = stats.byScenario["love-marriage"].loseRate;
  return (
    <p className="toon-pill mt-4 bg-white text-sm">
      {stats.total.toLocaleString()} {stats.total === 1 ? "call" : "calls"} survived (barely)
      {disowned !== null ? ` · ${disowned}% got disowned 🩴` : ""}
    </p>
  );
}
