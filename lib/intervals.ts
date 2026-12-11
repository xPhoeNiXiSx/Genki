import type { Activity } from "@/lib/activities";
import { removeDuplicateActivities, saveActivities } from "@/lib/activities";
import { query } from "@/lib/db";
import { bestSpeeds, runsToAnalyse, saveBestSpeeds } from "@/lib/vma";
import { fromIntervalsWellness, saveWellness, saveWellnessReport, type IntervalsWellness, type WellnessDay } from "@/lib/wellness";

/**
 * intervals.icu : site d'entraînement gratuit, relié directement à Garmin
 * Connect. Il donne une clé d'accès personnelle (Settings → Developer
 * Settings) : pas d'application à déclarer, pas d'abonnement.
 *
 * La clé est enregistrée en base et ne quitte jamais le serveur.
 */

const API = "https://intervals.icu/api/v1";

export type IntervalsConnection = {
  athleteId: string;
  athleteName: string | null;
  connectedAt: Date;
  lastSyncAt: Date | null;
};

function authHeader(key: string): string {
  return `Basic ${Buffer.from(`API_KEY:${key}`).toString("base64")}`;
}

/** « i123456 », ou « 0 » pour « l'athlète de cette clé ». */
const ATHLETE_ID = /^(i?\d{1,12}|0)$/;

export async function getIntervalsConnection(): Promise<IntervalsConnection | null> {
  const rows = await query<{ athlete_id: string | null; athlete_name: string | null; connected_at: string | Date; last_sync_at: string | Date | null }>(
    `select athlete_id, athlete_name, connected_at, last_sync_at from integrations where provider = 'intervals'`,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    athleteId: row.athlete_id ?? "0",
    athleteName: row.athlete_name,
    connectedAt: new Date(row.connected_at),
    lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : null,
  };
}

/** Vérifie la clé auprès d'intervals.icu, puis l'enregistre. */
export async function connectIntervals(rawAthlete: unknown, rawKey: unknown): Promise<{ ok: true } | { error: string }> {
  const athleteId = (typeof rawAthlete === "string" ? rawAthlete.trim() : "") || "0";
  const key = typeof rawKey === "string" ? rawKey.trim() : "";
  if (!ATHLETE_ID.test(athleteId)) return { error: "L'ID athlète ressemble à « i123456 »." };
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(key)) return { error: "Clé API illisible : copie-la telle quelle depuis intervals.icu." };

  let name: string | null = null;
  let id = athleteId;
  try {
    const response = await fetch(`${API}/athlete/${athleteId}`, { headers: { Authorization: authHeader(key) }, cache: "no-store" });
    if (response.status === 401 || response.status === 403 || response.status === 404) {
      return { error: "intervals.icu refuse cette clé ou cet ID athlète." };
    }
    if (!response.ok) return { error: `intervals.icu ne répond pas (${response.status}). Réessaie.` };
    const athlete = (await response.json()) as { id?: string; name?: string };
    name = athlete.name ?? null;
    if (athlete.id) id = athlete.id;
  } catch {
    return { error: "intervals.icu est injoignable. Réessaie dans un moment." };
  }

  // La table des comptes reliés attend un jeton de renouvellement et une
  // expiration : une clé d'intervals.icu n'en a pas.
  await query(
    `insert into integrations (provider, athlete_id, athlete_name, access_token, refresh_token, expires_at, connected_at)
     values ('intervals', $1, $2, $3, '', 'infinity', now())
     on conflict (provider) do update
       set athlete_id = excluded.athlete_id, athlete_name = excluded.athlete_name,
           access_token = excluded.access_token, connected_at = now(), last_sync_at = null`,
    [id, name, key],
  );
  return { ok: true };
}

/** Oublie la clé. Les sorties déjà importées restent. */
export async function disconnectIntervals(): Promise<void> {
  await query(`delete from integrations where provider = 'intervals'`);
}

/** Ce qu'intervals.icu renvoie d'une activité, pour ce qui nous sert. */
export type IntervalsActivity = {
  id: string | number;
  name?: string | null;
  type?: string | null;
  source?: string | null;
  start_date?: string | null;
  start_date_local?: string | null;
  moving_time?: number | null;
  elapsed_time?: number | null;
  distance?: number | null;
  total_elevation_gain?: number | null;
  average_heartrate?: number | null;
  /** Les autres champs (dont des D+ sous d'autres noms selon la source). */
  [key: string]: unknown;
};

/**
 * D+ d'une activité. intervals.icu recalcule l'altitude et range parfois le
 * D+ mesuré par la montre sous un autre champ : on prend le plus grand des
 * champs de dénivelé positif renvoyés.
 */
