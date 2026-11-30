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

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 py-10 sm:py-14">
      <header className="mb-10 flex flex-col items-center text-center">
        <div className="mb-2 flex items-end gap-1">
          <div className="wobble">
            <Face kind="papa" expression="angry" heat={0.6} size={110} />
          </div>
          <div className="wobble" style={{ animationDelay: "0.4s" }}>
            <Face kind="mummy" expression="shocked" size={96} />
          </div>
          <div className="wobble" style={{ animationDelay: "0.8s" }}>
            <Face kind="boss" expression="suspicious" size={96} />
          </div>
          <div className="wobble" style={{ animationDelay: "1.2s" }}>
            <Face kind="rex" expression="angry" size={96} />
          </div>
        </div>
        <h1 className="font-display text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">
          Survive the <span className="rounded-2xl border-[4px] border-black bg-yellow-300 px-3 shadow-[5px_5px_0_#000]">Call</span>
        </h1>
        <p className="mt-6 max-w-xl text-xl text-zinc-700">
          The calls everyone dreads, now with AI. Talk out loud, get roasted, get a verdict you can share.
        </p>
        <Suspense fallback={null}>
          <LiveCount />
        </Suspense>
      </header>

      <section className="grid w-full gap-6 sm:grid-cols-2">
        {SCENARIOS.map((s) => {
          const c = s.characters[0];
          return (
            <Link
              key={s.id}
              href={`/play/${s.id}`}
              className="group toon-card flex items-center gap-4 overflow-hidden p-5 transition hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[10px_10px_0_#000]"
              style={{ background: CARD_BG[s.id] }}
            >
              <div className="shrink-0 transition group-hover:rotate-[-4deg]">
                <Face kind={c.face} expression={s.id === "raise" ? "suspicious" : s.id === "interview" ? "neutral" : "shocked"} size={120} />
              </div>
              <div className="flex flex-col gap-1">
                <div className="text-3xl">{s.emoji}</div>
                <div className="font-display text-xl leading-tight font-extrabold">{s.title}</div>
                <div className="text-sm text-zinc-600">{s.hook}</div>
                <div className="mt-2 w-fit rounded-xl border-[3px] border-black bg-green-400 px-3 py-1 text-sm font-extrabold shadow-[3px_3px_0_#000]">
                  📞 Call {c.name}
                </div>
              </div>
            </Link>
          );
        })}
      </section>

      <footer className="mt-14 flex flex-col items-center gap-1 text-center text-sm text-zinc-600">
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
    <p className="mt-4 toon-pill bg-white text-sm">
      {stats.total.toLocaleString()} calls survived (barely)
      {disowned !== null ? ` · ${disowned}% got disowned 🩴` : ""}
    </p>
  );
}
