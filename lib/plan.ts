import { query } from "@/lib/db";
import { dayOffset, plannedDate, PLAN_START, PREVIOUS_PLAN_START, PLAN_WEEKS, RENFO_LEVELS, plannedSessions, type PlanBlock, type PlanKind, type PlanWeek } from "@/lib/plan-data";
import { RUN_TYPES } from "@/lib/activities";
import { parisToday } from "@/lib/dates";
import { addDays, formOf } from "@/lib/stats";
import { listWellness } from "@/lib/wellness";

export type PlanStatus = "todo" | "done" | "skipped";

export type PlanSession = {
  id: string;
  week: number;
  position: number;
  kind: PlanKind;
  title: string;
  summary: string;
  why: string;
  blocks: PlanBlock[];
  targetSeconds: number;
  targetMeters: number | null;
  targetClimb: number | null;
  status: PlanStatus;
  doneAt: Date | null;
  actualSeconds: number | null;
  actualMeters: number | null;
  actualClimb: number | null;
  feeling: number | null;
  note: string | null;
  /** Activité importée (intervals.icu) qui a coché la séance. */
  activityId: string | null;
};

type Row = {
  id: string;
  week: number;
  position: number;
  kind: string;
  title: string;
  summary: string;
  why: string;
  blocks: PlanBlock[];
  target_seconds: number;
  target_meters: number | null;
  target_climb: number | null;
  status: string;
  done_at: string | Date | null;
  actual_seconds: number | null;
  actual_meters: number | null;
  actual_climb: number | null;
  feeling: number | null;
  note: string | null;
  activity_id: string | null;
};

const COLUMNS = `id, week, position, kind, title, summary, why, blocks, target_seconds, target_meters,
  target_climb, status, done_at, actual_seconds, actual_meters, actual_climb, feeling, note, activity_id`;

function fromRow(row: Row): PlanSession {
  return {
    id: row.id,
    week: row.week,
    position: row.position,
    kind: row.kind === "renfo" ? "renfo" : "course",
    title: row.title,
    summary: row.summary,
    why: row.why,
    blocks: Array.isArray(row.blocks) ? row.blocks : [],
    targetSeconds: row.target_seconds,
    targetMeters: row.target_meters,
    targetClimb: row.target_climb,
    status: row.status === "done" || row.status === "skipped" ? row.status : "todo",
    doneAt: row.done_at ? new Date(row.done_at) : null,
    actualSeconds: row.actual_seconds,
    actualMeters: row.actual_meters,
    actualClimb: row.actual_climb,
    feeling: row.feeling,
    note: row.note,
    activityId: row.activity_id,
  };
}

/**
 * Enregistre les séances du plan qui manquent. Rejouable : une séance déjà
 * là (et ce qui a été réalisé) n'est jamais touchée.
 */
export async function ensurePlan(): Promise<void> {
  const sessions = plannedSessions();
  const carried = await rebuildIfMoved();
  const payload = [
    JSON.stringify(
      sessions.map((s) => ({
        week: s.week,
        position: s.position,
        kind: s.kind,
        title: s.title,
        summary: s.summary,
        why: s.why,
        blocks: s.blocks,
        target_seconds: s.targetSeconds,
        target_meters: s.targetMeters,
        target_climb: s.targetClimb,
      })),
    ),
  ];
  await query(
    `insert into plan_sessions (week, position, kind, title, summary, why, blocks, target_seconds, target_meters, target_climb)
     select s.week, s.position, s.kind, s.title, s.summary, s.why, s.blocks, s.target_seconds, s.target_meters, s.target_climb
       from json_to_recordset($1::json) as s(week smallint, position smallint, kind text, title text, summary text, why text,
            blocks jsonb, target_seconds integer, target_meters integer, target_climb integer)
     on conflict (week, position) do nothing`,
    payload,
  );
  // Une séance pas encore faite suit le contenu actuel du plan (routine
  // tibias ajoutée, allures recalées sur la VMA…). Les séances faites gardent
  // leur historique.
  await query(
    `update plan_sessions p
        set title = s.title, blocks = s.blocks, summary = s.summary, why = s.why, target_seconds = s.target_seconds,
            target_meters = s.target_meters, target_climb = s.target_climb
       from json_to_recordset($1::json) as s(week smallint, position smallint, kind text, title text, summary text, why text, blocks jsonb,
            target_seconds integer, target_meters integer, target_climb integer)
      where p.week = s.week and p.position = s.position and p.kind = s.kind and p.status <> 'done'
        and (p.title <> s.title or p.blocks <> s.blocks or p.summary <> s.summary or p.why <> s.why or p.target_seconds <> s.target_seconds
             or p.target_meters is distinct from s.target_meters or p.target_climb is distinct from s.target_climb)`,
    payload,
  );
  if (carried) await carryOver(carried);
}

