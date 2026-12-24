/**
 * Vérifie la couche données contre un vrai Postgres, en mémoire (PGlite).
 * Le schéma et les requêtes exécutés ici sont exactement ceux de production :
 * seul le pilote change, via `setQueryRunner`.
 *
 *   npm test
 */

import assert from "node:assert/strict";

import { PGlite } from "@electric-sql/pglite";

import { addCatalog, deleteCatalog, listCatalog, renameCatalog } from "../lib/catalog";
import {
  completePlanSession,
  currentWeek,
  daysToRace,
  decideAdjustment,
  inWeekOrder,
  renfoLevel,
  ensureAdjustment,
  ensurePlan,
  getPlanSession,
  listAdjustments,
  listPlanSessions,
  garminRunsFor,
  type PlanReport,
  parsePlanReport,
  planWeekOf,
  setPlanStatus,
  weekProgress,
  withAdjustment,
} from "../lib/plan";
import { planKindOf, removeDuplicateActivities, saveActivities } from "../lib/activities";
import { elevationGain, fromIntervals, syncIntervals } from "../lib/intervals";
import { planExerciseLinks } from "../lib/plan-exercises";
import { getWatchEntry, removeFromWatch, sendToWatch } from "../lib/plan-watch";
import { workoutText } from "../lib/watch";
import { ADVICE, AISLES, MEAL_TYPES, RECIPES, STARTER_WEEK, dayAdvice, quantity, recipe, shoppingList, type DayKind } from "../lib/nutrition";
import { addShoppingRecipes, addStarterWeek, clearShopping, listCheckedItems, listShoppingRecipes, removeShoppingRecipe, toggleCheckedItem } from "../lib/shopping";
import { weekVolumes } from "../lib/volume";
import { activeDays, formOf, freshnessText, mondayOf, paceGroups, planTotals, recoveryOf, weeklyVolume } from "../lib/stats";
import { fromIntervalsWellness, getWellnessReport, listWellness, saveWellness } from "../lib/wellness";
import { bodySignals } from "../lib/plan";
import { bestSpeeds, estimateVma, runsToAnalyse, saveBestSpeeds, vmaFromRuns } from "../lib/vma";
import { glossaryFor } from "../lib/plan-glossary";
import { CLUB_TITLE, PLAN_WEEKS, RACE, THURSDAY_RUN_TITLE, plannedDate, gammesLoop, plannedSessions, renfoCircuits, renfoCoachNote } from "../lib/plan-data";
import { ensureSchema, isSchemaReady, query, runMigrations, setQueryRunner } from "../lib/db";
import {
  MAX_FAILURES,
  clearFailures,
  lockedMinutes,
  recordFailure,
} from "../lib/throttle";
import { newToken, safeEquals, verifyToken } from "../lib/session";
import {
  createExercise,
  countInactiveExercises,
  deleteExercise,
  exerciseUsage,
  setExerciseActive,
  getExercise,
  listExercises,
  parseExerciseForm,
  updateExercise,
} from "../lib/exercises";
import {
  createProgram,
  deleteProgram,
  duplicateProgram,
  getProgram,
  listPrograms,
  parseProgramPayload,
  totalSeconds,
  sessionSteps,
  updateProgram,
} from "../lib/programs";
import { currentStreak, dailyTotals, getWorkout, listWorkouts, recordWorkout, reviewWorkout, weeklyTotals } from "../lib/workouts";
import { BACK, FRONT, bestView } from "../lib/anatomy";
import { MUSCLES } from "../lib/muscles";
import { exportData, importData, parseBackup } from "../lib/backup";
import { deleteWeight, kilosLabel, listWeights, parseKilos, saveWeight } from "../lib/weights";
import { DEFAULT_SETTINGS, getSettings, saveSetting, validSetting } from "../lib/settings";
import { bibDate, sinceLabel } from "../lib/dates";
import { formatClock, formatLength, parseDuration } from "../lib/duration";
import { normalizeMuscles } from "../lib/muscles";
import {
  allCues,
  cuesBetween,
  elapsed,
  newClock,
  pause,
  play,
  seek,
  stateAt,
  stepStartMs,
} from "../lib/session-engine";
import { beatsUntil, clampBpm } from "../lib/metronome";

const checks: string[] = [];

function ok(label: string) {
  checks.push(label);
}

async function main() {
  const pg = new PGlite();
  setQueryRunner(async (text, params = []) => {
    const result = await pg.query(text, params as unknown[]);
    return result.rows as never[];
  });

  assert.equal(await isSchemaReady(), false);
  ok("une base vide est détectée comme non initialisée");

  await runMigrations();
  assert.equal(await isSchemaReady(), true);
  ok("le schéma s'applique depuis l'application");

  await runMigrations();
  ok("le schéma est idempotent");

  // Une base restée à une version antérieure : il lui manque les derniers ajouts.
  await query(`drop table shopping_checked`);
  await query(`alter table activities drop column best_speeds`);
  assert.equal(await isSchemaReady(), false);
  await ensureSchema();
  assert.equal(await isSchemaReady(), true);
  ok("une base en retard est détectée et mise à jour d'elle-même");

  await exercisesAndPrograms();
  await workouts();
  await trainingPlan();
  await watchWorkouts();
  await statsAndWellness();
  await planRebuild();
  await nutrition();
  await settingsAndBackup();
  await weights();
  pureLogic();

  // Freinage de la connexion.
  for (let i = 0; i < MAX_FAILURES - 1; i += 1) await recordFailure("1.2.3.4");
  assert.equal(await lockedMinutes("1.2.3.4"), 0);
  await recordFailure("1.2.3.4");
  assert.ok((await lockedMinutes("1.2.3.4")) > 0);
  assert.equal(await lockedMinutes("5.6.7.8"), 0);
  ok("la connexion se bloque au-delà de 5 échecs, par adresse");

  await clearFailures("1.2.3.4");
  assert.equal(await lockedMinutes("1.2.3.4"), 0);
  ok("une connexion réussie efface les échecs");

  // Session.
  process.env.AUTH_SECRET = "secret-de-test";
  const token = await newToken();
  assert.equal(await verifyToken(token), true);
  assert.equal(await verifyToken(`${token}x`), false);
  assert.equal(await verifyToken(undefined), false);
  assert.equal(safeEquals("abc", "abd"), false);
  ok("le jeton de session se vérifie et refuse une signature altérée");

  for (const label of checks) console.log(`✓ ${label}`);
  console.log(`\n${checks.length} vérifications passées.`);
}

function form(entries: [string, string][]): FormData {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
}

