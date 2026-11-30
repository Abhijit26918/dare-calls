import "server-only";
import { SCENARIOS, type ScenarioId, type Scorecard } from "./scenarios";
import { keys, store } from "./store";

export interface ScenarioStats {
  total: number;
  winRate: number | null;
  loseRate: number | null;
  avgScore: number | null;
}

export interface Stats {
  total: number;
  byScenario: Record<ScenarioId, ScenarioStats>;
}

export async function getStats(): Promise<Stats> {
  const h = await store().hgetall(keys.stats);
  const pct = (n = 0, d = 0) => (d ? Math.round((n / d) * 100) : null);
  const byScenario = Object.fromEntries(
    SCENARIOS.map((s) => {
      const total = h[`total:${s.id}`] ?? 0;
      return [
        s.id,
        {
          total,
          winRate: pct(h[`win:${s.id}`], total),
          loseRate: pct(h[`lose:${s.id}`], total),
          avgScore: total ? Math.round((h[`scoreX10:${s.id}`] ?? 0) / total) / 10 : null,
        },
      ];
    }),
  ) as Record<ScenarioId, ScenarioStats>;
  return { total: h.total ?? 0, byScenario };
}

async function loadCards(ids: string[]): Promise<Scorecard[]> {
  const s = store();
  const cards = await Promise.all(ids.map((id) => s.getJSON<Scorecard>(keys.card(id))));
  return cards.filter((c): c is Scorecard => !!c && !!c.scenario);
}

export async function topCards(scenario: ScenarioId, count = 10): Promise<Scorecard[]> {
  return loadCards(await store().ztop(keys.leaderboard(scenario), count));
}

export async function recentCards(count = 12): Promise<Scorecard[]> {
  return loadCards(await store().lrange(keys.recent, count));
}