export function elevationGain(a: IntervalsActivity): number {
  let best = 0;
  for (const [key, value] of Object.entries(a)) {
    if (!/elevation_gain|elevationgain|ascent/i.test(key) || /loss|descent/i.test(key)) continue;
    if (typeof value === "number" && Number.isFinite(value) && value > best && value < 20000) best = value;
  }
  return Math.round(best);
}

/**
 * Traduit une activité d'intervals.icu. Celles venues de Strava n'y sont
 * que des coquilles vides (Strava interdit de les relayer) : on les écarte.
 */
export function fromIntervals(a: IntervalsActivity): Activity | null {
  if (a.source === "STRAVA" || !a.type || !(a.start_date_local || a.start_date)) return null;
  const local = a.start_date_local ?? a.start_date!;
  return {
    id: `intervals:${a.id}`,
    source: "intervals",
    name: a.name?.slice(0, 200) || "Activité",
    sportType: a.type,
    startDate: new Date(a.start_date ?? `${local}Z`),
    localDate: local.slice(0, 10),
    movingSeconds: Math.max(0, Math.round(a.moving_time ?? 0)),
    elapsedSeconds: Math.max(0, Math.round(a.elapsed_time ?? 0)),
    distanceMeters: Math.max(0, Math.round(a.distance ?? 0)),
    climbMeters: elevationGain(a),
    avgHr: typeof a.average_heartrate === "number" && a.average_heartrate > 0 ? Math.round(a.average_heartrate) : null,
  };
}

export type SyncResult = { imported: number };

/**
 * Importe les sorties depuis la dernière synchro (ou depuis `since` si rien
 * d'aussi ancien n'a encore été importé), puis
 * rafraîchit les données santé des 60 derniers jours.
 */
export async function syncIntervals(since: string): Promise<SyncResult> {
  const rows = await query<{ athlete_id: string | null; access_token: string; last_sync_at: string | Date | null; oldest: string | null }>(
    `select athlete_id, access_token, last_sync_at,
            (select to_char(min(start_date at time zone 'Europe/Paris'), 'YYYY-MM-DD') from activities) as oldest
       from integrations where provider = 'intervals'`,
  );
  const conn = rows[0];
  if (!conn) throw new Error("intervals.icu n'est pas relié.");
  const headers = { Authorization: authHeader(conn.access_token) };
  const base = `${API}/athlete/${conn.athlete_id ?? "0"}`;

  // Deux jours de marge rattrapent une sortie arrivée en retard de la montre.
  // Tant que rien n'est importé avant `since`, on repart de `since`.
  // Une fois, on réimporte toute la fenêtre pour corriger le D+ des sorties
  // déjà importées (il était lu dans un seul champ d'intervals.icu).
  const refreshed = (await query<{ value: string }>(`select value from plan_meta where key = 'activities_refresh'`))[0]?.value === "elevation-v1";
  const covered = refreshed && conn.oldest !== null && conn.oldest <= addDays(since, 7);
  const last = conn.last_sync_at && covered ? new Date(new Date(conn.last_sync_at).getTime() - 2 * 86_400_000).toISOString().slice(0, 10) : since;
  const oldest = last > since ? last : since;
  const newest = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const response = await fetch(`${base}/activities?oldest=${oldest}&newest=${newest}`, { headers, cache: "no-store" });
  if (!response.ok) throw new Error(`intervals.icu ne répond pas (${response.status}).`);
  const list = ((await response.json()) as IntervalsActivity[]).map(fromIntervals).filter((a): a is Activity => a !== null);

  const fresh = await saveActivities(list);
  if (!refreshed) {
    await query(`insert into plan_meta (key, value) values ('activities_refresh', 'elevation-v1') on conflict (key) do update set value = excluded.value`);
  }
  // Un import d'historique dans intervals.icu peut créer des doublons.
  await removeDuplicateActivities();

  // Vitesse seconde par seconde des courses récentes, pour estimer la VMA.
  // Quelques-unes par synchro : les suivantes viendront aux prochaines.
  try {
    for (const id of await runsToAnalyse()) {
      const streams = await fetch(`${API}/activity/${id.replace(/^intervals:/, "")}/streams.json?types=time,velocity_smooth`, { headers, cache: "no-store" });
      if (!streams.ok && streams.status !== 404) break;
      const list = streams.ok ? ((await streams.json()) as { type?: string; data?: unknown }[]) : [];
      const data = (type: string) => {
        const found = Array.isArray(list) ? list.find((s) => s.type === type)?.data : null;
        return Array.isArray(found) ? found.map(Number) : [];
      };
      await saveBestSpeeds(id, bestSpeeds(data("time"), data("velocity_smooth")));
    }
  } catch {
    // On réessaiera à la prochaine synchro.
  }

  // Les données santé sont un plus : une erreur ici n'empêche pas la synchro.
  // On garde un compte rendu (jours reçus, champs remplis) pour comprendre,
  // depuis la page Stats, ce qui arrive ou non de la montre.
  try {
    const wellness = await fetch(`${base}/wellness?oldest=${addDays(newest, -61)}&newest=${newest}`, { headers, cache: "no-store" });
    if (wellness.ok) {
      const raw = (await wellness.json()) as IntervalsWellness[];
      const list = Array.isArray(raw) ? raw : [];
      await saveWellness(list.map(fromIntervalsWellness).filter((d): d is WellnessDay => d !== null));
      const filled = new Set<string>();
      for (const day of list) {
        for (const [key, value] of Object.entries(day ?? {})) if (key !== "id" && value !== null && value !== undefined && value !== 0) filled.add(key);
      }
      await saveWellnessReport({ status: 200, days: list.length, fields: [...filled].sort().slice(0, 40) });
    } else {
      await saveWellnessReport({ status: wellness.status, days: 0, fields: [] });
    }
  } catch {
    await saveWellnessReport({ status: 0, days: 0, fields: [] }).catch(() => undefined);
  }

  await query(`update integrations set last_sync_at = now() where provider = 'intervals'`);
  return { imported: fresh.length };
}