async function exercisesAndPrograms() {
  const parsed = parseExerciseForm(
    form([
      ["name", "  Squat contre le mur "],
      ["category", "Musculaire"],
      ["description", ""],
      ["muscles", "quadriceps"],
      ["muscles", "inconnu"],
      ["muscles", "fessiers"],
    ]),
  );
  assert.ok("input" in parsed);
  assert.equal(parsed.input.name, "Squat contre le mur");
  assert.equal(parsed.input.description, null);
  assert.deepEqual(parsed.input.muscles, ["fessiers", "quadriceps"]);
  ok("le formulaire d'exercice nettoie la saisie et ne garde que les muscles connus");

  assert.ok("error" in parseExerciseForm(form([["name", "X"], ["category", "Musculaire"], ["imageUrl", "http://x"]])));
  assert.ok("error" in parseExerciseForm(form([["name", " "], ["category", "Musculaire"]])));
  ok("un exercice sans nom, ou avec une image non https, est refusé");

  const withImage = parseExerciseForm(form([["name", "Planche"], ["category", "Musculaire"], ["imageUrl", "data:image/jpeg;base64,/9j/4AAQ=="], ["equipment", "Banc"]]));
  assert.ok("input" in withImage);
  assert.equal(withImage.input.imageUrl, "data:image/jpeg;base64,/9j/4AAQ==");
  assert.equal(withImage.input.equipment, "Banc");
  assert.ok("error" in parseExerciseForm(form([["name", "X"], ["category", "Musculaire"], ["imageUrl", "data:text/html;base64,PHA+"]])));
  ok("une photo réduite est acceptée en data URL");

  const squat = await createExercise(parsed.input);
  const plank = await createExercise({
    name: "Gainage",
    description: "Sur les avant-bras, dos droit.",
    imageUrl: null,
    category: "Musculaire",
    equipment: "Tapis",
    muscles: ["abdominaux"],
  });
  assert.equal((await listExercises()).length, 2);
  assert.ok(await updateExercise(plank, { ...(await getExercise(plank))!, name: "Planche" }));
  assert.equal((await getExercise(plank))?.name, "Planche");
  ok("un exercice se crée, se liste et se modifie");

  const program = parseProgramPayload(
    JSON.stringify({
      name: " Kiné genou ",
      category: "Kiné",
      prepSeconds: 5,
      sound: "bip",
      steps: [
        { kind: "warmup", durationSeconds: 30 },
        { kind: "exercise", exerciseId: squat, label: "jambe gauche", durationSeconds: 45, loopGroup: 1, loopRounds: 3 },
        { kind: "rest", durationSeconds: 15, loopGroup: 1, loopRounds: 3 },
        { kind: "exercise", exerciseId: plank, reps: 10, durationSeconds: 1, loopGroup: 1, loopRounds: 3 },
      ],
    }),
  );
  assert.ok("input" in program);
  assert.equal(program.input.name, "Kiné genou");
  assert.equal(program.input.steps[0].label, null);
  // Une étape en répétitions a une durée estimée, à 3 s la répétition.
  assert.deepEqual(program.input.steps.map((step) => step.durationSeconds), [30, 45, 15, 30]);
  assert.deepEqual(program.input.steps.map((step) => step.reps), [null, null, null, 10]);
  ok("l'éditeur envoie la séance, ses options et ses étapes typées, en temps ou en répétitions");

  const bad = parseProgramPayload({ name: "X", steps: [{ kind: "rest", durationSeconds: 0 }] });
  assert.ok("error" in bad && bad.error.startsWith("Étape 1"));
  assert.ok("error" in parseProgramPayload({ name: "X", steps: [] }));
  assert.ok("error" in parseProgramPayload({ name: "X", steps: [{ kind: "rest", durationSeconds: 10, loopGroup: 1, loopRounds: 50 }] }));
  // Une boucle coupée en deux par une étape hors boucle est refusée.
  assert.ok("error" in parseProgramPayload({ name: "X", steps: [
    { kind: "rest", durationSeconds: 10, loopGroup: 1, loopRounds: 2 },
    { kind: "rest", durationSeconds: 10 },
    { kind: "rest", durationSeconds: 10, loopGroup: 1, loopRounds: 2 },
  ] }));
  assert.ok("error" in parseProgramPayload({ name: "X", steps: [{ kind: "exercise", durationSeconds: 10 }] }));
  assert.ok("error" in parseProgramPayload("pas du json"));
  ok("une durée nulle, un exercice manquant ou des options hors bornes sont refusés");

  assert.equal(totalSeconds(program.input.steps), 30 + (45 + 15 + 30) * 3);
  const loopy = (n: number, loopGroup: number | null, loopRounds = 1) => ({ n, durationSeconds: 1, loopGroup, loopRounds });
  assert.deepEqual(
    sessionSteps([loopy(1, null), loopy(2, 1, 2), loopy(3, 1, 2), loopy(4, null), loopy(5, 2, 3)]).map((s) => s.n),
    [1, 2, 3, 2, 3, 4, 5, 5, 5],
  );
  ok("une séance déroule chaque boucle autant de fois que demandé, le reste une seule fois");

  const id = await createProgram(program.input);
  let saved = await getProgram(id);
  assert.deepEqual(saved?.steps.map((step) => step.name), [
    "Échauffement",
    "Squat contre le mur — jambe gauche",
    "Récup",
    "Planche",
  ]);
  assert.deepEqual(saved?.steps[1].muscles, ["fessiers", "quadriceps"]);
  assert.deepEqual(saved?.steps.map((step) => step.kind), ["warmup", "exercise", "rest", "exercise"]);
  assert.deepEqual(saved?.steps.map((step) => step.loopGroup), [null, 1, 1, 1]);
  assert.deepEqual(saved?.steps.map((step) => step.loopRounds), [1, 3, 3, 3]);
  assert.equal(saved?.steps[3].reps, 10);
  assert.equal(saved?.prepSeconds, 5);
  assert.equal(saved?.sound, "bip");
  assert.equal(saved?.category, "Kiné");
  ok("une séance se relit avec ses étapes dans l'ordre, boucles, répétitions, options, noms et muscles compris");

  await updateProgram(id, { ...program.input, steps: program.input.steps.slice(1) });
  saved = await getProgram(id);
  assert.equal(saved?.steps.length, 3);
  assert.equal(saved?.steps[0].name, "Squat contre le mur — jambe gauche");
  ok("modifier un programme remplace ses étapes");

  const summary = (await listPrograms()).find((p) => p.id === id);
  assert.equal(summary?.stepCount, 3);
  assert.equal(summary?.totalSeconds, (45 + 15 + 30) * 3);
  ok("la liste des séances donne le nombre d'étapes et la durée totale, boucles comprises");

  const copy = await duplicateProgram(id);
  assert.ok(copy);
  assert.equal((await getProgram(copy))?.name, "Kiné genou (copie)");
  assert.equal((await getProgram(copy))?.steps.length, 3);
  ok("un programme se duplique");

  assert.deepEqual(await exerciseUsage(plank), ["Kiné genou", "Kiné genou (copie)"]);
  assert.equal(await deleteExercise(plank), false);
  assert.ok(await getExercise(plank));
  await setExerciseActive(plank, false);
  assert.deepEqual((await listExercises()).map((e) => e.name), ["Squat contre le mur"]);
  assert.equal((await listExercises({ inactive: true })).length, 2);
  assert.equal(await countInactiveExercises(), 1);
  assert.equal((await getProgram(id))?.steps[2].name, "Planche");
  await setExerciseActive(plank, true);
  const spare = await createExercise({ ...parsed.input, name: "Inutilisé" });
  assert.equal(await deleteExercise(spare), true);
  assert.equal(await getExercise(spare), null);
  ok("un exercice utilisé ne se supprime pas mais se désactive ; inutilisé, il se supprime");

  // Listes gérables : catégories, matériel.
  assert.ok((await listCatalog("equipment")).some((e) => e.name === "Tapis" && e.uses === 1));
  assert.ok("error" in (await deleteCatalog("equipment", "Tapis")));
  assert.ok("ok" in (await addCatalog("equipment", "  Kettlebell ")));
  assert.ok("error" in (await addCatalog("equipment", "Kettlebell")));
  assert.ok("ok" in (await renameCatalog("equipment", "Tapis", "Tapis de sol")));
  assert.equal((await getExercise(plank))?.equipment, "Tapis de sol");
  assert.ok("error" in (await renameCatalog("equipment", "Tapis de sol", "Kettlebell")));
  assert.ok("ok" in (await deleteCatalog("equipment", "Kettlebell")));
  assert.ok("ok" in (await renameCatalog("program_category", "Kiné", "Rééduc")));
  assert.equal((await getProgram(id))?.category, "Rééduc");
  ok("une liste s'enrichit, se renomme sur toutes les fiches, et ne perd que ce qui ne sert plus");

  // Reprise des étapes antérieures au type : « Repos » devient un repos, un
  // exercice supprimé reste un exercice.
  await query(`insert into program_steps (program_id, position, label, duration_seconds) values ($1, 9, 'Repos', 15)`, [id]);
  await query(`insert into program_steps (program_id, position, label, duration_seconds) values ($1, 10, 'Planche', 15)`, [id]);
  await runMigrations();
  const kinds = await query<{ label: string; kind: string }>(`select label, kind from program_steps where program_id = $1 order by position`, [id]);
  assert.deepEqual(kinds.map((k) => k.kind), ["exercise", "rest", "exercise", "rest", "exercise"]);
  await query(`delete from program_steps where program_id = $1 and position >= 9`, [id]);

  // Les anciens tours d'un programme deviennent une boucle de toutes ses étapes.
  const legacy = await createProgram({ name: "Ancien", category: null, notes: null, prepSeconds: 0, sound: "gong", steps: [
    { kind: "rest", exerciseId: null, label: null, durationSeconds: 10, reps: null, loopGroup: null, loopRounds: 1 },
    { kind: "rest", exerciseId: null, label: null, durationSeconds: 20, reps: null, loopGroup: null, loopRounds: 1 },
  ] });
  await query(`update programs set rounds = 4 where id = $1`, [legacy]);
  await runMigrations();
  await runMigrations();
  assert.deepEqual((await getProgram(legacy))?.steps.map((s) => [s.loopGroup, s.loopRounds]), [[1, 4], [1, 4]]);
  assert.equal((await query<{ rounds: number }>(`select rounds from programs where id = $1`, [legacy]))[0].rounds, 1);
  await deleteProgram(legacy);
  ok("les tours d'un ancien programme deviennent une boucle, une seule fois");
  ok("les anciennes étapes « Repos » sont reprises en repos, sans toucher aux exercices supprimés");

  await deleteProgram(copy);
  assert.equal(await getProgram(copy), null);
  assert.equal((await query(`select 1 from program_steps where program_id = $1`, [copy])).length, 0);
  ok("supprimer un programme emporte ses étapes");
}

