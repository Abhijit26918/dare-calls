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
  return s ? { title: `${s.emoji} ${s.title} · Dare Calls`, description: s.tagline } : {};
}

export default function PlayPage({ params }: PageProps<"/play/[scenario]">) {
  return (
    <main className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-5 sm:py-8">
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
  return <CallExperience scenarioId={scenario.id} />;
}
