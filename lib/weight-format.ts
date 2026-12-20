/** Saisie et affichage d'un poids, sans accès à la base (utilisable côté client). */

/** « 82,8 », « 82.8 », « 82,8 kg » → 82800 g ; null hors de 20 à 300 kg. */
export function parseKilos(text: string): number | null {
  const m = text.trim().replace(/\s*kg$/i, "").match(/^(\d{2,3})(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const grams = Number(m[1]) * 1000 + Math.round(Number(`0.${m[2] ?? "0"}`) * 1000);
  return grams >= 20000 && grams <= 300000 ? grams : null;
}

/** 82800 → « 82,8 » ; 82850 → « 82,85 ». */
export function kilosLabel(grams: number): string {
  return String(Math.round(grams / 10) / 100).replace(".", ",");
}
