import { query } from "@/lib/db";

export { kilosLabel, parseKilos } from "@/lib/weight-format";

/** Une pesée : le jour (AAAA-MM-JJ) et le poids en grammes entiers. */
export type Weight = { day: string; grams: number };

/** Toutes les pesées, de la plus ancienne à la plus récente. */
export async function listWeights(): Promise<Weight[]> {
  const rows = await query<{ day: string; grams: number }>(`select to_char(day, 'YYYY-MM-DD') as day, grams from weights order by day`);
  return rows.map((r) => ({ day: r.day, grams: Number(r.grams) }));
}

/** Enregistre la pesée du jour ; une seconde pesée le même jour remplace la première. */
export async function saveWeight(day: string, grams: number): Promise<void> {
  await query(
    `insert into weights (day, grams) values ($1, $2)
     on conflict (day) do update set grams = excluded.grams, measured_at = now()`,
    [day, grams],
  );
}

export async function deleteWeight(day: string): Promise<void> {
  await query(`delete from weights where day = $1`, [day]);
}