async function workouts() {
  const [program] = await listPrograms();
  // Mercredi 7 octobre 2026, 10 h à Paris ; la semaine commence lundi 5.
  const now = new Date("2026-10-07T08:00:00Z");

  await recordWorkout({ programId: program.id, programName: program.name, startedAt: new Date("2026-10-06T17:00:00Z"), durationSeconds: 600, completed: true });
  // Dimanche 4 octobre, 23 h 30 à Paris : semaine précédente.
  await recordWorkout({ programId: null, programName: "Course", startedAt: new Date("2026-10-04T21:30:00Z"), durationSeconds: 1800, completed: true });
  // Lundi 5 octobre, 0 h 30 à Paris, soit dimanche 22 h 30 UTC : semaine en cours.
  await recordWorkout({ programId: program.id, programName: program.name, startedAt: new Date("2026-10-04T22:30:00Z"), durationSeconds: 120, completed: false });

  const totals = await weeklyTotals(3, now);
  assert.deepEqual(totals, [
    { week: "2026-10-05", seconds: 720, sessions: 2 },
    { week: "2026-09-28", seconds: 1800, sessions: 1 },
    { week: "2026-09-21", seconds: 0, sessions: 0 },
  ]);
  ok("les totaux par semaine suivent l'heure de Paris et montrent les semaines vides");

  const daily = await dailyTotals(now);
  assert.equal(daily.length, 7);
  assert.equal(daily[0].day, "2026-10-05");
  assert.deepEqual(daily.map((d) => d.seconds), [120, 600, 0, 0, 0, 0, 0]);
  ok("les totaux par jour couvrent la semaine en cours, du lundi au dimanche, heure de Paris");

  const list = await listWorkouts();
  assert.equal(list[0].programName, program.name);
  assert.equal(list[0].durationSeconds, 600);
  assert.equal(list.at(-1)?.programName, "Course");
  ok("l'historique liste les séances de la plus récente à la plus ancienne");

  const reviewed = await recordWorkout({ programId: program.id, programName: program.name, startedAt: new Date("2026-10-07T06:00:00Z"), durationSeconds: 300, completed: false, stepsDone: 3, stepsTotal: 8 });
  assert.ok(await reviewWorkout(reviewed, 4, "Genou un peu raide"));
  const detail = await getWorkout(reviewed);
  assert.equal(detail?.feeling, 4);
  assert.equal(detail?.note, "Genou un peu raide");
  assert.equal(detail?.stepsDone, 3);
  assert.equal(detail?.stepsTotal, 8);
  await assert.rejects(reviewWorkout(reviewed, 9, null));
  ok("le bilan garde ressenti, note et étapes faites ; un ressenti hors de 1 à 5 est refusé");

  // Séances les 4, 5, 6 et 7 octobre (heure de Paris) : série de 4 jours le
  // 7, encore de 4 le 8 tant que rien n'est fait, rompue le 10.
  assert.equal(await currentStreak(now), 4);
  assert.equal(await currentStreak(new Date("2026-10-08T10:00:00Z")), 4);
  assert.equal(await currentStreak(new Date("2026-10-10T10:00:00Z")), 0);
  ok("la série compte les jours consécutifs d'entraînement, jusqu'à hier si rien n'est fait aujourd'hui");

  await deleteProgram(program.id);
  assert.ok((await listWorkouts()).every((w) => w.programName));
  ok("supprimer un programme garde l'historique lisible");
}

async function weights() {
  assert.deepEqual(await listWeights(), []);
  await saveWeight("2026-12-20", 70000);
  assert.deepEqual(["82,8", "82.8", "82,8 kg", "83", "82,85", "8", "abc", "400"].map(parseKilos), [82800, 82800, 82800, 83000, 82850, null, null, null]);
  assert.deepEqual([82800, 83000, 82850].map(kilosLabel), ["82,8", "83", "82,85"]);
  await saveWeight("2026-12-27", 82300);
  await saveWeight("2026-12-27", 82100);
  assert.deepEqual((await listWeights()).map((w) => w.grams), [70000, 82100]);
  await deleteWeight("2026-12-20");
  assert.deepEqual((await listWeights()).map((w) => w.day), ["2026-12-27"]);
  const backup = JSON.parse(JSON.stringify(await exportData()));
  assert.equal(backup.data.weights.length, 1);
  ok("le poids s'enregistre en grammes, un par jour, et se supprime");
}

async function settingsAndBackup() {
  assert.deepEqual(await getSettings(), DEFAULT_SETTINGS);
  await saveSetting("voice", false);
  await saveSetting("signalSound", "cloche");
  await saveSetting("voice", false);
  const settings = await getSettings();
  assert.equal(settings.voice, false);
  assert.equal(settings.signalSound, "cloche");
  assert.equal(settings.signal, true);
  assert.equal(validSetting("signalSound", "klaxon"), null);
  assert.equal(validSetting("voice", "oui"), null);
  ok("les réglages gardent leurs valeurs par défaut et n'enregistrent que des valeurs valides");

  const ex = await createExercise({ name: "Gainage latéral", description: null, imageUrl: null, category: "Musculaire", equipment: null, muscles: ["obliques"] });
  const prog = await createProgram({ name: "Sauvegarde", category: "Renfo", notes: null, prepSeconds: 5, sound: "bip", steps: [{ kind: "exercise", exerciseId: ex, label: null, durationSeconds: 36, reps: 12, loopGroup: 1, loopRounds: 2 }, { kind: "rest", exerciseId: null, label: null, durationSeconds: 10, reps: null, loopGroup: 1, loopRounds: 2 }] });
  await recordWorkout({ programId: prog, programName: "Sauvegarde", startedAt: new Date("2026-10-08T07:00:00Z"), durationSeconds: 80, completed: true });

  const backup = JSON.parse(JSON.stringify(await exportData()));
  const counts = { exercises: backup.data.exercises.length, programs: backup.data.programs.length, workouts: backup.data.workout_sessions.length };
  await query(`delete from exercises`);
  await saveSetting("voice", true);

  const parsed = parseBackup(JSON.stringify(backup));
  assert.ok("backup" in parsed);
  assert.deepEqual(await importData(parsed.backup), counts);
  const restored = await getProgram(prog);
  assert.deepEqual(restored?.steps.map((s) => s.loopRounds), [2, 2]);
  assert.equal(restored?.steps[0].reps, 12);
  assert.ok((await listCatalog("equipment")).some((e) => e.name === "Tapis de sol"));
  assert.deepEqual(restored?.steps.map((s) => s.name), ["Gainage latéral", "Récup"]);
  assert.deepEqual(restored?.steps[0].muscles, ["obliques"]);
  assert.equal((await getSettings()).voice, false);
  assert.equal((await listWorkouts()).length, counts.workouts);
  ok("un export se restaure à l'identique : exercices, programmes, étapes, séances et réglages");

  // Fichier ancien, sans les colonnes ajoutées depuis : valeurs par défaut.
  delete backup.data.programs[0].rounds;
  delete backup.data.program_steps[0].kind;
  delete backup.data.program_steps[0].loop_group;
  delete backup.data.exercises[0].active;
  delete backup.data.catalog;
  const old = parseBackup(JSON.stringify(backup));
  assert.ok("backup" in old);
  await importData(old.backup);
  assert.ok((await listExercises()).length > 0);
  assert.ok((await listCatalog("exercise_category")).some((e) => e.name === "Musculaire"));
  assert.ok("error" in parseBackup("{}"));
  assert.ok("error" in parseBackup("pas du json"));
  assert.ok("error" in parseBackup(JSON.stringify({ ...backup, version: 99 })));
  ok("un export plus ancien se restaure avec les valeurs par défaut ; un fichier étranger est refusé");
}

