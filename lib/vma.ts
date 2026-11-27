import { query } from "@/lib/db";
import { RUN_TYPES } from "@/lib/activities";

/**
 * VMA estimée d'après les sorties : pour chaque course récente, on calcule la
 * meilleure vitesse tenue sur 1, 3, 6, 12 et 20 min (à partir de la vitesse
 * seconde par seconde envoyée par intervals.icu), puis on la convertit en
 * VMA avec la part de VMA qu'on tient sur cette durée. On garde la plus
 * haute : c'est un minimum, atteint seulement si l'effort était à fond.
 */

/** Part de la VMA qu'on tient à fond sur une durée (en secondes). */
export const VMA_SHARE: Record<number, number> = { 60: 1.15, 180: 1.05, 360: 1, 720: 0.93, 1200: 0.88 };
const DURATIONS = Object.keys(VMA_SHARE).map(Number);
/** Au-delà de 25 km/h, c'est un saut de GPS, pas une foulée. */
const MAX_SPEED = 7;

/** Meilleure vitesse moyenne (m/s) tenue sur chaque durée, depuis les flux temps (s) et vitesse (m/s). */
export function bestSpeeds(time: number[], velocity: number[]): Record<string, number> {
  const n = Math.min(time.length, velocity.length);
  const distance = [0];
  for (let i = 1; i < n; i++) {
    const dt = Math.max(0, time[i] - time[i - 1]);
    const v = velocity[i] > 0 && velocity[i] <= MAX_SPEED ? velocity[i] : 0;
    distance.push(distance[i - 1] + v * Math.min(dt, 10));
  }
  const best: Record<string, number> = {};
  for (const duration of DURATIONS) {
    let top = 0;
    let start = 0;
    for (let end = 1; end < n; end++) {
      while (start < end && time[end] - time[start + 1] >= duration) start++;
      const span = time[end] - time[start];
      if (span >= duration) top = Math.max(top, (distance[end] - distance[start]) / span);
    }
    if (top > 0) best[String(duration)] = Math.round(top * 1000) / 1000;
  }
  return best;
}

export type VmaEstimate = { kmh: number; duration: number; day: string; name: string };

/** La VMA la plus haute que les sorties laissent voir. */
export function estimateVma(runs: { day: string; name: string; bestSpeeds: Record<string, number> }[]): VmaEstimate | null {
  let best: VmaEstimate | null = null;
  for (const run of runs) {
    for (const [duration, speed] of Object.entries(run.bestSpeeds)) {
      const share = VMA_SHARE[Number(duration)];
      if (!share) continue;
      const kmh = (speed * 3.6) / share;
      if (!best || kmh > best.kmh) best = { kmh, duration: Number(duration), day: run.day, name: run.name };
    }
  }
  return best ? { ...best, kmh: Math.round(best.kmh * 10) / 10 } : null;
}

/** Estimation d'après les courses des 8 dernières semaines déjà analysées. */
export async function vmaFromRuns(today: string): Promise<VmaEstimate | null> {
  const rows = await query<{ day: string; name: string; best_speeds: Record<string, number> }>(
    `select to_char((start_date at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as day, name, best_speeds
       from activities
      where sport_type = any($1::text[]) and best_speeds is not null
        and (start_date at time zone 'Europe/Paris')::date > ($2::date - 56)`,
    [[...RUN_TYPES], today],
  );
  return estimateVma(rows.map((r) => ({ day: r.day, name: r.name, bestSpeeds: r.best_speeds ?? {} })));
}

/** Courses récentes dont la vitesse seconde par seconde n'a pas encore été analysée. */
export async function runsToAnalyse(limit = 6): Promise<string[]> {
  const rows = await query<{ id: string }>(
    `select id from activities
      where sport_type = any($1::text[]) and best_speeds is null and start_date > now() - interval '56 days'
      order by start_date desc limit $2`,
    [[...RUN_TYPES], limit],
  );
  return rows.map((r) => r.id);
}

export async function saveBestSpeeds(id: string, speeds: Record<string, number>): Promise<void> {
  await query(`update activities set best_speeds = $2 where id = $1`, [id, JSON.stringify(speeds)]);
}