function addDays(iso: string, n: number): string {
  return new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
}

/** Clé et athlète enregistrés, ou erreur lisible si intervals.icu n'est pas relié. */
async function credentials(): Promise<{ athlete: string; key: string }> {
  const rows = await query<{ athlete_id: string | null; access_token: string }>(
    `select athlete_id, access_token from integrations where provider = 'intervals'`,
  );
  if (!rows[0]) throw new Error("Relie d'abord intervals.icu dans Mon compte.");
  return { athlete: rows[0].athlete_id ?? "0", key: rows[0].access_token };
}

export type PlannedWorkout = { day: string; name: string; description: string; seconds: number; meters: number | null };

/**
 * Inscrit un entraînement de course au calendrier intervals.icu (ou déplace
 * celui déjà inscrit). intervals.icu l'envoie ensuite à Garmin Connect, si
 * l'envoi des entraînements prévus est activé de son côté. Renvoie l'id de
 * l'entraînement.
 */
export async function saveWorkout(eventId: string | null, w: PlannedWorkout): Promise<string> {
  const { athlete, key } = await credentials();
  const body = JSON.stringify({
    category: "WORKOUT",
    type: "Run",
    start_date_local: `${w.day}T00:00:00`,
    name: w.name,
    description: w.description,
    moving_time: w.seconds,
    ...(w.meters ? { distance: w.meters } : {}),
  });
  const headers = { Authorization: authHeader(key), "Content-Type": "application/json" };
  const base = `${API}/athlete/${athlete}/events`;
  let response: Response;
  try {
    response = eventId
      ? await fetch(`${base}/${eventId}`, { method: "PUT", headers, body, cache: "no-store" })
      : await fetch(base, { method: "POST", headers, body, cache: "no-store" });
    // Supprimé entre-temps dans intervals.icu : on le recrée.
    if (eventId && response.status === 404) response = await fetch(base, { method: "POST", headers, body, cache: "no-store" });
  } catch {
    throw new Error("intervals.icu est injoignable. Réessaie dans un moment.");
  }
  if (response.status === 401 || response.status === 403) throw new Error("intervals.icu refuse la clé enregistrée : relie-le à nouveau.");
  if (!response.ok) throw new Error(`intervals.icu ne répond pas (${response.status}). Réessaie.`);
  const event = (await response.json()) as { id?: string | number };
  if (event.id === undefined) throw new Error("intervals.icu n'a pas confirmé l'envoi.");
  return String(event.id);
}

/** Retire l'entraînement du calendrier (et donc de la montre). */
export async function deleteWorkout(eventId: string): Promise<void> {
  const { athlete, key } = await credentials();
  let response: Response;
  try {
    response = await fetch(`${API}/athlete/${athlete}/events/${eventId}`, { method: "DELETE", headers: { Authorization: authHeader(key) }, cache: "no-store" });
  } catch {
    throw new Error("intervals.icu est injoignable. Réessaie dans un moment.");
  }
  if (!response.ok && response.status !== 404) throw new Error(`intervals.icu ne répond pas (${response.status}). Réessaie.`);
}