async function trainingPlan() {
  const planned = plannedSessions();
  assert.equal(PLAN_WEEKS.length, 15);
  assert.equal(PLAN_WEEKS[0].monday, "2026-12-07");
  assert.equal(PLAN_WEEKS[14].monday, "2027-03-15");
  // Club le jeudi, sauf vacances scolaires zone B (Noël, hiver) et semaine de course.
  assert.deepEqual(PLAN_WEEKS.filter((w) => !w.club).map((w) => w.week), [3, 4, 12, 13, 15]);
  // Les km prévus d'une semaine sont la somme de ses séances de course.
  for (const w of PLAN_WEEKS) {
    const runs = planned.filter((s) => s.week === w.week && s.kind === "course");
    assert.equal(w.km, Math.round(runs.reduce((sum, s) => sum + (s.targetMeters ?? 0), 0) / 1000), `semaine ${w.week}`);
  }
  assert.equal(PLAN_WEEKS[0].km - PLAN_WEEKS[0].baseKm, 7); // test VMA au club
  assert.equal(planned.length, 14 * 5 + 4 + 10 + 3);
  // Semaines sans club ni allégement (vacances) : un fractionné VMA en autonomie le jeudi.
  assert.deepEqual(planned.filter((s) => s.title === THURSDAY_RUN_TITLE).map((s) => [s.week, plannedDate(s)]), [[3, "2026-12-24"], [4, "2026-12-31"], [12, "2027-02-25"]]);
  for (const s of planned.filter((x) => x.title === THURSDAY_RUN_TITLE)) {
    assert.equal(s.blocks.reduce((n, bl) => n + Number(bl.duration.replace("′", "")), 0) * 60, s.targetSeconds, `durée du jeudi S${s.week}`);
    assert.ok(s.blocks.some((bl) => /^\d+ × \d+ (s|min) vers \d:\d\d \/km, récup/.test(bl.detail)), `fractionné du jeudi S${s.week}`);
  }
  assert.match(workoutText(planned.find((x) => x.title === THURSDAY_RUN_TITLE)!.blocks), /30\/30 · série 1 8x\n- Effort 30s 3:45-3:35\/km Pace\n- Récup 30s/);
  // Pas de semaine allégée aux fêtes : une toutes les 4-5 semaines (S5, S9), puis l'affûtage.
  assert.deepEqual(PLAN_WEEKS.filter((w) => w.light).map((w) => w.week), [5, 9, 15]);
  // Un plan varié : footings et sorties longues ne se répètent pas d'une semaine à l'autre.
  for (const w of PLAN_WEEKS.slice(1, -2)) {
    const at = (week: number, pick: (s: (typeof planned)[number]) => boolean) => planned.find((s) => s.week === week && pick(s))?.summary.replace(/^[^·]+· /, "");
    const footingOf = (s: (typeof planned)[number]) => s.position === 0;
    const longOf = (s: (typeof planned)[number]) => s.title === "Sortie longue";
    assert.notEqual(at(w.week, footingOf), at(w.week - 1, footingOf), `footing identique en semaines ${w.week - 1} et ${w.week}`);
    if (at(w.week, longOf) && at(w.week - 1, longOf)) assert.notEqual(at(w.week, longOf), at(w.week - 1, longOf), `sortie longue identique en semaines ${w.week - 1} et ${w.week}`);
  }
  // Volume : jamais plus de 20 % au-dessus de la dernière semaine pleine (hors semaine 1, semi et course).
  let lastFull = PLAN_WEEKS[0].km;
  for (const w of PLAN_WEEKS.slice(1, -2)) {
    if (w.light || w.phase === "Affûtage") continue;
    assert.ok(w.km <= lastFull * 1.2 + 1, `semaine ${w.week} : ${w.km} km après ${lastFull}`);
    lastFull = w.km;
  }
  const clubWeek1 = planned.filter((s) => s.week === 1);
  assert.equal(clubWeek1.at(-1)!.title, CLUB_TITLE);
  assert.deepEqual(inWeekOrder(clubWeek1).map((s) => s.title)[2], CLUB_TITLE);
  assert.ok(!planned.some((s) => s.week === 3 && s.title === CLUB_TITLE));
  // La semaine type : lundi renfo A, mardi qualité, mercredi renfo B, jeudi club, samedi footing, dimanche sortie longue.
  assert.deepEqual(inWeekOrder(clubWeek1).map((s) => [plannedDate(s), s.title.split(" ·")[0]]), [
    ["2026-12-07", "Renfo A"],
    ["2026-12-08", "Côtes courtes"],
    ["2026-12-10", CLUB_TITLE],
    ["2026-12-11", "Renfo B"],
    ["2026-12-12", "Footing en endurance"],
    ["2026-12-13", "Sortie longue"],
  ]);
  assert.equal(plannedDate(planned.find((s) => s.title === "Semi d'Orvault")!), "2027-03-14");
  // Semaine 1 : test VMA au club le jeudi, renfo B décalé au vendredi.
  assert.match(clubWeek1.find((s) => s.title === CLUB_TITLE)!.summary, /test VMA/);
  assert.equal(plannedDate(planned.filter((s) => s.week === 2).find((s) => s.title.startsWith("Renfo B"))!), "2026-12-16");
  assert.equal(plannedDate(planned.find((s) => s.title.startsWith("EcoTrail"))!), RACE.date);
  for (const w of PLAN_WEEKS) {
    const dates = planned.filter((s) => s.week === w.week).map(plannedDate);
    assert.equal(new Set(dates).size, dates.length, `deux séances le même jour en semaine ${w.week}`);
  }
  assert.ok(planned.some((s) => s.week === 14 && s.title === "Semi d'Orvault"));
  assert.ok(planned.some((s) => s.week === 15 && s.targetMeters === 45000));
  ok("le plan compte 15 semaines, du 7 décembre à la course, semi d'Orvault et séances club du jeudi compris");

  const sessions = await listPlanSessions();
  assert.equal(sessions.length, planned.length);
  await ensurePlan();
  assert.equal((await listPlanSessions()).length, planned.length);
  ok("le plan s'enregistre à la première visite, une seule fois");

  const first = sessions[0];
  const parsed = parsePlanReport(form([["duration", "1:24"], ["km", "11,8"], ["climb", "110"], ["feeling", "4"], ["note", " Mollet dur "]]));
  assert.ok("report" in parsed);
  assert.deepEqual(parsed.report, { actualSeconds: 5040, actualMeters: 11800, actualClimb: 110, feeling: 4, note: "Mollet dur", activityId: null });
  const short = parsePlanReport(form([["duration", "45"]]));
  assert.ok("report" in short && short.report.actualSeconds === 2700);
  assert.ok("error" in parsePlanReport(form([["duration", "une heure"]])));
  assert.ok("error" in parsePlanReport(form([["feeling", "9"]])));
  ok("la saisie d'une séance lit 1:24, 45 min, 11,8 km et refuse l'illisible");

  await completePlanSession(first.id, parsed.report);
  let again = await getPlanSession(first.id);
  assert.equal(again?.status, "done");
  assert.equal(again?.actualMeters, 11800);
  const progress = weekProgress(await listPlanSessions());
  assert.equal(progress[0].done, 1);
  assert.equal(progress[0].metersDone, 11800);
  await setPlanStatus(first.id, "skipped");
  again = await getPlanSession(first.id);
  assert.equal(again?.status, "skipped");
  assert.equal(again?.actualMeters, null);
  await setPlanStatus(first.id, "todo");
  ok("une séance se coche avec le réalisé, se marque non faite ou se remet à faire");

  assert.equal(currentWeek("2026-11-09"), 1);
  assert.equal(currentWeek("2026-12-13"), 1);
  assert.equal(currentWeek("2026-12-14"), 2);
  assert.equal(currentWeek("2027-03-20"), 15);
  assert.equal(currentWeek("2027-05-01"), 15);
  assert.equal(daysToRace("2026-11-30", "2027-03-20"), 110);
  ok("la semaine en cours et le compte à rebours suivent le calendrier");

  const fartlek = planned.find((x) => x.title === "Fartlek léger")!;
  const words = glossaryFor([fartlek.title, fartlek.summary, ...fartlek.blocks.flatMap((b) => [b.label, b.detail])]).map((g) => g.term);
  assert.ok(words.includes("Fartlek"));
  assert.ok(words.includes("Échauffement"));
  const renfoB = planned.find((x) => x.title.startsWith("Renfo B"))!;
  const renfoWords = glossaryFor([renfoB.title, renfoB.summary, ...renfoB.blocks.flatMap((b) => [b.label, b.detail])]).map((g) => g.term);
  assert.ok(renfoWords.includes("Squat bulgare") && !renfoWords.includes("Squat"));
  assert.ok(renfoWords.includes("Excentrique") && renfoWords.includes("Proprioception (proprio)"));
  // Chaque séance du plan a au moins un mot expliqué.
  assert.ok(planned.every((x) => glossaryFor([x.title, x.summary, ...x.blocks.flatMap((b) => [b.label, b.detail])]).length > 0));
  ok("chaque séance explique ses mots : fartlek, seuil, excentrique, squat bulgare…");

  const links = await planExerciseLinks();
  const renfoLabels = new Set(planned.filter((x) => x.kind === "renfo").flatMap((x) => x.blocks.map((b) => b.label)));
  assert.ok([...renfoLabels].every((label) => links.has(label)));
  const again2 = await planExerciseLinks();
  assert.equal(again2.get("Squats")?.id, links.get("Squats")?.id);
  assert.match((await getExercise(links.get("Squat bulgare")!.id))?.description ?? "", /pied arrière/);
  const gammes = planned.find((x) => x.title === "Footing + gammes")!;
  const drills = gammes.blocks.filter((bl) => bl.label !== "Endurance fondamentale");
  assert.equal(drills.length, 5);
  assert.ok(drills.every((bl) => links.has(bl.label) && /^\d+ × \d+ s, récup \d+ s/.test(bl.detail) && !/\d+ m\b/.test(bl.detail)), "gammes au temps, avec fiche");
  assert.equal(gammes.blocks.reduce((n, bl) => n + Number(bl.duration.replace("′", "")), 0) * 60, gammes.targetSeconds);
  const loop = gammesLoop(gammes.blocks)!;
  assert.equal(loop.rounds, 2);
  assert.deepEqual(loop.steps[2], { label: "Pas chassés", work: "20 s", rest: "40 s en trottinant", note: "un côté puis l'autre" });
  const gammesWatch = workoutText(gammes.blocks);
  assert.equal((gammesWatch.match(/Gammes 2x/g) ?? []).length, 1);
  assert.match(gammesWatch, /Gammes 2x\n- Montées de genoux 20s\n- Récup 40s\n- Talons-fesses 20s/);
  const gammesWords = glossaryFor(gammes.blocks.flatMap((bl) => [bl.label, bl.detail])).map((g) => g.term);
  for (const drill of drills) assert.ok(gammesWords.includes(drill.label), `lexique : ${drill.label}`);
  ok("chaque exercice de renfo a sa fiche dans la bibliothèque, créée une seule fois");

  for (const renfo of planned.filter((x) => x.kind === "renfo")) {
    const circuits = renfoCircuits(renfo.blocks);
    assert.ok(circuits, `renfo illisible en circuit : ${renfo.title}`);
    // 3 tours, 2 à l'affûtage, 1 la semaine de course ; la routine tibias toujours en 2.
    const phase: string = PLAN_WEEKS[renfo.week - 1].phase;
    const expectedRounds: number = phase !== "Affûtage" ? 3 : renfo.week === PLAN_WEEKS.length ? 1 : 2;
    assert.deepEqual(circuits.map((c) => [c.title, c.rounds]), [["Explosivité", expectedRounds], ["Le bloc", expectedRounds], ["Tibias · anti-périostite", 2]]);
    assert.equal(circuits.reduce((n, c) => n + c.items.length, 0), renfo.blocks.length);
    assert.deepEqual([circuits[0].items.length, circuits[0].rest], [2, "1 min 30"]);
    assert.ok(circuits[0].items.every((item) => item.effort === "maximal" && Number(item.perRound) <= 6), "explosivité : peu de répétitions, à fond");
    assert.ok(circuits[2].items.every((item) => item.effort === "modéré" && links.has(item.label)), "chaque exercice tibias a sa fiche, en effort modéré");
    assert.ok(renfoCoachNote(renfo, 1).length > 40);
  }
  // Des renfos variés : d'une semaine à l'autre, le renfo A et le renfo B changent (hors affûtage).
  const renfoLabels2 = (week: number, letter: string) => planned.find((x) => x.week === week && x.title.startsWith(`Renfo ${letter}`))?.blocks.filter((bl) => !bl.group).map((bl) => bl.label).join(",");
  for (const w of PLAN_WEEKS.slice(1)) {
    if (w.phase === "Affûtage") continue;
    for (const letter of ["A", "B"]) assert.notEqual(renfoLabels2(w.week, letter), renfoLabels2(w.week - 1, letter), `renfo ${letter} identique en semaines ${w.week - 1} et ${w.week}`);
  }
  assert.ok(new Set(planned.filter((x) => x.kind === "renfo").flatMap((x) => x.blocks.map((bl) => bl.label))).size >= 40);
  // La routine tibias tourne : deux renfos qui se suivent n'ont jamais la même.
  const tibiasSeq = inWeekOrder(planned.filter((x) => x.kind === "renfo")).map((x) => x.blocks.filter((bl) => bl.group === "tibias").map((bl) => bl.label).join(","));
  for (let k = 1; k < tibiasSeq.length; k++) assert.notEqual(tibiasSeq[k], tibiasSeq[k - 1], `routine tibias identique au renfo ${k}`);
  assert.equal(new Set(tibiasSeq).size, 3);
  const renfoA = planned.find((x) => x.kind === "renfo")!.blocks;
  const [explosiveA, blockA, tibiasA] = renfoCircuits(renfoA)!;
  assert.deepEqual(explosiveA.items[0], { label: "Squat sauté", perRound: "4", note: "réception souple", effort: "maximal" });
  assert.deepEqual(blockA.items[1], { label: "Fentes avant", perRound: "13", note: "par jambe", effort: "difficile" });
  assert.deepEqual(blockA.items[4], { label: "Gainage face + côtés", perRound: "50 s", note: "face, puis chaque côté", effort: "difficile" });
  assert.deepEqual(tibiasA.items[2], { label: "Marche talons puis pointes", perRound: "30 s", note: "talons, puis pointes", effort: "modéré" });
  const [hardExplosive, hard, hardTibias] = renfoCircuits(renfoA, 2)!;
  assert.equal(hardExplosive.items[0].perRound, "4");
  assert.deepEqual([hard.rounds, hard.items[0].perRound, hard.items[4].perRound, hard.rest], [3, "23", "60 s", "1 min"]);
  assert.equal(hardTibias.items[0].perRound, "20");
  const [, hardest] = renfoCircuits(renfoA, 3)!;
  assert.deepEqual([hardest.rounds, hardest.rest, hardest.items[0].perRound], [3, "45 s", "26"]);
  assert.equal(renfoCircuits([{ label: "Libre", detail: "comme tu veux", duration: "5′" }]), null);
  ok("chaque renfo se lit comme explosivité, un bloc en 3 tours puis la routine tibias, plus dur selon le niveau");

  // intervals.icu : une activité se traduit, se range par type, ne s'importe qu'une fois.
  const run = fromIntervals({ id: "i42", name: "Sortie du dimanche", type: "TrailRun", source: "GARMIN_CONNECT", start_date_local: "2026-12-13T09:30:00", start_date: "2026-12-13T08:30:00Z", moving_time: 4980, elapsed_time: 5200, distance: 11234.5, total_elevation_gain: 96.4 })!;
  assert.deepEqual([run.id, run.localDate, run.distanceMeters, run.climbMeters, run.movingSeconds], ["intervals:i42", "2026-12-13", 11235, 96, 4980]);
  assert.equal(fromIntervals({ id: "i9", type: "Run", source: "STRAVA", start_date_local: "2026-12-13T09:30:00" }), null);
  assert.equal(planKindOf("Run"), "course");
  assert.equal(planKindOf("WeightTraining"), "renfo");
  assert.equal(planKindOf("Ride"), null);
  // Un footing tard le soir reste dans sa journée, et donc dans sa semaine.
  const late = fromIntervals({ id: "i40", type: "Run", start_date_local: "2026-12-13T23:30:00", moving_time: 1800, distance: 4000 })!;
  assert.equal(late.localDate, "2026-12-13");
  const strength = fromIntervals({ id: "i43", name: "Renfo", type: "WeightTraining", start_date_local: "2026-12-09T19:00:00", moving_time: 1900 })!;
  const ride = fromIntervals({ id: "i44", name: "Vélo", type: "Ride", start_date_local: "2026-12-10T19:00:00", moving_time: 3600, distance: 30000 })!;
  const outside = fromIntervals({ id: "i45", name: "Avant le plan", type: "Run", start_date_local: "2026-11-27T09:00:00", moving_time: 2700, distance: 6500 })!;
  const fresh = await saveActivities([run, strength, ride, outside]);
  assert.equal(fresh.length, 4);
  assert.equal((await saveActivities([run])).length, 0);
  ok("une activité d'intervals.icu se traduit, se range par type et ne s'importe qu'une fois ; les coquilles Strava sont écartées");

  assert.equal(planWeekOf("2026-12-06"), null);
  assert.equal(planWeekOf("2026-12-13"), 1);
  // Rien ne se coche tout seul : on valide à la main, et une séance de course
  // propose les courses Garmin des jours autour.
  let week1 = (await listPlanSessions()).filter((x) => x.week === 1);
  assert.ok(week1.every((x) => x.status === "todo"));
  const long = week1.find((x) => x.title === "Sortie longue")!;
  const proposed = await garminRunsFor(long);
  assert.deepEqual(proposed.map((r) => [r.id, r.day, r.meters, r.climb]), [["intervals:i42", "2026-12-13", 11235, 96]]);
  assert.deepEqual(await garminRunsFor(week1.find((x) => x.kind === "renfo")!), []);
  const report = parsePlanReport(form([["duration", "83"], ["km", "11,2"], ["climb", "96"], ["feeling", "4"], ["activityId", "intervals:i42"]]));
  assert.ok("report" in report && report.report.activityId === "intervals:i42");
  const refused = parsePlanReport(form([["activityId", "n'importe quoi"]]));
  assert.ok("report" in refused && refused.report.activityId === null);
  await completePlanSession(long.id, { ...(report as { report: PlanReport }).report, actualMeters: 11235 });
  week1 = (await listPlanSessions()).filter((x) => x.week === 1);
  const longDone = week1.find((x) => x.title === "Sortie longue")!;
  assert.equal(longDone.status, "done");
  assert.equal(longDone.activityId, "intervals:i42");
  assert.equal((await garminRunsFor(longDone)).length, 1);
  assert.deepEqual(await garminRunsFor(week1.find((x) => x.title === "Footing en endurance")!), []);
  ok("une séance de course se valide à la main avec la course Garmin du jour, qui ne sert qu'une fois ; le renfo se valide seul");

  // Adaptation.
  const mk = (kind: "course" | "renfo", status: "todo" | "done" | "skipped", feeling: number | null = null) =>
    ({ ...week1[0], kind, status, feeling, actualMeters: null, targetMeters: null }) as typeof week1[0];
  const full = [mk("course", "done", 5), mk("renfo", "done", 5), mk("course", "done", 5), mk("renfo", "todo"), mk("course", "done", 5)];
  assert.equal(decideAdjustment(1, full).factor, 1);
  assert.equal(decideAdjustment(2, full).factor, 1.05);
  assert.equal(decideAdjustment(5, full).factor, 1); // semaine allégée
  assert.equal(decideAdjustment(3, [mk("course", "skipped"), mk("course", "todo"), mk("course", "done", 3), mk("renfo", "done")]).factor, 0.8);
  assert.equal(decideAdjustment(3, [mk("course", "done", 2), mk("course", "done", 1), mk("course", "done", 3)]).factor, 0.85);
  const oneMissed = decideAdjustment(3, [mk("course", "skipped"), mk("course", "done", 3), mk("course", "done", 3), mk("renfo", "todo"), mk("renfo", "todo")]);
  assert.equal(oneMissed.factor, 1);
  assert.match(oneMissed.reason, /ne la rattrape pas/);
  assert.equal(decideAdjustment(15, [mk("course", "skipped"), mk("course", "skipped")]).factor, 1);
  ok("le plan s'allège après des sorties manquées ou une semaine dure, s'allonge un peu si tout est facile, jamais avant la course");

  // Ce que dit la montre.
  assert.equal(decideAdjustment(1, [], { recentKm: 15 }).factor, 0.85);
  assert.match(decideAdjustment(1, [], { recentKm: 15 }).reason, /≈ 15 km par semaine/);
  assert.equal(decideAdjustment(1, [], { recentKm: 28 }).factor, 1);
  assert.equal(decideAdjustment(3, full, { hrvDrop: true }).factor, 0.9);
  assert.match(decideAdjustment(3, full, { restingRise: true }).reason, /FC au repos en hausse/);
  assert.equal(decideAdjustment(3, full, { tsb: -15 }).factor, 1);
  assert.equal(decideAdjustment(3, full, { tsb: -30 }).factor, 0.85);
  assert.equal(decideAdjustment(3, [mk("course", "skipped"), mk("course", "skipped"), mk("course", "done", 3)], { tsb: -30 }).factor, 0.8);
  assert.equal(decideAdjustment(15, [], { tsb: -40, recentKm: 5 }).factor, 1);
  ok("la montre ajuste aussi le plan : volume d'avant le plan, fatigue accumulée, VFC et FC au repos");

  const r = (feeling: number, t: number) => ({ ...week1[0], kind: "renfo", status: "done", feeling, doneAt: new Date(t) }) as typeof week1[0];
  assert.deepEqual(renfoLevel([]), { level: 1, reason: null });
  assert.equal(renfoLevel([r(5, 1)]).level, 2);
  assert.equal(renfoLevel([r(3, 1)]).level, 1);
  const top = renfoLevel([r(4, 1), r(5, 2), r(5, 3)]);
  assert.equal(top.level, 3);
  assert.match(top.reason ?? "", /sac à dos/);
  assert.equal(renfoLevel([r(1, 3), r(5, 2)]).level, 1);
  ok("le renfo monte d'un niveau après une séance facile, redescend après une séance dure");

  // Un renfo pas encore fait suit le contenu actuel du plan ; un renfo fait garde le sien.
  const firstRenfo = (await listPlanSessions()).find((x) => x.kind === "renfo")!;
  await completePlanSession(firstRenfo.id, { actualSeconds: 2280, actualMeters: null, actualClimb: null, feeling: 3, note: null });
  const renfos = (await listPlanSessions()).filter((x) => x.kind === "renfo");
  const todoRenfo = renfos.find((x) => x.status === "todo")!;
  const doneRenfo = renfos.find((x) => x.status === "done")!;
  await query(`update plan_sessions set blocks = '[{"label":"Ancien","detail":"3 × 10","duration":"5′"}]' where id = any($1::uuid[])`, [[todoRenfo.id, doneRenfo.id]]);
  const after = await listPlanSessions();
  assert.ok(after.find((x) => x.id === todoRenfo.id)!.blocks.some((b) => b.group === "tibias"));
  assert.equal(after.find((x) => x.id === doneRenfo.id)!.blocks[0].label, "Ancien");
  const seuil = after.find((x) => x.title === "Seuil" && x.status === "todo")!;
  await query(`update plan_sessions set title = 'Ancien titre', summary = '3 × 8 min vers 5:45 /km · récup 2 min' where id = $1`, [seuil.id]);
  assert.match((await getPlanSession(seuil.id))!.summary, /5:45/);
  const refreshed = (await listPlanSessions()).find((x) => x.id === seuil.id)!;
  assert.match(refreshed.summary, /vers 4:25 \/km/);
  assert.equal(refreshed.title, "Seuil");
  ok("les séances à venir suivent le plan actuel (tibias, allures recalées sur la VMA), les séances faites gardent leur contenu");

  const footing = week1.find((x) => x.title === "Footing en endurance")!;
  const lighter = withAdjustment(footing, 0.8);
  assert.equal(lighter.targetSeconds, 35 * 60);
  assert.equal(lighter.summary, "35 min · 6:45–7:15 /km");
  assert.equal(lighter.blocks[0].duration, "35′");
  assert.equal(withAdjustment(week1.find((x) => x.position === 2)!, 0.8).adjusted, false);
  const longer = withAdjustment({ ...long, status: "todo" }, 1.05);
  assert.equal(longer.targetSeconds, 85 * 60);
  assert.equal(longer.blocks[1].duration, "1 h 05");
  ok("un ajustement raccourcit footing et sortie longue, pas les séances de qualité");

  const sessionsNow = await listPlanSessions();
  const adj = await ensureAdjustment(2, sessionsNow);
  assert.equal((await listAdjustments()).get(2)?.factor, adj.factor);
  const someWeek2 = sessionsNow.find((x) => x.week === 2)!;
  await completePlanSession(someWeek2.id, { actualSeconds: 600, actualMeters: null, actualClimb: null, feeling: 3, note: null });
  await query(`update plan_adjustments set factor = 0.9, reason = 'figé' where week = 2`);
  assert.equal((await ensureAdjustment(2, await listPlanSessions())).reason, "figé");
  await setPlanStatus(someWeek2.id, "todo");
  ok("l'ajustement suit la semaine passée tant que la semaine n'a pas commencé, puis il est figé");
}