type Carried = {
  rows: { week: number; title: string; status: string; done_at: string | Date | null; actual_seconds: number | null; actual_meters: number | null;
    actual_climb: number | null; feeling: number | null; note: string | null; activity_id: string | null; event_id: string | null; day: string | null }[];
  previousStart: string;
};

/**
 * Si le premier lundi du plan a changé, on repart d'un plan neuf : les
 * séances, ajustements et envois à la montre de l'ancien calendrier sont
 * effacés. Renvoie ce qui avait été fait (ou envoyé) depuis le nouveau
 * départ, pour le reporter ensuite.
 */
async function rebuildIfMoved(): Promise<Carried | null> {
  // Une seule requête « gagne » le changement de départ, même si plusieurs
  // pages chargent en même temps : les autres ne voient rien à faire.
  const claimed = await query<{ previous: string | null }>(
    `with old as (select value from plan_meta where key = 'start')
     insert into plan_meta (key, value) values ('start', $1)
     on conflict (key) do update set value = excluded.value where plan_meta.value is distinct from excluded.value
     returning (select value from old) as previous`,
    [PLAN_START],
  );
  if (claimed.length === 0) return null;
  const rows = await query<Carried["rows"][number]>(
    `select p.week, p.title, p.status, p.done_at, p.actual_seconds, p.actual_meters, p.actual_climb, p.feeling, p.note,
            p.activity_id, w.event_id, to_char(w.day, 'YYYY-MM-DD') as day
       from plan_sessions p left join plan_watch w on w.session_id = p.id
      where p.status <> 'todo' or w.event_id is not null`,
  );
  await query(`delete from plan_sessions`);
  await query(`delete from plan_adjustments`);
  return rows.length ? { rows, previousStart: claimed[0].previous ?? PREVIOUS_PLAN_START } : null;
}

/** Reporte sur le nouveau plan ce qui a été fait depuis son départ, séance par séance (même semaine, même titre). */
async function carryOver({ rows, previousStart }: Carried): Promise<void> {
  const fresh = await query<{ id: string; week: number; title: string }>(`select id, week, title from plan_sessions`);
  const used = new Set<string>();
  for (const r of rows) {
    const monday = addDays(previousStart, (r.week - 1) * 7);
    if (monday < PLAN_START) continue;
    const week = Math.round((Date.parse(monday) - Date.parse(PLAN_START)) / (7 * 86_400_000)) + 1;
    const target = fresh.find((f) => f.week === week && f.title === r.title && !used.has(f.id));
    if (!target) continue;
    used.add(target.id);
    if (r.status !== "todo") {
      await query(
        `update plan_sessions set status = $2, done_at = $3, actual_seconds = $4, actual_meters = $5, actual_climb = $6,
                feeling = $7, note = $8, activity_id = $9 where id = $1`,
        [target.id, r.status, r.done_at, r.actual_seconds, r.actual_meters, r.actual_climb, r.feeling, r.note, r.activity_id],
      );
    }
    if (r.event_id && r.day) {
      await query(`insert into plan_watch (session_id, event_id, day) values ($1, $2, $3) on conflict (session_id) do nothing`, [target.id, r.event_id, r.day]);
    }
  }
}

