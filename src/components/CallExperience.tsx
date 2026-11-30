"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ConversationMessage, ConversationMode, VoiceConversation } from "@spekoai/client";
import AnimatedFace from "./AnimatedFace";
import Face from "./Face";
import Scene from "./Scene";
import { AgentAudioTap } from "@/lib/agent-audio";
import { formatMeter, getScenario, type Expression, type Reaction, type ScenarioId } from "@/lib/scenarios";

type Phase =
  | { kind: "setup" }
  | { kind: "ringing" }
  | { kind: "live" }
  | { kind: "scoring" }
  | { kind: "error"; message: string; canRetryScore?: boolean };

interface Aside {
  id: number;
  text: string;
  left: number;
  rot: number;
}

const SCORING_LINES: Record<ScenarioId, string[]> = {
  "love-marriage": [
    "Papa is discussing with Mummy…",
    "Mummy is consulting the family WhatsApp group…",
    "Bua ji has entered the chat…",
    "Checking what Sharma ji will say…",
    "Papa is looking for his BP tablets…",
  ],
  startup: [
    "Papa is googling 'what is startup'…",
    "Comparing you with Sharma ji's son…",
    "Mummy is calculating your EMI…",
    "Papa is asking his bank manager friends…",
  ],
  raise: [
    "Brad is checking with HR…",
    "Finance is 'looking into it'…",
    "Ordering pizza just in case…",
    "Scheduling a meeting about the meeting…",
  ],
  interview: [
    "Reading your answers twice…",
    "Arguing with the hiring committee…",
    "Pulling your best and worst quotes…",
  ],
};

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