function pureLogic() {
  assert.equal(parseDuration("45"), 45);
  assert.equal(parseDuration("1:30"), 90);
  assert.equal(parseDuration("2 min"), 120);
  assert.equal(parseDuration("1 min 30"), 90);
  assert.equal(parseDuration("90 s"), 90);
  assert.equal(parseDuration("0"), null);
  assert.equal(parseDuration("1:75"), null);
  assert.equal(parseDuration("vite"), null);
  ok("les durées se lisent sous leurs formes courantes");

  assert.equal(formatClock(45), "0:45");
  assert.equal(formatClock(754), "12:34");
  assert.equal(formatClock(3725), "1:02:05");
  assert.equal(formatLength(11400), "3 h 10");
  assert.equal(formatLength(720), "12 min");
  ok("les durées s'affichent en chrono et en résumé");

  assert.deepEqual(normalizeMuscles(["mollets", "pectoraux", "mollets", "x"]), ["pectoraux", "mollets"]);
  ok("les muscles sont dédoublonnés et rangés de haut en bas");

  const steps = [{ durationSeconds: 30 }, { durationSeconds: 2 }, { durationSeconds: 10 }];

  let state = stateAt(steps, 0);
  assert.equal(state.index, 0);
  assert.equal(state.stepRemainingMs, 30_000);
  state = stateAt(steps, 31_000);
  assert.equal(state.index, 1);
  assert.equal(state.stepRemainingMs, 1_000);
  assert.equal(stateAt(steps, 42_000).finished, true);
  assert.equal(stepStartMs(steps, 2), 32_000);
  ok("le moteur sait à chaque instant quelle étape court et ce qu'il en reste");

  const cues = allCues(steps).map((cue) => `${cue.atMs}:${cue.kind}${"value" in cue ? cue.value : "index" in cue ? cue.index : ""}`);
  assert.deepEqual(cues, [
    "0:step0", "27000:count3", "28000:count2", "29000:count1", "30000:step1",
    "31000:count1", "32000:step2",
    "39000:count3", "40000:count2", "41000:count1", "42000:end",
  ]);
  ok("le décompte « trois, deux, un » précède chaque changement, sans déborder d'une étape courte");

  let played: string[] = [];
  for (let t = -1; t < 43_000; t += 16) {
    played.push(...cuesBetween(steps, t, t + 16).map((cue) => `${cue.atMs}`));
  }
  assert.equal(played.length, 11);
  assert.equal(new Set(played).size, 11);
  ok("rafraîchi par petits pas, chaque signal sort une fois et une seule");

  played = cuesBetween(steps, 5_000, 31_500).map((cue) => `${cue.kind}`);
  assert.deepEqual(played, ["step", "count"]);
  ok("après un saut (retour de veille), on n'entend que le changement en cours");

  let clock = play(newClock(), 1_000);
  assert.equal(elapsed(clock, 4_000), 3_000);
  clock = pause(clock, 4_000);
  assert.equal(elapsed(clock, 60_000), 3_000);
  clock = play(clock, 60_000);
  assert.equal(elapsed(clock, 61_000), 4_000);
  clock = seek(clock, 61_000, 30_000);
  assert.equal(elapsed(clock, 62_000), 31_000);
  ok("l'horloge de séance gère pause, reprise et saut d'étape");

  for (const { key } of MUSCLES) assert.ok(FRONT[key] || BACK[key], `muscle absent de la planche : ${key}`);
  assert.equal(bestView(["fessiers", "ischio-jambiers"]), "dos");
  assert.equal(bestView(["quadriceps", "fessiers"]), "face");
  ok("chaque groupe musculaire figure sur la planche, et la meilleure vue est choisie");

  assert.equal(bibDate(new Date("2026-10-06T22:30:00Z")), "MER. 07/10");
  assert.equal(sinceLabel(new Date("2026-10-06T08:00:00Z"), new Date("2026-10-07T08:00:00Z")), "HIER");
  assert.equal(sinceLabel(null), "JAMAIS FAIT");
  ok("les dates de dossard et d'historique suivent l'heure de Paris");

  assert.equal(clampBpm(500), 240);
  assert.equal(clampBpm(Number.NaN), 180);
  const beats = beatsUntil(10, 11, 180);
  assert.equal(beats.times.length, 3);
  assert.ok(Math.abs(beats.nextBeat - 11) < 1e-9);
  ok("le métronome borne le tempo et programme ses battements à 180 bpm");
}

