import { listAdjustments, listPlanSessions, withAdjustment } from "@/lib/plan";
import { PLAN_WEEKS } from "@/lib/plan-data";
import { weeklyVolume, type WeekVolume } from "@/lib/stats";

/**
 * Le volume d'une semaine, le même partout (accueil, plan, stats) :
 * - km courus : ceux de tes courses Garmin de la semaine ; sans Garmin, ceux
 *   saisis en validant les séances ;
 * - km prévus : la somme des séances de course de la semaine du plan,
 *   ajustement compris.
 */
export async function weekVolumes(today: string, count = 8): Promise<WeekVolume[]> {
  const [weeks, sessions, adjustments] = await Promise.all([weeklyVolume(today, count), listPlanSessions(), listAdjustments()]);
  return weeks.map((w) => {
    const plan = PLAN_WEEKS.find((p) => p.monday === w.monday);
    if (!plan) return w;
    const runs = sessions.filter((s) => s.week === plan.week && s.kind === "course");
    const factor = adjustments.get(plan.week)?.factor;
    const planned = runs.map((s) => withAdjustment(s, factor)).reduce((sum, s) => sum + (s.targetMeters ?? 0), 0);
    const validated = runs.filter((s) => s.status === "done").reduce((sum, s) => sum + (s.actualMeters ?? 0), 0);
    return {
      ...w,
      plannedKm: Math.round(planned / 1000),
      km: w.km > 0 ? w.km : Math.round(validated / 100) / 10,
    };
  });
}

/** Le volume de la semaine qui contient `day`. */
export async function weekVolume(day: string): Promise<WeekVolume> {
  return (await weekVolumes(day, 1))[0];
}