export default function CallExperience({ scenarioId }: { scenarioId: ScenarioId }) {
  const scenario = getScenario(scenarioId)!;
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>({ kind: "setup" });
  const [characterId, setCharacterId] = useState(scenario.characters[0].id);
  const [language, setLanguage] = useState(scenario.languages[0].id);
  const [name, setName] = useState("");
  const [fields, setFields] = useState<Record<string, string>>(() =>
    Object.fromEntries(scenario.fields.filter((f) => f.defaultValue).map((f) => [f.key, f.defaultValue!])),
  );

  const [mode, setMode] = useState<ConversationMode>("listening");
  const [transcript, setTranscript] = useState<readonly ConversationMessage[]>([]);
  const [muted, setMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [expression, setExpression] = useState<Expression>("neutral");
  const [sidekickExpression, setSidekickExpression] = useState<Expression>("neutral");
  const [meter, setMeter] = useState(scenario.meter.start);
  const [asides, setAsides] = useState<Aside[]>([]);
  const [scoringLine, setScoringLine] = useState(0);

  const character = scenario.characters.find((c) => c.id === characterId)!;
  const convRef = useRef<VoiceConversation | null>(null);
  const tapRef = useRef<AgentAudioTap | null>(null);
  const sessionIdRef = useRef("");
  const scoredRef = useRef(false);
  const reactedUserCount = useRef(0);

  const score = useCallback(async () => {
    if (scoredRef.current || !sessionIdRef.current) return;
    scoredRef.current = true;
    tapRef.current?.stop();
    setPhase({ kind: "scoring" });
    for (let attempt = 0; attempt < 20; attempt++) {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current }),
      }).catch(() => null);
      if (res?.status === 200) {
        const { id } = (await res.json()) as { id: string };
        router.push(`/s/${id}?new=1`);
        return;
      }
      if (res?.status === 422) {
        const data = (await res.json()) as { message: string };
        setPhase({ kind: "error", message: data.message });
        return;
      }
      if (res && res.status !== 202 && attempt >= 2) break;
      await new Promise((r) => setTimeout(r, 2500));
    }
    scoredRef.current = false;
    setPhase({ kind: "error", message: "The verdict got stuck. Your call is saved.", canRetryScore: true });
  }, [router]);

  const start = async () => {
    setPhase({ kind: "ringing" });
    scoredRef.current = false;
    reactedUserCount.current = 0;
    setTranscript([]);
    setMeter(scenario.meter.start);
    setExpression("neutral");
    setSidekickExpression("neutral");
    // Created inside the click so the browser lets the AudioContext run.
    tapRef.current?.stop();
    tapRef.current = new AgentAudioTap();
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: scenario.id, character: characterId, language, name, fields }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't connect the call.");
      sessionIdRef.current = data.sessionId;
      setSecondsLeft(data.maxSeconds);

      const { VoiceConversation } = await import("@spekoai/client");
      // Let the phone ring for a beat; it sells the moment.
      await new Promise((r) => setTimeout(r, 1200));
      convRef.current = await VoiceConversation.create({
        transport: data.transport,
        transportToken: data.transportToken,
        transportUrl: data.transportUrl,
        audioConstraints: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        onConnect: () => {
          tapRef.current?.start();
          setPhase({ kind: "live" });
        },
        onModeChange: setMode,
        onTranscript: setTranscript,
        onAudioPlaybackBlocked: () => setAudioBlocked(true),
        onDisconnect: () => {
          convRef.current = null;
          void score();
        },
        onError: (err) => console.error("voice error", err),
      });
    } catch (err) {
      tapRef.current?.stop();
      const message =
        err instanceof Error && /microphone|permission|NotAllowed/i.test(err.message)
          ? "We need your microphone for the call. Allow access and try again."
          : err instanceof Error
            ? err.message
            : "Couldn't connect the call.";
      setPhase({ kind: "error", message });
    }
  };

  const hangUp = useCallback(async () => {
    await convRef.current?.endSession().catch(() => undefined);
    setTimeout(() => void score(), 1500);
  }, [score]);

  // Countdown + hard stop at zero.
  useEffect(() => {
    if (phase.kind !== "live") return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [phase.kind]);
  useEffect(() => {
    if (phase.kind === "live" && secondsLeft === 0) void hangUp();
  }, [phase.kind, secondsLeft, hangUp]);

  // After each finished user turn, ask for a live reaction (face, meter, joke pop-up).
  useEffect(() => {
    if (phase.kind !== "live") return;
    const userTurns = transcript.filter((m) => m.source === "user" && m.isFinal);
    if (userTurns.length <= reactedUserCount.current) return;
    const timer = setTimeout(async () => {
      reactedUserCount.current = userTurns.length;
      const lines = transcript.slice(-4).map((m) => ({ speaker: m.source === "agent" ? "character" : "user", text: m.text }));
      const res = await fetch("/api/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, lines }),
      }).catch(() => null);
      if (!res?.ok) return;
      const r = (await res.json()) as Reaction;
      setExpression(r.expression);
      if (r.sidekickExpression) setSidekickExpression(r.sidekickExpression);
      setMeter((m) => clamp(m + r.vibe * 8));
      if (r.aside) {
        const aside = { id: Date.now(), text: r.aside, left: 8 + Math.random() * 50, rot: -6 + Math.random() * 12 };
        setAsides((a) => [...a.slice(-2), aside]);
        setTimeout(() => setAsides((a) => a.filter((x) => x.id !== aside.id)), 5000);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [transcript, phase.kind]);

  // Keep the phone screen awake during the call.
  useEffect(() => {
    if (phase.kind !== "live" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request("screen")
      .then((l) => (lock = l))
      .catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, [phase.kind]);

  // Development only: /play/<id>?preview=live shows the call screen with a fake conversation.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (new URLSearchParams(window.location.search).get("preview") !== "live") return;
    const t = setTimeout(() => {
      setSecondsLeft(187);
      setTranscript([
        { source: "agent", text: "DJ? मतलब शादी में भी खुद ही गाना बजाओगे? Sharma ji का बेटा तो bank में officer है!", isFinal: true },
        { source: "user", text: "Papa, woh mujhse zyada kamati hai, EMI ki tension mat lo.", isFinal: true },
      ]);
      setExpression("angry");
      setSidekickExpression("shocked");
      setMeter(22);
      setAsides([{ id: 1, text: "📞 Papa is now calling Sharma ji", left: 10, rot: -4 }]);
      setPhase({ kind: "live" });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // Rotate scoring messages.
  useEffect(() => {
    if (phase.kind !== "scoring") return;
    const t = setInterval(() => setScoringLine((i) => i + 1), 2200);
    return () => clearInterval(t);
  }, [phase.kind]);

  // Stop billing if the tab closes mid-call.
  useEffect(() => {
    const onHide = () => {
      if (convRef.current && sessionIdRef.current) {
        navigator.sendBeacon("/api/end", new Blob([JSON.stringify({ sessionId: sessionIdRef.current })], { type: "application/json" }));
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  const heat = scenario.meter.unit === "bp" ? clamp((55 - meter) / 55, 0, 1) : 0;
  const lastAgent = [...transcript].reverse().find((m) => m.source === "agent");
  const lastUser = [...transcript].reverse().find((m) => m.source === "user");

  // ───────────────────────────── ringing ─────────────────────────────
  if (phase.kind === "ringing") {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 rounded-[2.5rem] border-[4px] border-black bg-zinc-900 px-6 py-12 text-white shadow-[8px_8px_0_#000]">
        <div className="text-sm uppercase tracking-widest text-zinc-400">calling…</div>
        <div className="relative">
          <span className="absolute inset-0 animate-ping rounded-full bg-green-400/40" />
          <div className="relative overflow-hidden rounded-full border-[4px] border-white bg-amber-100">
            <Face kind={character.face} expression="suspicious" size={160} />
          </div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-extrabold">{character.contactName}</div>
          <div className="text-sm text-zinc-400">mobile</div>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" /> Connecting the call… allow your mic
        </div>
      </div>
    );
  }

  // ───────────────────────────── live ─────────────────────────────
  if (phase.kind === "live") {
    const mm = Math.floor(secondsLeft / 60);
    const ss = String(secondsLeft % 60).padStart(2, "0");
    const speaking = mode === "speaking";
    const goodPct = meter;
    return (
      <div className="mx-auto w-full min-w-0 max-w-4xl">
        <div className="mb-3 flex min-w-0 items-center gap-2 sm:gap-3">
          <div className={`toon-pill shrink-0 px-3 ${secondsLeft <= 30 ? "animate-pulse bg-amber-300" : "bg-white"}`}>
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            <span className="tabular-nums">{secondsLeft <= 30 ? `${secondsLeft}s!` : `${mm}:${ss}`}</span>
          </div>
          <div className="toon-pill min-w-0 flex-1 bg-white px-3">
            <span className="hidden whitespace-nowrap sm:inline">{scenario.meter.label}</span>
            <span className="text-lg sm:hidden">{goodPct < 35 ? scenario.meter.lowEmoji : scenario.meter.highEmoji}</span>
            <div className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-black bg-zinc-100">
              <div
                className="h-full transition-all duration-700"
                style={{
                  width: `${goodPct}%`,
                  background: goodPct > 60 ? "#22c55e" : goodPct > 35 ? "#f59e0b" : "#ef4444",
                }}
              />
            </div>
            <span className="whitespace-nowrap font-mono text-xs sm:text-sm">
              <span className="hidden sm:inline">{goodPct < 35 ? scenario.meter.lowEmoji : scenario.meter.highEmoji} </span>
              {formatMeter(scenario, meter)}
            </span>
          </div>
        </div>
        <div className="mb-2 text-center text-xs font-bold text-zinc-600 sm:hidden">{scenario.meter.label}</div>

        <div className="relative h-[64svh] max-h-[560px] min-h-[420px] overflow-hidden rounded-3xl border-[4px] border-black shadow-[6px_6px_0_#000] sm:h-[520px] sm:shadow-[8px_8px_0_#000]">
          <Scene scene={scenario.scene} />

          {lastAgent && (
            <div className="absolute left-1/2 top-3 z-20 w-[94%] max-w-[560px] -translate-x-1/2 sm:top-4">
              <div className="toon-bubble max-h-[30svh] overflow-y-auto text-[15px] sm:max-h-none sm:text-[1.05rem]">
                <span className="mr-1.5 font-extrabold" style={{ color: scenario.accent }}>
                  {character.name}:
                </span>
                {lastAgent.text}
              </div>
            </div>
          )}

          <div
            className={`absolute bottom-0 z-10 w-[72%] max-w-[300px] -translate-x-1/2 ${
              scenario.sidekick ? "left-[44%] sm:left-[42%]" : "left-1/2"
            }`}
          >
            <AnimatedFace kind={character.face} expression={expression} speaking={speaking} levelRef={tapRef} heat={heat} fluid />
          </div>

          {scenario.sidekick && (
            <div className="absolute bottom-0 right-1 z-10 w-[26%] max-w-[170px] sm:right-2">
              <div className="mb-0.5 text-center text-[10px] font-bold sm:text-xs">{scenario.sidekick.name}</div>
              <AnimatedFace kind={scenario.sidekick.face} expression={sidekickExpression} speaking={false} fluid />
            </div>
          )}

          {asides.map((a) => (
            <div
              key={a.id}
              className="toon-note absolute top-[38%] z-30 max-w-[70%] text-sm sm:max-w-[260px] sm:text-base"
              style={{ left: `${Math.min(a.left, 25)}%`, transform: `rotate(${a.rot}deg)` }}
            >
              {a.text}
            </div>
          ))}

          {lastUser && (
            <div className="absolute bottom-3 left-3 z-20 max-h-[22svh] max-w-[62%] overflow-y-auto rounded-2xl border-[3px] border-black bg-sky-200 px-3 py-2 text-[13px] leading-snug shadow-[3px_3px_0_#000] sm:bottom-4 sm:left-4 sm:max-w-[55%] sm:text-sm">
              <span className="font-extrabold">You: </span>
              {lastUser.text}
            </div>
          )}

          {audioBlocked && (
            <button
              onClick={() => convRef.current?.startAudioPlayback().then(() => setAudioBlocked(false))}
              className="toon-btn absolute left-1/2 top-1/2 z-40 -translate-x-1/2 bg-amber-300"
            >
              🔈 Tap to hear {character.name}
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-3 sm:mt-5 sm:flex sm:justify-center sm:gap-4">
          <button
            onClick={async () => {
              await convRef.current?.setMicMuted(!muted);
              setMuted(!muted);
            }}
            className={`toon-btn py-3.5 ${muted ? "bg-amber-300" : "bg-white"}`}
            aria-label={muted ? "Unmute microphone" : "Mute microphone"}
          >
            {muted ? "🎙️" : "🔇"}
            <span className="hidden sm:inline">{muted ? "Unmute" : "Mute"}</span>
          </button>
          <button onClick={hangUp} className="toon-btn bg-red-500 py-3.5 text-lg text-white">
            📵 Hang up<span className="hidden sm:inline"> & get verdict</span>
          </button>
        </div>
        {muted && <p className="mt-2 text-center text-sm font-bold text-amber-700">You&apos;re muted. {character.name} can&apos;t hear you.</p>}
      </div>
    );
  }

  // ───────────────────────────── scoring ─────────────────────────────
  if (phase.kind === "scoring") {
    const lines = SCORING_LINES[scenario.id];
    return (
      <div className="toon-card mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
        <AnimatedFace kind={character.face} expression="suspicious" speaking={false} size={180} />
        <div className="text-2xl font-extrabold">The verdict is coming…</div>
        <div className="text-zinc-600">{lines[scoringLine % lines.length]}</div>
      </div>
    );
  }

  // ───────────────────────────── setup / error ─────────────────────────────
  const missing = scenario.fields.some((f) => f.required && (fields[f.key] ?? "").trim().length < 2);
  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl">
      <div className="mb-5 text-center">
        <div className="text-5xl">{scenario.emoji}</div>
        <h1 className="font-display mt-2 text-3xl leading-tight font-extrabold sm:text-5xl">{scenario.title}</h1>
        <p className="mt-2 text-lg text-zinc-600">{scenario.tagline}</p>
      </div>
      {phase.kind === "error" && (
        <div className="toon-card mb-4 bg-red-100 p-3 text-sm">
          {phase.message}{" "}
          {phase.canRetryScore && (
            <button className="font-bold underline" onClick={() => void score()}>
              Retry verdict
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!missing) void start();
        }}
        className="toon-card flex flex-col gap-5 p-4 sm:p-6"
      >
        {scenario.characters.length > 1 && (
          <div className="flex flex-col gap-2">
            <span className="font-bold">Pick who you&apos;re up against</span>
            <div className="grid grid-cols-3 gap-2">
              {scenario.characters.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCharacterId(c.id)}
                  className={`flex flex-col items-center rounded-2xl border-[3px] p-2 transition ${
                    characterId === c.id ? "border-black bg-amber-200 shadow-[4px_4px_0_#000]" : "border-zinc-300 bg-white"
                  }`}
                >
                  <Face kind={c.face} size={84} />
                  <div className="font-extrabold">{c.name}</div>
                  <div className="text-[11px] uppercase tracking-wide text-zinc-500">{c.difficulty}</div>
                </button>
              ))}
            </div>
            <p className="text-sm text-zinc-600">{character.blurb}</p>
          </div>
        )}

        <label className="flex flex-col gap-1">
          <span className="font-bold">Your first name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="So they can scold you properly" className="toon-input" />
        </label>

        {scenario.fields.map((f) =>
          f.options ? (
            <div key={f.key} className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-bold">{f.label}</span>
              <div className="flex gap-2">
                {f.options.map((o) => (
                  <button
                    type="button"
                    key={o.value}
                    onClick={() => setFields({ ...fields, [f.key]: o.value })}
                    className={`rounded-xl border-[3px] border-black px-4 py-1.5 font-extrabold transition ${
                      fields[f.key] === o.value ? "bg-amber-300 shadow-[3px_3px_0_#000]" : "bg-white opacity-60"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
          <label key={f.key} className="flex flex-col gap-1">
            <span className="font-bold">
              {f.label}
              {f.required && <span className="text-red-500"> *</span>}
            </span>
            {f.multiline ? (
              <textarea
                rows={4}
                value={fields[f.key] ?? ""}
                maxLength={f.maxLength}
                placeholder={f.placeholder}
                onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                className="toon-input"
              />
            ) : (
              <input
                value={fields[f.key] ?? ""}
                maxLength={f.maxLength}
                placeholder={f.placeholder}
                onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                className="toon-input"
              />
            )}
            {f.presets && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {f.presets.map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setFields({ ...fields, [f.key]: p })}
                    className="rounded-full border-2 border-black bg-white px-2.5 py-0.5 text-xs font-semibold hover:bg-amber-100"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </label>
          ),
        )}

        <label className="flex items-center justify-between gap-3">
          <span className="font-bold">Language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="toon-input py-1.5">
            {scenario.languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" disabled={missing} className="toon-btn bg-green-400 py-4 text-xl disabled:opacity-40">
          📞 Call {character.name}
        </button>
        <p className="text-center text-xs text-zinc-500">
          Uses your mic. About 4 minutes. Your voice is processed by Speko to run the call; we keep only your scorecard.
        </p>
      </form>
    </div>
  );
}