async function watchWorkouts() {
  const sessions = await listPlanSessions();
  const seuil = sessions.find((s) => s.title === "Seuil")!;
  const text = workoutText(seuil.blocks);
  assert.match(text, /^- Échauffement 15m 7:45-7:15\/km Pace/);
  assert.match(text, /Seuil 3x\n- Effort 8m 4:30-4:20\/km Pace\n- Récup 2m/);
  assert.match(workoutText(sessions.find((s) => s.title === "Côtes courtes")!.blocks), /Côtes 8x\n- Montée 30s\n- Redescends au trot 2m/);
  ok("une séance de course se traduit en entraînement structuré pour la montre");

  // intervals.icu simulé : on garde les requêtes reçues.
  const calls: { method: string; url: string; body: unknown }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ method: init?.method ?? "GET", url, body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify({ id: 4242 }), { status: 200 });
  }) as typeof fetch;
  try {
    await query(`insert into integrations (provider, athlete_id, athlete_name, access_token, refresh_token, expires_at)
                 values ('intervals', 'i1', null, 'cle-de-test', '', 'infinity') on conflict (provider) do nothing`);
    await sendToWatch(seuil, "2026-12-10");
    assert.deepEqual(await getWatchEntry(seuil.id), { day: "2026-12-10", eventId: "4242" });
    assert.equal(calls[0].method, "POST");
    assert.match(calls[0].url, /\/athlete\/i1\/events$/);
    assert.equal((calls[0].body as { category: string }).category, "WORKOUT");
    await sendToWatch(seuil, "2026-12-11");
    assert.equal(calls[1].method, "PUT");
    assert.match(calls[1].url, /\/events\/4242$/);
    assert.equal((await getWatchEntry(seuil.id))?.day, "2026-12-11");
    await removeFromWatch(seuil.id);
    assert.equal(calls[2].method, "DELETE");
    assert.equal(await getWatchEntry(seuil.id), null);
    const renfo = sessions.find((s) => s.kind === "renfo")!;
    await assert.rejects(sendToWatch(renfo, "2026-12-10"));
  } finally {
    globalThis.fetch = realFetch;
  }
  ok("une séance part sur la montre, se déplace et se retire");
}