/** Les séances dans l'ordre où on les fait : par jour prévu, puis par position. */
export function inWeekOrder<T extends { week: number; position: number; title: string; kind: PlanKind }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.week - b.week || dayOffset(a) - dayOffset(b) || a.position - b.position);
}

export async function listPlanSessions(): Promise<PlanSession[]> {
  await ensurePlan();
  const rows = await query<Row>(`select ${COLUMNS} from plan_sessions order by week, position`);
  return rows.map(fromRow);
}

export async function getPlanSession(id: string): Promise<PlanSession | null> {
  const rows = await query<Row>(`select ${COLUMNS} from plan_sessions where id = $1`, [id]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export type PlanReport = {
  actualSeconds: number | null;
  actualMeters: number | null;
  actualClimb: number | null;
  feeling: number | null;
  note: string | null;
  /** La course Garmin choisie à la validation (séances de course seulement). */
  activityId?: string | null;
};

/** Coche la séance comme faite, avec ce qui a été réellement couru. */
export async function completePlanSession(id: string, report: PlanReport, now = new Date()): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `update plan_sessions
        set status = 'done', done_at = coalesce(done_at, $2), actual_seconds = $3, actual_meters = $4,
            actual_climb = $5, feeling = $6, note = $7, activity_id = $8
      where id = $1 returning id`,
    [id, now.toISOString(), report.actualSeconds, report.actualMeters, report.actualClimb, report.feeling, report.note, report.activityId ?? null],
  );
  return rows.length > 0;
}

/** Séance non faite (`skipped`) ou remise à faire (`todo`) : le réalisé s'efface. */
export async function setPlanStatus(id: string, status: Exclude<PlanStatus, "done">): Promise<void> {
  await query(
    `update plan_sessions
        set status = $2, done_at = null, actual_seconds = null, actual_meters = null,
            actual_climb = null, feeling = null, note = null, activity_id = null
      where id = $1`,
    [id, status],
  );
}

/** Lit le formulaire de validation. Durée « 1:24 », « 1:24:30 » ou minutes ; km avec virgule. */
export function parsePlanReport(form: FormData): { report: PlanReport } | { error: string } {
  const text = (name: string) => {
    const v = form.get(name);
    return typeof v === "string" ? v.trim() : "";
  };

  let actualSeconds: number | null = null;
  const duration = text("duration");
  if (duration) {
    const parts = duration.split(/[:h]/).map((p) => p.trim());
    if (parts.some((p) => !/^\d+$/.test(p)) || parts.length > 3) return { error: "Durée illisible : écris 1:24 ou 84." };
    const n = parts.map(Number);
    // 84 → minutes ; 1:24 → heures:minutes ; 1:24:30 → h:min:s.
    actualSeconds = n.length === 1 ? n[0] * 60 : n.length === 2 ? n[0] * 3600 + n[1] * 60 : n[0] * 3600 + n[1] * 60 + n[2];
    if (actualSeconds <= 0 || actualSeconds > 12 * 3600) return { error: "Durée hors limites." };
  }

  let actualMeters: number | null = null;
  const km = text("km").replace(",", ".");
  if (km) {
    const value = Number(km);
    if (!Number.isFinite(value) || value <= 0 || value > 200) return { error: "Distance illisible, en km." };
    actualMeters = Math.round(value * 1000);
  }

  let actualClimb: number | null = null;
  const climb = text("climb");
  if (climb) {
    const value = Number(climb);
    if (!Number.isInteger(value) || value < 0 || value > 10000) return { error: "Dénivelé illisible, en mètres." };
    actualClimb = value;
  }

  const rawFeeling = text("feeling");
  const feeling = rawFeeling ? Number(rawFeeling) : null;
  if (feeling !== null && (!Number.isInteger(feeling) || feeling < 1 || feeling > 5)) return { error: "Ressenti de 1 à 5." };

  const activityId = text("activityId");
  return { report: { actualSeconds, actualMeters, actualClimb, feeling, note: text("note").slice(0, 1000) || null, activityId: /^intervals:[A-Za-z0-9_-]{1,40}$/.test(activityId) ? activityId : null } };
}

