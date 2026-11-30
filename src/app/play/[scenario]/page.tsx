import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CallExperience from "@/components/CallExperience";
import { SCENARIOS, getScenario } from "@/lib/scenarios";

export function generateStaticParams() {
  return SCENARIOS.map((s) => ({ scenario: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/play/[scenario]">): Promise<Metadata> {
  const { scenario: id } = await params;
  const s = getScenario(id);
  return s ? { title: `${s.emoji} ${s.title} · Survive the Call`, description: s.tagline } : {};
}

export default function PlayPage({ params }: PageProps<"/play/[scenario]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8">
      <Link href="/" className="w-fit font-bold text-zinc-600 hover:text-black">
        ← All calls
      </Link>
      <Suspense fallback={<p className="text-center">Dialing…</p>}>
        <Play params={params} />
      </Suspense>
    </main>
  );
}

async function Play({ params }: { params: PageProps<"/play/[scenario]">["params"] }) {
  const { scenario: id } = await params;
  const scenario = getScenario(id);
  if (!scenario) notFound();
  return (
    <>
      <div className="text-center">
        <div className="text-5xl">{scenario.emoji}</div>
        <h1 className="font-display mt-2 text-3xl leading-tight font-extrabold sm:text-5xl">{scenario.title}</h1>
        <p className="mt-2 text-lg text-zinc-600">{scenario.tagline}</p>
      </div>
      <CallExperience scenarioId={scenario.id} />
    </>
  );
}