async function statsAndWellness() {
  // La fréquence cardiaque arrive avec les sorties, et complète une sortie déjà importée.
  const run = fromIntervals({ id: "i42", type: "TrailRun", start_date_local: "2026-12-13T09:30:00", start_date: "2026-12-13T08:30:00Z", moving_time: 4980, distance: 11234.5, average_heartrate: 141.6 })!;
  assert.equal(run.avgHr, 142);
  assert.equal((await saveActivities([run])).length, 0);
  assert.equal((await query<{ avg_hr: number }>(`select avg_hr from activities where id = 'intervals:i42'`))[0].avg_hr, 142);
  ok("la FC moyenne d'une sortie est importée, y compris pour une sortie déjà connue");

  assert.equal(mondayOf("2026-12-13"), "2026-12-07");
  assert.equal(mondayOf("2026-12-07"), "2026-12-07");
  const weeks = await weeklyVolume("2026-12-13", 3);
  assert.deepEqual(weeks.map((w) => [w.monday, w.label, w.km, w.plannedKm, w.current]), [
    ["2026-11-23", "23/11", 6.5, 0, false],
    ["2026-11-30", "30/11", 0, 0, false],
    ["2026-12-07", "S1", 11.2, PLAN_WEEKS[0].km, true],
  ]);
  const paces = await paceGroups("2026-12-13");
  assert.deepEqual(paces.map((p) => [p.name, p.runs, p.secondsPerKm]), [["Endurance", 1, 415], ["Sortie longue", 1, 443], ["Fractions & côtes", 0, null]]);
  assert.equal(paces[1].avgHr, 142);
  assert.equal(paces[1].longestKm, 11.2);
  const totals = await planTotals();
  assert.deepEqual([totals.km, totals.climb, totals.total], [11.2, 96, plannedSessions().length]);
  // Ce que tu saisis en validant passe avant Garmin : D+ corrigé sur la séance rattachée.
  const longLinked = (await listPlanSessions()).find((x) => x.activityId === "intervals:i42")!;
  await query(`update plan_sessions set actual_climb = 150 where id = $1`, [longLinked.id]);
  assert.equal((await planTotals()).climb, 150);
  // Une séance validée à la main sans sortie Garmin compte aussi, une seule fois.
  const tuesday = (await listPlanSessions()).find((x) => x.week === 1 && x.position === 2)!;
  await completePlanSession(tuesday.id, { actualSeconds: 3000, actualMeters: 8000, actualClimb: 120, feeling: 3, note: null });
  assert.deepEqual([(await planTotals()).km, (await planTotals()).climb], [19.2, 270]);
  await setPlanStatus(tuesday.id, "todo");
  await query(`update plan_sessions set actual_climb = 96 where id = $1`, [longLinked.id]);
  const active = await activeDays("2026-12-07", "2026-12-13");
  assert.ok(active.has("2026-12-13") && active.has("2026-12-09") && !active.has("2026-12-08"));
  // Le volume est le même partout : km Garmin de la semaine, km prévus = séances du plan (ajustement compris).
  const [volume1] = await weekVolumes("2026-12-13", 1);
  const plan1 = (await listPlanSessions()).filter((x) => x.week === 1 && x.kind === "course");
  const adj1 = (await listAdjustments()).get(1)?.factor;
  assert.equal(volume1.km, 11.2);
  assert.equal(volume1.plannedKm, Math.round(plan1.map((x) => withAdjustment(x, adj1)).reduce((sum, x) => sum + (x.targetMeters ?? 0), 0) / 1000));
  // Sans course Garmin, ce sont les km saisis en validant les séances.
  const [volume2] = await weekVolumes("2026-12-20", 1);
  assert.equal(volume2.km, 0);
  const footing2 = (await listPlanSessions()).find((x) => x.week === 2 && x.position === 0)!;
  await completePlanSession(footing2.id, { actualSeconds: 2700, actualMeters: 6800, actualClimb: null, feeling: 4, note: null });
  assert.equal((await weekVolumes("2026-12-20", 1))[0].km, 6.8);
  await setPlanStatus(footing2.id, "todo");
  ok("les stats rangent les km par semaine face au plan et les allures par type de sortie");

  assert.equal(fromIntervalsWellness({ id: "pas une date" }), null);
  const day = fromIntervalsWellness({ id: "2026-12-13", ctl: 31.24, atl: 27.9, restingHR: 52.4, hrv: 63.5, sleepSecs: 25800.4, vo2max: 46 })!;
  assert.deepEqual(day, { day: "2026-12-13", ctl: 31.2, atl: 27.9, restingHr: 52, hrv: 63.5, sleepSecs: 25800, vo2max: 46 });
  await saveWellness([{ ...day, day: "2026-12-06", ctl: 28, atl: 20, hrv: 60, sleepSecs: 27000, vo2max: null }, day]);
  await saveWellness([{ ...day, restingHr: 51 }]);
  const list = await listWellness("2026-11-08", "2026-12-13");
  assert.equal(list.length, 2);
  assert.equal(list[1].restingHr, 51);
  const form = formOf(list)!;
  assert.deepEqual([form.ctl, form.atl, form.tsb, form.ctlWeekAgo], [31, 28, 3, 28]);
  assert.equal(freshnessText(form.tsb), "équilibré");
  assert.deepEqual(recoveryOf(list), { restingHr: 51, hrv: 63.5, hrvAvg: 62, sleepSecs: 26400, vo2max: 46 });
  assert.equal(formOf([]), null);
  ok("les données santé de la montre s'enregistrent et donnent la forme et la récup");

  const signals = await bodySignals(1, "2026-12-17");
  assert.equal(signals.recentKm, 6.5 / 4);
  assert.equal(signals.tsb, 8);
  assert.deepEqual([signals.hrvDrop, signals.restingRise], [false, false]);
  // Avant le plan, seuls les jours passés comptent.
  assert.equal((await bodySignals(1, "2026-11-28")).recentKm, 6.5 / 4);
  assert.equal((await bodySignals(1, "2026-11-26")).recentKm, null);
  ok("les signaux de la montre se lisent avant chaque semaine du plan");

  // Synchro : on remonte jusqu'à `since` tant que rien d'aussi ancien n'est
  // importé ; les données santé suivent.
  const urls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    urls.push(url);
    const body = url.includes("/wellness") ? [{ id: "2026-12-14", ctl: 33, atl: 30, restingHR: 50 }] : [];
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  try {
    await syncIntervals("2026-10-10");
    assert.match(urls[0], /\/activities\?oldest=2026-10-10&/);
    assert.ok(urls.some((u) => /\/wellness\?oldest=/.test(u)));
    assert.ok(urls.some((u) => /\/activity\/i42\/streams\.json\?types=time,velocity_smooth/.test(u)));
    assert.deepEqual((await query<{ best_speeds: unknown }>(`select best_speeds from activities where id = 'intervals:i42'`))[0].best_speeds, {});
    assert.equal((await listWellness("2026-12-14", "2026-12-14"))[0]?.restingHr, 50);
    const report = await getWellnessReport();
    assert.deepEqual([report?.status, report?.days, report?.fields], [200, 1, ["atl", "ctl", "restingHR"]]);
  } finally {
    globalThis.fetch = realFetch;
  }
  ok("la synchro rattrape les sorties plus anciennes que le plan et importe les données santé");

  // Doublons : la même sortie revenue sous un autre identifiant disparaît ;
  // celle rattachée au plan reste.
  const twin = fromIntervals({ id: "i9042", name: "Doublon", type: "TrailRun", start_date_local: "2026-12-13T09:30:30", start_date: "2026-12-13T08:30:30Z", moving_time: 4980, distance: 11234 })!;
  const ride2 = fromIntervals({ id: "i9043", name: "Vélo même heure", type: "Ride", start_date_local: "2026-12-13T09:31:00", start_date: "2026-12-13T08:31:00Z", moving_time: 3600, distance: 30000 })!;
  await saveActivities([twin, ride2]);
  assert.equal(await removeDuplicateActivities(), 1);
  const ids = (await query<{ id: string }>(`select id from activities where id in ('intervals:i42', 'intervals:i9042', 'intervals:i9043')`)).map((r) => r.id).sort();
  assert.deepEqual(ids, ["intervals:i42", "intervals:i9043"]);
  assert.equal(await removeDuplicateActivities(), 0);
  ok("une sortie importée deux fois (historique Garmin) n'est comptée qu'une fois");

  // D+ : le plus grand des champs de dénivelé positif (celui de la montre), et une sortie déjà importée est corrigée.
  assert.equal(elevationGain({ id: "x", total_elevation_gain: 40, icu_elevation_gain: 84, total_elevation_loss: 300 }), 84);
  const climbFix = fromIntervals({ id: "i9043", name: "Vélo même heure", type: "Ride", start_date_local: "2026-12-13T09:31:00", start_date: "2026-12-13T08:31:00Z", moving_time: 3600, distance: 30000, total_elevation_gain: 40, icu_elevation_gain: 84 })!;
  assert.equal(climbFix.climbMeters, 84);
  await saveActivities([climbFix]);
  assert.equal((await query<{ climb_meters: number }>(`select climb_meters from activities where id = 'intervals:i9043'`))[0].climb_meters, 84);
  ok("le D+ de la montre est récupéré, y compris pour une sortie déjà importée");

  // VMA : 10 min d'échauffement à 1,5 m/s, puis 12 × 30/30 à 4 m/s / 2 m/s.
  const time: number[] = [];
  const speed: number[] = [];
  for (let t = 0; t <= 600 + 12 * 60; t++) {
    time.push(t);
    speed.push(t <= 600 ? 1.5 : (t - 600) % 60 < 30 ? 4 : 2);
  }
  speed[700] = 40; // saut de GPS, ignoré
  const best = bestSpeeds(time, speed);
  assert.ok(Math.abs(best["60"] - 3) < 0.05, `1 min : ${best["60"]}`);
  assert.ok(Math.abs(best["360"] - 3) < 0.05);
  assert.ok(best["1200"] < 2.5);
  assert.equal(bestSpeeds([0, 1, 2], [3, 3, 3])["60"], undefined);
  const est = estimateVma([{ day: "2026-12-02", name: "VMA", bestSpeeds: { "360": 3.9, "60": 4 } }])!;
  assert.deepEqual([est.kmh, est.duration], [14, 360]);
  assert.equal(estimateVma([]), null);
  assert.ok(!(await runsToAnalyse(50)).includes("intervals:i42"));
  await saveBestSpeeds("intervals:i42", { "360": 3.9 });
  const fromRuns = (await vmaFromRuns("2026-12-14"))!;
  assert.equal(fromRuns.kmh, 14);
  ok("la VMA s'estime d'après la meilleure vitesse tenue sur 1 à 20 min, sauts de GPS écartés");
}