/** Semaine du plan en cours à une date (1 à 16), bornée au plan. */
export function currentWeek(today: string): number {
  const start = new Date(`${PLAN_START}T12:00:00Z`).getTime();
  const at = new Date(`${today}T12:00:00Z`).getTime();
  const week = Math.floor((at - start) / (7 * 86_400_000)) + 1;
  return Math.min(PLAN_WEEKS.length, Math.max(1, week));
}

/** Jours avant la course, à une date donnée. */
export function daysToRace(today: string, race: string): number {
  return Math.round((new Date(`${race}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86_400_000);
}

export type WeekProgress = PlanWeek & { done: number; total: number; metersDone: number };

export function weekProgress(sessions: PlanSession[]): WeekProgress[] {
  return PLAN_WEEKS.map((w) => {
    const list = sessions.filter((s) => s.week === w.week);
    return {
      ...w,
      done: list.filter((s) => s.status === "done").length,
      total: list.length,
      metersDone: list.reduce((sum, s) => sum + (s.status === "done" && s.kind === "course" ? (s.actualMeters ?? 0) : 0), 0),
    };
  });
}

// --- Activités importées -----------------------------------------------------

/** Semaine du plan d'une date, ou `null` hors du plan. */
export function planWeekOf(date: string): number | null {
  const start = new Date(`${PLAN_START}T12:00:00Z`).getTime();
  const at = new Date(`${date}T12:00:00Z`).getTime();
  const week = Math.floor((at - start) / (7 * 86_400_000)) + 1;
  return week >= 1 && week <= PLAN_WEEKS.length ? week : null;
}

export type GarminRun = { id: string; name: string; day: string; seconds: number; meters: number; climb: number };

/**
 * Les courses Garmin (importées d'intervals.icu) qu'on peut rattacher à une
 * séance de course au moment de la valider : celles des 3 jours autour du
 * jour prévu, pas déjà rattachées à une autre séance, la plus proche du
 * jour prévu d'abord. Rien pour un renfo : il se valide à la main.
 */
export async function garminRunsFor(session: Pick<PlanSession, "id" | "kind" | "week" | "position" | "title">): Promise<GarminRun[]> {
  if (session.kind !== "course") return [];
  const day = plannedDate(session);
  const rows = await query<{ id: string; name: string; day: string; moving_seconds: number; elapsed_seconds: number; distance_meters: number; climb_meters: number }>(
    `select a.id, a.name, to_char((a.start_date at time zone 'Europe/Paris')::date, 'YYYY-MM-DD') as day,
            a.moving_seconds, a.elapsed_seconds, a.distance_meters, a.climb_meters
       from activities a
      where a.sport_type = any($1::text[])
        and (a.start_date at time zone 'Europe/Paris')::date between ($2::date - 3) and ($2::date + 3)
        and not exists (select 1 from plan_sessions p where p.activity_id = a.id and p.id <> $3)
      order by abs((a.start_date at time zone 'Europe/Paris')::date - $2::date), a.start_date desc
      limit 5`,
    [[...RUN_TYPES], day, session.id],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, day: r.day, seconds: r.moving_seconds || r.elapsed_seconds, meters: r.distance_meters, climb: r.climb_meters }));
}

// --- Adaptation ----------------------------------------------------------------

export type Adjustment = { week: number; factor: number; reason: string };

/**
 * Ce que la montre dit avant une semaine : volume couru les 4 semaines
 * d'avant, fraîcheur (forme − fatigue d'intervals.icu), et récup (VFC qui
 * baisse, FC au repos qui monte, sur 7 jours face aux 4 semaines d'avant).
 */
export type BodySignals = { recentKm: number | null; tsb: number | null; hrvDrop: boolean; restingRise: boolean };

const NO_SIGNALS: BodySignals = { recentKm: null, tsb: null, hrvDrop: false, restingRise: false };

/**
 * Décide l'ajustement d'une semaine d'après la précédente : séances
 * manquées, ressenti moyen, kilomètres réellement courus, puis ce que dit
 * la montre (fatigue, récup). La première semaine part du volume couru
 * juste avant le plan. Seuls le footing et la sortie longue changent de
 * durée ; les séances de qualité, le semi et la course ne bougent pas.
 */
export function decideAdjustment(week: number, previous: PlanSession[], signals: Partial<BodySignals> = {}): Adjustment {
  const info = PLAN_WEEKS[week - 1];
  const body = { ...NO_SIGNALS, ...signals };
  if (week >= PLAN_WEEKS.length - 1) return { week, factor: 1, reason: "Dernières semaines : le plan ne bouge plus." };

  let factor = 1;
  let reason = "Semaine conforme : plan inchangé.";
  if (week === 1 || previous.length === 0) {
    const recent = body.recentKm === null ? null : Math.round(body.recentKm);
    if (recent !== null && body.recentKm! < 0.7 * info.baseKm) {
      factor = 0.85;
      reason = `Tu cours ≈ ${recent} km par semaine ces 4 dernières semaines : on démarre un peu plus court.`;
    } else {
      reason = recent !== null ? `≈ ${recent} km par semaine ces 4 dernières semaines : le plan démarre tel quel.` : "Première semaine : plan tel quel.";
    }
  } else {
    const done = previous.filter((s) => s.status === "done");
    // Seules les sorties comptent comme manquées : un renfo fait sans être
    // noté ne doit pas alléger la semaine suivante.
    const runs = previous.filter((s) => s.kind === "course");
    const missed = runs.filter((s) => s.status !== "done").length;
    const feelings = done.map((s) => s.feeling).filter((f): f is number => f !== null);
    const feeling = feelings.length ? feelings.reduce((a, b) => a + b, 0) / feelings.length : null;
    const measured = done.filter((s) => s.kind === "course" && s.targetMeters && s.actualMeters);
    const ratio = measured.length ? measured.reduce((a, s) => a + (s.actualMeters ?? 0), 0) / measured.reduce((a, s) => a + (s.targetMeters ?? 0), 0) : null;

    if (missed >= 2) {
      factor = 0.8;
      reason = `${missed} sorties manquées la semaine dernière : on reprend en douceur, sans rattraper.`;
    } else if (feeling !== null && feeling <= 2 && feelings.length >= 2) {
      factor = 0.85;
      reason = "Semaine dernière ressentie comme dure : on allège footing et sortie longue.";
    } else if (missed === 1) {
      reason = "Une sortie manquée la semaine dernière : on ne la rattrape pas, on continue.";
    } else if (missed === 0 && feeling !== null && feeling >= 4.5 && feelings.length >= 3 && (ratio === null || ratio >= 0.95)) {
      factor = 1.05;
      reason = "Tout est passé facilement : footing et sortie longue un peu allongés.";
    }
  }

  // La montre a le dernier mot quand elle voit de la fatigue.
  const recoveryDown = body.hrvDrop || body.restingRise;
  if (factor > 1 && (recoveryDown || (body.tsb !== null && body.tsb < -10))) {
    factor = 1;
    reason = "Tout est passé facilement, mais la montre voit de la fatigue : on garde le plan tel quel.";
  }
  if (body.tsb !== null && body.tsb < -25 && factor > 0.85) {
    factor = 0.85;
    reason = `Fatigue accumulée (fraîcheur ${body.tsb}) : on allège footing et sortie longue.`;
  } else if (recoveryDown && factor > 0.9) {
    factor = 0.9;
    const what = [body.hrvDrop ? "VFC en baisse" : null, body.restingRise ? "FC au repos en hausse" : null].filter(Boolean).join(", ");
    reason = `Récup en baisse sur la montre (${what}) : footing et sortie longue un peu raccourcis.`;
  }

  // Une semaine allégée le reste : on ne l'alourdit jamais.
  if (info.light && factor > 1) {
    factor = 1;
    reason = "Semaine allégée : elle le reste, même si tout va bien.";
  }
  return { week, factor, reason };
}

/** Lit, dans les sorties et les données santé importées, ce que dit la montre avant une semaine du plan. */
export async function bodySignals(week: number, today = parisToday()): Promise<BodySignals> {
  // Avant la semaine, on regarde les jours déjà passés : des jours à venir
  // feraient baisser les moyennes à tort.
  const tomorrow = addDays(today, 1);
  const monday = PLAN_WEEKS[week - 1].monday < tomorrow ? PLAN_WEEKS[week - 1].monday : tomorrow;
  const [runs, wellness] = await Promise.all([
    query<{ meters: string | number | null; count: string | number }>(
      `select sum(distance_meters) as meters, count(*) as count from activities
        where sport_type = any($1::text[]) and (start_date at time zone 'Europe/Paris')::date between $2 and $3`,
      [[...RUN_TYPES], addDays(monday, -28), addDays(monday, -1)],
    ),
    listWellness(addDays(monday, -35), addDays(monday, -1)),
  ]);
  const count = Number(runs[0]?.count ?? 0);
  const form = formOf(wellness);
  const lastWeek = wellness.filter((d) => d.day >= addDays(monday, -7));
  const before = wellness.filter((d) => d.day < addDays(monday, -7));
  const avg = (list: (number | null)[]) => {
    const values = list.filter((v): v is number => v !== null);
    return values.length ? { mean: values.reduce((a, b) => a + b, 0) / values.length, n: values.length } : null;
  };
  const hrvNow = avg(lastWeek.map((d) => d.hrv));
  const hrvBase = avg(before.map((d) => d.hrv));
  const restNow = avg(lastWeek.map((d) => d.restingHr));
  const restBase = avg(before.map((d) => d.restingHr));
  const enough = (now: { n: number } | null, base: { n: number } | null) => now !== null && base !== null && now.n >= 4 && base.n >= 7;
  return {
    recentKm: count > 0 ? Number(runs[0].meters ?? 0) / 1000 / 4 : null,
    // Une fraîcheur de plus de 3 jours ne dit plus rien de la semaine.
    tsb: form && form.day >= addDays(monday, -3) ? form.tsb : null,
    hrvDrop: enough(hrvNow, hrvBase) && hrvNow!.mean < 0.9 * hrvBase!.mean,
    restingRise: enough(restNow, restBase) && restNow!.mean >= restBase!.mean + 5,
  };
}

export async function listAdjustments(): Promise<Map<number, Adjustment>> {
  const rows = await query<{ week: number; factor: string | number; reason: string }>(`select week, factor, reason from plan_adjustments`);
  return new Map(rows.map((r) => [r.week, { week: r.week, factor: Number(r.factor), reason: r.reason }]));
}

/**
 * Ajustement de la semaine en cours. Il suit la semaine précédente tant
 * qu'aucune séance de la semaine n'est faite (le temps de noter les
 * dernières séances), puis il est figé.
 */
export async function ensureAdjustment(week: number, sessions: PlanSession[]): Promise<Adjustment> {
  const known = (await listAdjustments()).get(week);
  const started = sessions.some((s) => s.week === week && s.status === "done");
  if (known && started) return known;
  const decided = decideAdjustment(week, sessions.filter((s) => s.week === week - 1), await bodySignals(week).catch(() => NO_SIGNALS));
  if (known && known.factor === decided.factor && known.reason === decided.reason) return known;
  await query(
    `insert into plan_adjustments (week, factor, reason) values ($1, $2, $3)
     on conflict (week) do update set factor = excluded.factor, reason = excluded.reason, decided_at = now()`,
    [decided.week, decided.factor, decided.reason],
  );
  return decided;
}

export type RenfoLevel = { level: number; reason: string | null };

/**
 * Niveau du prochain renfo, rejoué depuis les renfos faits, dans l'ordre :
 * un renfo ressenti « bien » ou « facile » (4-5) fait monter d'un cran, un
 * renfo « dur » ou « très dur » (1-2) fait redescendre.
 */
export function renfoLevel(sessions: PlanSession[]): RenfoLevel {
  const done = sessions
    .filter((s) => s.kind === "renfo" && s.status === "done" && s.feeling !== null)
    .sort((a, b) => (a.doneAt?.getTime() ?? 0) - (b.doneAt?.getTime() ?? 0));
  let level = 1;
  let reason: string | null = null;
  for (const s of done) {
    if (s.feeling! >= 4 && level < RENFO_LEVELS) {
      level += 1;
      reason = "Le dernier renfo est passé facilement : un cran au-dessus.";
    } else if (s.feeling! <= 2 && level > 1) {
      level -= 1;
      reason = "Le dernier renfo était dur : un cran en dessous.";
    } else if (s.feeling! >= 4) {
      reason = "Niveau maximum : pour corser encore, un sac à dos chargé (3-5 kg) sur squats, fentes et montées.";
    }
  }
  return { level, reason };
}

/**
 * Ce que l'ajustement allonge ou raccourcit : le footing du samedi (en
 * première position, quelle que soit sa variante) et la sortie longue.
 * Les séances de qualité, le club, le semi et la course ne bougent pas.
 */
function adjustable(session: Pick<PlanSession, "position" | "title" | "kind" | "week">): boolean {
  return session.kind === "course" && (session.title === "Sortie longue" || (session.position === 0 && session.week < PLAN_WEEKS.length));
}

function roundMinutes(seconds: number): number {
  return Math.max(5, Math.round(seconds / 300) * 5);
}

function minutesLabel(total: number, unit = "′"): string {
  if (total < 60) return `${total}${unit}`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

/** « 45′ », « 1 h 20 », « 2 h » → minutes ; null si ce n'est pas une durée. */
function blockMinutes(duration: string): number | null {
  const h = duration.match(/^(\d+)\s*h(?:\s*(\d+))?$/);
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0);
  const m = duration.match(/^(\d+)\s*′$/);
  return m ? Number(m[1]) : null;
}

/**
 * La séance telle qu'à faire, ajustement compris : la différence de durée
 * va au plus long bloc (l'endurance), les autres (échauffement, gammes,
 * passages à allure…) restent tels quels.
 */
export function withAdjustment(session: PlanSession, factor: number | undefined): PlanSession & { adjusted: boolean } {
  if (!factor || factor === 1 || session.status !== "todo" || !adjustable(session)) return { ...session, adjusted: false };
  const before = Math.round(session.targetSeconds / 60);
  const total = roundMinutes(session.targetSeconds * factor);
  const lengths = session.blocks.map((b) => blockMinutes(b.duration) ?? 0);
  const main = lengths.indexOf(Math.max(...lengths));
  const [first, ...rest] = session.summary.split(" · ");
  const leadsWithDuration = /^\d+\s*(min|h)/.test(first);
  return {
    ...session,
    adjusted: true,
    targetSeconds: total * 60,
    targetMeters: session.targetMeters ? Math.round((session.targetMeters * factor) / 100) * 100 : null,
    summary: leadsWithDuration ? [minutesLabel(total, " min"), ...rest].join(" · ") : session.summary,
    blocks: session.blocks.map((b, i) => (i === main ? { ...b, duration: minutesLabel(Math.max(5, lengths[i] + total - before)) } : b)),
  };
}