async function planRebuild() {
  // Base restée sur l'ancien départ (30 novembre) : une séance faite la
  // semaine du 30 novembre (qui ne compte plus) et une faite la semaine du
  // 7 décembre (l'ancienne semaine 2), envoyée à la montre.
  const before = await listPlanSessions();
  await query(`update plan_meta set value = '2026-11-30' where key = 'start'`);
  const renfoA = (week: number) => before.find((x) => x.week === week && x.title.startsWith("Renfo A"))!;
  await query(`update plan_sessions set status = 'done', feeling = 5, done_at = '2026-12-01T18:00:00Z' where id = $1`, [renfoA(1).id]);
  await query(`update plan_sessions set status = 'done', feeling = 4, note = 'facile', done_at = '2026-12-07T18:00:00Z' where id = $1`, [renfoA(2).id]);
  await query(`delete from plan_watch`);
  await query(`insert into plan_watch (session_id, event_id, day) values ($1, '777', '2026-12-07')`, [renfoA(2).id]);

  const after = await listPlanSessions();
  assert.equal(after.length, plannedSessions().length);
  const done = after.filter((x) => x.status === "done");
  assert.deepEqual(done.map((x) => [x.week, x.title.split(" ·")[0], x.feeling, x.note]), [[1, "Renfo A", 4, "facile"]]);
  assert.equal((await getWatchEntry(done[0].id))?.eventId, "777");
  assert.equal((await query<{ value: string }>(`select value from plan_meta where key = 'start'`))[0].value, PLAN_WEEKS[0].monday);
  // Rejouer ne change plus rien.
  assert.equal((await listPlanSessions()).filter((x) => x.status === "done").length, 1);
  ok("quand le départ du plan change, le plan est reconstruit et ce qui a été fait depuis le nouveau départ est repris");
}

async function nutrition() {
  // Chaque idée de repas des conseils du jour et de la semaine type existe.
  const kinds: DayKind[] = ["veille", "longue", "dure", "renfo", "facile", "repos"];
  for (const kind of kinds) {
    const advice = dayAdvice(kind);
    assert.ok(advice.moments.length >= 3);
    for (const m of advice.moments) if (m.recipe) assert.ok(recipe(m.recipe), `recette inconnue : ${m.recipe}`);
  }
  assert.ok(STARTER_WEEK.every((id) => recipe(id)));
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length);
  assert.ok(MEAL_TYPES.every((t) => RECIPES.some((r) => r.type === t.key)));
  assert.ok(RECIPES.length >= 50);
  assert.ok(ADVICE.every((a) => a.items.length >= 4));
  assert.deepEqual(ADVICE.map((a) => a.id), ["boire", "dormir", "manger", "seances", "repos", "course"]);

  // La liste additionne les ingrédients (même nom, même unité).
  const list = shoppingList(["porridge", "porridge", "smoothie"]);
  const oats = list.find((it) => it.name === "Flocons d'avoine")!;
  assert.deepEqual([oats.qty, quantity(oats)], [150, "150 g"]);
  assert.equal(list.find((it) => it.name === "Banane")!.qty, 3);
  assert.equal(shoppingList(["bowl-riz-poulet"]).find((it) => it.name === "Avocat")!.qty, 1);
  assert.deepEqual([...new Set(list.map((it) => it.aisle))], AISLES.filter((a) => list.some((it) => it.aisle === a)));
  ok("les conseils du jour et la semaine type renvoient à de vraies recettes, la liste additionne les ingrédients");

  await addShoppingRecipes(["porridge", "inconnue"]);
  await addStarterWeek();
  const entries = await listShoppingRecipes();
  assert.equal(entries.length, 1 + STARTER_WEEK.length);
  const firstKey = shoppingList(entries.map((e) => e.recipeId))[0].key;
  await toggleCheckedItem(firstKey);
  assert.ok((await listCheckedItems()).has(firstKey));
  await toggleCheckedItem(firstKey);
  assert.ok(!(await listCheckedItems()).has(firstKey));
  await removeShoppingRecipe(entries[0].id);
  assert.equal((await listShoppingRecipes()).length, STARTER_WEEK.length);
  await toggleCheckedItem(firstKey);
  await clearShopping();
  assert.deepEqual([(await listShoppingRecipes()).length, (await listCheckedItems()).size], [0, 0]);
  ok("la liste de courses s'enrichit de recettes, se coche, se décoche et se vide");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
