/**
 * Le plan EcoTrail Paris 2027 : 15 semaines, du lundi 7 décembre 2026 à la
 * course du samedi 20 mars 2027 (45 km, 800 m D+). Il démarrait d'abord le
 * 30 novembre ; cette semaine-là n'a pas compté, d'où une semaine de
 * fondation en moins (« Premier fractionné » : le club s'en charge).
 *
 * Bâti pour un coureur à 3-4 sorties par semaine, 20 à 40 km, endurance
 * fondamentale vers 6:45 /km, objectif « finir bien ». Peu de dénivelé
 * autour de Couëron : les côtes se font en boucle sur la même pente, dans
 * les escaliers ou sur les ponts, et le renfo travaille les descentes.
 * Le semi d'Orvault, six jours avant, se court en endurance active.
 *
 * Contenu pur, sans base : `lib/plan.ts` l'enregistre à la première visite.
 */

export const RACE = {
  name: "EcoTrail Paris",
  date: "2027-03-20",
  distanceKm: 45,
  climbM: 800,
  route: "Versailles → Iéna",
  goal: "finir bien",
};

/** Lundi de la première semaine. */
export const PLAN_START = "2026-12-07";

/** Premier lundi d'une version antérieure du plan, pour reprendre ce qui a été fait. */
export const PREVIOUS_PLAN_START = "2026-11-30";

export const PHASES = ["Fondation", "Développement", "Spécifique", "Affûtage"] as const;
export type Phase = (typeof PHASES)[number];

export type PlanKind = "course" | "renfo";

export type PlanBlock = {
  label: string;
  detail: string;
  duration: string;
  /**
   * Bloc à part dans un renfo : « explosif » = bloc d'explosivité en tête de
   * séance, « tibias » = routine anti-périostite, après le bloc principal.
   * « gammes » = éducatifs de course, faits en tours (toute la série, puis on recommence).
   */
  group?: "explosif" | "tibias" | "gammes";
};

export type PlannedSession = {
  week: number;
  position: number;
  kind: PlanKind;
  title: string;
  /** Une ligne : ce qui est prévu, en bref. */
  summary: string;
  /** Pourquoi cette séance. */
  why: string;
  blocks: PlanBlock[];
  targetSeconds: number;
  targetMeters: number | null;
  targetClimb: number | null;
};

export type PlanWeek = {
  week: number;
  phase: Phase;
  monday: string;
  title: string;
  /** Kilomètres de course prévus : la somme des séances de course, club compris. */
  km: number;
  /** Kilomètres prévus hors séance club. */
  baseKm: number;
  /** Séance coachée au club le jeudi cette semaine. */
  club: boolean;
  tip: string;
  light: boolean;
};

/** Allures de référence, en secondes par kilomètre. */
const EASY_PACE = 415; // ≈ 6:55
const QUALITY_PACE = 365; // moyenne d'une séance avec échauffement

/**
 * VMA de référence, en km/h : mesurée au test VMA du club, le 10 décembre.
 * Les allures rapides et l'endurance active en découlent ; l'endurance
 * fondamentale, elle, reste à la sensation (parler sans être essoufflé).
 */
export const VMA_KMH = 16.5;
/** D'où vient la VMA de référence, tel qu'affiché. */
export const VMA_SOURCE = "mesurée au test VMA du club le 10 déc.";

/** Allure à un pourcentage de la VMA, arrondie à 5 s : « 4:50 ». */
export function paceAt(percent: number): string {
  const seconds = Math.round(3600 / (VMA_KMH * percent) / 5) * 5;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const SEUIL = paceAt(0.83); // ≈ 4:25
const SEUIL_LONG = paceAt(0.81); // ≈ 4:30
const SEUIL_COURT = paceAt(0.86); // ≈ 4:15
const RAPPEL = paceAt(0.775); // ≈ 4:40
/** Endurance active : 65 à 70 % de la VMA, un cran au-dessus de l'endurance fondamentale. */
export const ENDURANCE_ACTIVE = `${paceAt(0.7)}–${paceAt(0.65)}`; // ≈ 5:10–5:35
/** Partie rapide du fartlek : 85 à 89 % de la VMA. */
export const FARTLEK_FAST = `${paceAt(0.89)}–${paceAt(0.85)}`; // ≈ 4:05–4:15
const LONG_PACE = 430; // ≈ 7:10 sur chemins

const minutes = (m: number) => m * 60;
const metersAt = (seconds: number, pace: number) => Math.round((seconds / pace) * 10) * 100;

type QualityDef = { title: string; summary: string; blocks: PlanBlock[]; minutes: number; climb: number | null; why: string };

const warmup = (m = 15): PlanBlock => ({ label: "Échauffement", detail: "footing très facile, 7:15 /km et plus", duration: `${m}′` });
const cooldown = (m = 10): PlanBlock => ({ label: "Retour au calme", detail: "trot léger puis marche", duration: `${m}′` });

/**
 * Le fractionné VMA du jeudi les semaines sans club, comme le ferait le
 * coach : court en fondation, plus long ensuite. Tout au temps, à l'allure
 * tirée de la VMA mesurée.
 */
const THURSDAY_VMA: { summary: string; why: string; minutes: number; blocks: PlanBlock[] }[] = [
  {
    summary: `2 séries de 8 × 30 s vite / 30 s trot`,
    why: `Le 30/30 : 30 s vers ${paceAt(1)} /km (ta VMA), 30 s de trot, la base de la vitesse.`,
    minutes: 50,
    blocks: [
      warmup(18),
      { label: "Lignes droites", detail: "3 × 15 s en accélérant, récup 45 s en marchant", duration: "3′" },
      { label: "30/30 · série 1", detail: `8 × 30 s vers ${paceAt(1)} /km, récup 30 s trot`, duration: "8′" },
      { label: "Récup entre les séries", detail: "trot très lent, 7:30 /km et plus", duration: "3′" },
      { label: "30/30 · série 2", detail: `8 × 30 s vers ${paceAt(1)} /km, récup 30 s trot`, duration: "8′" },
      cooldown(10),
    ],
  },
  {
    summary: `5 × 2 min vite / 1 min 30 trot`,
    why: `Des fractions plus longues, vers ${paceAt(0.95)} /km (95 % de ta VMA) : tu dois finir la 5e aussi vite que la 1re.`,
    minutes: 50,
    blocks: [
      warmup(18),
      { label: "Lignes droites", detail: "3 × 15 s en accélérant, récup 45 s en marchant", duration: "3′" },
      { label: "VMA longue", detail: `5 × 2 min vers ${paceAt(0.95)} /km, récup 1 min 30 trot`, duration: "18′" },
      cooldown(11),
    ],
  },
  {
    summary: `8 × 1 min vite / 1 min trot`,
    why: `Un rappel de vitesse vers ${paceAt(0.95)} /km, sans se cramer avant la sortie longue.`,
    minutes: 45,
    blocks: [
      warmup(18),
      { label: "Lignes droites", detail: "3 × 15 s en accélérant, récup 45 s en marchant", duration: "3′" },
      { label: "VMA", detail: `8 × 1 min vers ${paceAt(0.95)} /km, récup 1 min trot`, duration: "16′" },
      cooldown(8),
    ],
  },
];

/** Séance de qualité de chaque semaine, dans l'ordre : on alterne côtes, vitesse et seuil. */
const QUALITY: QualityDef[] = [
  { title: "Côtes courtes", summary: "8 × 30 s en côte · récup en descendant", minutes: 50, climb: 90, why: "Force dans les jambes sans traumatisme. Prends une seule côte et fais-la en boucle.", blocks: [warmup(), { label: "Côtes", detail: "8 × 30 s en montée, appuis dynamiques · descente en trottinant", duration: "20′" }, cooldown(15)] },
  { title: "Fartlek", summary: "8 × 1 min vite / 1 min lent", minutes: 50, climb: null, why: "Réveiller la vitesse sans se mettre dans le rouge : le « vite » est soutenu mais contrôlé.", blocks: [warmup(20), { label: "Fartlek", detail: `8 × (1 min soutenue vers ${FARTLEK_FAST} /km, 1 min très lente)`, duration: "16′" }, cooldown(14)] },
  { title: "Côtes courtes", summary: "10 × 30 s en côte · récup en descendant", minutes: 55, climb: 110, why: "On ajoute deux répétitions : même côte, même qualité de foulée.", blocks: [warmup(), { label: "Côtes", detail: "10 × 30 s en montée · descente en trottinant", duration: "25′" }, cooldown(15)] },
  { title: "Fractionné au seuil", summary: `3 × 4 min vers ${SEUIL_COURT} /km · récup 1 min 30`, minutes: 40, climb: null, why: "Sur plat et en format court : des fractions un cran sous la VMA, qui complètent le fractionné VMA de jeudi sans faire doublon.", blocks: [warmup(14), { label: "Seuil", detail: `3 × 4 min vers ${SEUIL_COURT} /km, récup 1 min 30 trot`, duration: "16′" }, cooldown(10)] },
  { title: "Fartlek léger", summary: "6 × 1 min vite / 1 min lent", minutes: 45, climb: null, why: "Semaine allégée : un peu de rythme, sans fatigue.", blocks: [warmup(20), { label: "Fartlek", detail: `6 × (1 min soutenue vers ${FARTLEK_FAST} /km, 1 min lente)`, duration: "12′" }, cooldown(13)] },
  { title: "Seuil", summary: `3 × 8 min vers ${SEUIL} /km · récup 2 min`, minutes: 60, climb: null, why: "Le seuil fait monter l'allure que tu tiens longtemps.", blocks: [warmup(), { label: "Seuil", detail: `3 × 8 min vers ${SEUIL} /km, récup 2 min trot`, duration: "30′" }, cooldown(15)] },
  { title: "Seuil en côte", summary: "5 × 3 min en montée + descentes travaillées", minutes: 60, climb: 180, why: "Monter fort puis descendre vite et relâché : les deux s'apprennent.", blocks: [warmup(), { label: "Montées", detail: "5 × 3 min en côte, effort soutenu", duration: "15′" }, { label: "Descentes", detail: "redescendre en foulées rapides et légères", duration: "15′" }, cooldown(15)] },
  { title: "Seuil long", summary: `2 × 15 min vers ${SEUIL_LONG} /km · récup 3 min`, minutes: 65, climb: null, why: "Tenir l'effort plus longtemps, sans s'arrêter.", blocks: [warmup(), { label: "Seuil", detail: `2 × 15 min vers ${SEUIL_LONG} /km, récup 3 min trot`, duration: "33′" }, cooldown(17)] },
  { title: "Seuil court", summary: `6 × 2 min vers ${SEUIL_COURT} /km`, minutes: 50, climb: null, why: "Semaine allégée : un rappel de vitesse.", blocks: [warmup(), { label: "Seuil", detail: `6 × 2 min vers ${SEUIL_COURT} /km, récup 1 min`, duration: "18′" }, cooldown(17)] },
  { title: "Allure course + côtes", summary: "3 × 15 min allure EcoTrail + 6 × 1 min en côte", minutes: 70, climb: 140, why: "Caler l'allure du jour J (≈ 7:00 /km sur chemin) et garder la force.", blocks: [warmup(10), { label: "Allure course", detail: "3 × 15 min vers 7:00 /km, récup 2 min marche", duration: "49′" }, { label: "Côtes", detail: "6 × 1 min en montée", duration: "6′" }, cooldown(5)] },
  { title: "Côtes longues", summary: "8 × 1 min 30 en côte", minutes: 65, climb: 200, why: "Semaine d'enchaînement : les côtes le mardi, footing long et sortie longue le week-end.", blocks: [warmup(), { label: "Côtes longues", detail: "8 × 1 min 30 en montée · descente au trot", duration: "35′" }, cooldown(15)] },
  { title: "Seuil", summary: `3 × 10 min vers ${SEUIL} /km`, minutes: 65, climb: null, why: "Dernière séance dure avant l'affûtage.", blocks: [warmup(), { label: "Seuil", detail: `3 × 10 min vers ${SEUIL} /km, récup 2 min trot`, duration: "34′" }, cooldown(16)] },
  { title: "Côtes + allure course", summary: "6 × 1 min en côte + 20 min allure EcoTrail", minutes: 60, climb: 120, why: "On garde le rythme, le volume baisse.", blocks: [warmup(), { label: "Côtes", detail: "6 × 1 min en montée", duration: "12′" }, { label: "Allure course", detail: "20 min vers 7:00 /km", duration: "20′" }, cooldown(13)] },
  { title: "Rappel d'allure", summary: "4 × 5 min allure semi relâchée", minutes: 45, climb: null, why: "Rester vif avant le semi et le trail, sans fatigue.", blocks: [warmup(), { label: "Allure", detail: `4 × 5 min vers ${RAPPEL} /km, relâché, récup 2 min`, duration: "26′" }, cooldown(4)] },
  { title: "Footing + lignes droites", summary: "35 min facile + 4 accélérations", minutes: 35, climb: null, why: "Semaine de course : les jambes doivent rester légères.", blocks: [{ label: "Footing", detail: "très facile", duration: "30′" }, { label: "Lignes droites", detail: "4 × 80 m, relâché", duration: "5′" }] },
];

type FootingKind = "ef" | "gammes" | "vallonne" | "chemins" | "lignes" | "progressif";
type LongKind = "base" | "chemins" | "marche" | "actif" | "ravito" | "sac" | "allure" | "fatigue" | "pic" | "finale";
type WeekDef = { phase: Phase; title: string; easy: number; long: number; longClimb: number; footing: FootingKind; sortie: LongKind; tip: string; light?: boolean };

type Content = { title: string; summary: string; why: string; blocks: PlanBlock[] };

/**
 * Les gammes, au temps (plus simple que de mesurer 20 m), en 2 tours :
 * chaque éducatif une fois à la suite, avec du trot pour revenir, puis on
 * recommence la série. 10 min en tout.
 */
const GAMMES: PlanBlock[] = [
  { label: "Montées de genoux", detail: "2 × 20 s, récup 40 s en trottinant", duration: "2′", group: "gammes" },
  { label: "Talons-fesses", detail: "2 × 20 s, récup 40 s en trottinant", duration: "2′", group: "gammes" },
  { label: "Pas chassés", detail: "2 × 20 s, récup 40 s en trottinant, un côté puis l'autre", duration: "2′", group: "gammes" },
  { label: "Foulées bondissantes", detail: "2 × 15 s, récup 45 s en trottinant", duration: "2′", group: "gammes" },
  { label: "Accélérations progressives", detail: "2 × 20 s, récup 40 s en marchant", duration: "2′", group: "gammes" },
];

export type DrillStep = { label: string; work: string; rest: string; note: string };

/**
 * Les gammes d'une séance en boucle : « 2 × 20 s, récup 40 s en trottinant »
 * devient 20 s puis 40 s en trottinant, et 2 tours de la série.
 */
export function gammesLoop(blocks: PlanBlock[]): { rounds: number; steps: DrillStep[] } | null {
  const steps: DrillStep[] = [];
  let rounds = 0;
  for (const b of blocks.filter((bl) => bl.group === "gammes")) {
    const m = b.detail.match(/^(\d+)\s*×\s*(\d+ s),\s*récup\s+(\d+ s)\s*([^,]*)(?:,\s*(.*))?$/);
    if (!m) return null;
    rounds = Math.max(rounds, Number(m[1]));
    steps.push({ label: b.label, work: m[2], rest: `${m[3]} ${m[4].trim()}`.trim(), note: m[5]?.trim() ?? "" });
  }
  return steps.length ? { rounds, steps } : null;
}

/** Le footing du samedi, varié d'une semaine à l'autre. */
function footing(kind: FootingKind, m: number, enchainement: boolean): Content {
  const ef = (minutes: number): PlanBlock => ({ label: "Endurance fondamentale", detail: "6:45–7:15 /km, en aisance respiratoire", duration: `${minutes}′` });
  switch (kind) {
    case "gammes":
      return {
        title: "Footing + gammes",
        summary: `${m} min · ${m - 15} min de footing, 10 min de gammes, 5 min de footing`,
        why: "Les gammes rendent la foulée plus économique et plus réactive, sans fatigue.",
        blocks: [ef(m - 15), ...GAMMES, ef(5)],
      };
    case "vallonne":
      return { title: "Footing vallonné", summary: `${m} min · sur un parcours avec des bosses`, why: "Habituer les jambes aux changements de pente, sans intensité.", blocks: [{ label: "Endurance vallonnée", detail: "monte les bosses en trottinant sans accélérer, redescends relâché", duration: `${m}′` }] };
    case "chemins":
      return { title: "Footing nature", summary: `${m} min · sur chemins ou sentiers`, why: "Le terrain du trail : chevilles et équilibre travaillent sans y penser.", blocks: [{ label: "Endurance sur chemins", detail: "6:45–7:15 /km, regard 3 m devant, pieds attentifs", duration: `${m}′` }] };
    case "lignes":
      return { title: "Footing + lignes droites", summary: `${m} min · 6 accélérations à la fin`, why: "Finir par quelques accélérations réveille la foulée sans fatiguer.", blocks: [ef(m - 8), { label: "Lignes droites", detail: "6 × 80 m en accélérant, retour marché", duration: "8′" }] };
    case "progressif":
      return { title: "Footing progressif", summary: `${m} min · les 10 dernières en endurance active`, why: "Accélérer un peu en fin de sortie apprend à finir bien quand on est fatigué.", blocks: [ef(m - 10), { label: "Endurance active", detail: `vers ${ENDURANCE_ACTIVE} /km, sans forcer`, duration: "10′" }] };
    default:
      return {
        title: "Footing en endurance",
        summary: `${m} min · 6:45–7:15 /km`,
        why: enchainement ? "Le jour qui précède la sortie longue : on enchaîne pour courir sur jambes fatiguées." : "La base : du volume facile, sans fatigue.",
        blocks: [ef(m)],
      };
  }
}

/** La sortie longue du dimanche, variée d'une semaine à l'autre. */
function longRun(kind: LongKind, m: number): Content {
  const fm = formatMinutes(m);
  const start: PlanBlock = { label: "Mise en route", detail: "très facile, 7:15 /km et plus", duration: "10′" };
  const end: PlanBlock = { label: "Retour au calme", detail: "trot léger puis marche", duration: "10′" };
  const ef = (minutes: number, detail = "6:45–7:15 /km · marche dans les côtes raides"): PlanBlock => ({ label: "Endurance fondamentale", detail, duration: formatMinutes(minutes) });
  const base = "La sortie longue construit l'endurance du jour J. Bois toutes les 20 min.";
  switch (kind) {
    case "chemins":
      return { title: "Sortie longue", summary: `${fm} · EF sur chemins`, why: base, blocks: [start, ef(m - 20, "6:45–7:15 /km sur sentiers · marche les côtes raides"), end] };
    case "marche":
      return { title: "Sortie longue", summary: `${fm} · côtes en marche active`, why: "En trail, on marche les côtes raides : autant l'apprendre. Marche active, mains sur les cuisses, sans s'arrêter.", blocks: [start, ef(m - 20, "en EF ; chaque côte raide en marche active, mains sur les cuisses"), end] };
    case "actif":
      return { title: "Sortie longue", summary: `${fm} · dont 3 × 10 min en endurance active`, why: "Quelques passages un cran plus vite au milieu de la sortie : l'allure tient même quand la durée monte.", blocks: [start, ef(m - 65), { label: "Endurance active", detail: `3 × 10 min vers ${ENDURANCE_ACTIVE} /km, récup 5 min EF`, duration: "45′" }, end] };
    case "ravito":
      return { title: "Sortie longue", summary: `${fm} · test ravitaillement`, why: "Manger en courant s'apprend : teste ce que tu prendras le jour J, pour éviter les surprises.", blocks: [start, ef(m - 20, "6:45–7:15 /km · mange toutes les 40 min, bois toutes les 20"), end] };
    case "sac":
      return { title: "Sortie longue", summary: `${fm} · avec le sac de course`, why: "Courir avec le sac, les flasques et le matériel obligatoire, pour que rien ne frotte le jour J.", blocks: [start, ef(m - 20, "6:45–7:15 /km avec sac, flasques et matériel obligatoire"), end] };
    case "allure":
      return { title: "Sortie longue", summary: `${fm} · dont 3 × 15 min allure EcoTrail`, why: "Caler l'allure du jour J au milieu d'une longue sortie, pour la sentir sans réfléchir.", blocks: [start, ef(m - 80), { label: "Allure EcoTrail", detail: "3 × 15 min vers 7:00 /km, récup 5 min EF", duration: "60′" }, end] };
    case "fatigue":
      return { title: "Sortie longue", summary: `${fm} · sur jambes fatiguées`, why: "Le lendemain du footing long : on court comme en deuxième moitié de trail.", blocks: [start, ef(m - 20, "6:45–7:15 /km : le footing d'hier pèse, c'est voulu · marche les côtes"), end] };
    case "pic":
      return { title: "Sortie longue", summary: `${fm} · ≈ 30 km sur chemins, tenue de course`, why: "La répétition générale : tenue, sac, ravitaillement et allure du jour J.", blocks: [start, ef(m - 20, "tenue, sac et ravitaillement du jour J · marche les côtes raides"), end] };
    case "finale":
      return { title: "Sortie longue", summary: `${fm} · la dernière demi-heure à allure EcoTrail`, why: "Dernière sortie longue : on finit à l'allure du jour J, sans se cramer.", blocks: [start, ef(m - 50), { label: "Allure EcoTrail", detail: "30 min vers 7:00 /km", duration: "30′" }, end] };
    default:
      return { title: "Sortie longue", summary: `${fm} · EF · boucle avec les côtes du coin`, why: `${base} Teste ce que tu mangeras en course.`, blocks: [start, ef(m - 20), end] };
  }
}

const WEEKS: WeekDef[] = [
  { phase: "Fondation", title: "Reprise structurée", easy: 45, long: 80, longClimb: 100, footing: "ef", sortie: "base", tip: "Garde l'endurance vraiment facile : tu dois pouvoir parler en courant." },
  { phase: "Fondation", title: "Vitesse en douceur", easy: 45, long: 95, longClimb: 110, footing: "gammes", sortie: "chemins", tip: "Le fartlek se court relâché : épaules basses, regard loin." },
  { phase: "Fondation", title: "Fêtes : on construit", easy: 50, long: 105, longClimb: 130, footing: "vallonne", sortie: "marche", tip: "Pas de club pendant les vacances : un footing le jeudi garde le rythme. Cours le matin, avant les repas de fête." },
  { phase: "Développement", title: "Côtes longues", easy: 50, long: 115, longClimb: 150, footing: "chemins", sortie: "actif", tip: "Pas de grande côte ? Les escaliers et les ponts sur la Loire font très bien l'affaire." },
  { phase: "Développement", title: "Semaine allégée", easy: 40, long: 90, longClimb: 90, footing: "ef", sortie: "base", tip: "Semaine allégée après 4 semaines de construction : c'est maintenant que le corps assimile, et que les tibias récupèrent.", light: true },
  { phase: "Développement", title: "Seuil", easy: 55, long: 125, longClimb: 180, footing: "lignes", sortie: "marche", tip: "Sur la sortie longue, bois toutes les 20 min, même sans soif." },
  { phase: "Développement", title: "Seuil en côte + descentes", easy: 55, long: 140, longClimb: 200, footing: "progressif", sortie: "ravito", tip: "En descente : petits pas rapides, buste légèrement en avant." },
  { phase: "Développement", title: "Enchaînement court + sac", easy: 75, long: 155, longClimb: 240, footing: "ef", sortie: "sac", tip: "Premier week-end choc : 1 h 15 le samedi, la sortie longue avec le sac le dimanche. Teste aussi ce que tu mangeras en course." },
  { phase: "Développement", title: "Semaine allégée", easy: 45, long: 110, longClimb: 120, footing: "gammes", sortie: "chemins", tip: "Semaine allégée avant le bloc spécifique : dors plus, cours moins, ne rattrape rien.", light: true },
  { phase: "Spécifique", title: "Allure course + côtes", easy: 60, long: 170, longClimb: 260, footing: "chemins", sortie: "allure", tip: "Cours avec ton sac et ton matériel de course, pour t'y habituer." },
  { phase: "Spécifique", title: "Enchaînement samedi-dimanche", easy: 90, long: 185, longClimb: 300, footing: "ef", sortie: "fatigue", tip: "Enchaînement : footing long la veille de la sortie longue, pour courir fatigué comme en fin de trail." },
  { phase: "Spécifique", title: "Pic · 30 km sur chemins", easy: 60, long: 210, longClimb: 350, footing: "lignes", sortie: "pic", tip: "La plus longue sortie du plan : en endurance, en marchant les côtes raides." },
  { phase: "Affûtage", title: "On garde le rythme", easy: 50, long: 135, longClimb: 180, footing: "progressif", sortie: "finale", tip: "Le volume baisse, l'intensité reste : c'est normal de se sentir en forme." },
  { phase: "Affûtage", title: "Semi d'Orvault en endurance", easy: 40, long: 0, longClimb: 0, footing: "ef", sortie: "base", tip: "Le semi n'est pas l'objectif : cours-le en endurance active, sans finir à fond." },
  { phase: "Affûtage", title: "Semaine de course", easy: 25, long: 0, longClimb: 0, footing: "ef", sortie: "base", tip: "Dors, mange normalement, prépare ton sac dès jeudi.", light: true },
];

/** Un exercice du bloc explosivité : peu de répétitions, chacune à fond. */
const x = (label: string, detail: string): PlanBlock => ({ label, detail, duration: "4′", group: "explosif" });

const RENFO_A: PlanBlock[] = [
  x("Squat sauté", "3 × 4, réception souple"),
  x("Montée de marche explosive", "3 × 4 par jambe"),
  { label: "Squats", detail: "3 × 15, descente lente", duration: "6′" },
  { label: "Fentes avant", detail: "3 × 10 par jambe", duration: "6′" },
  { label: "Montées sur marche", detail: "3 × 12 par jambe, genou haut", duration: "6′" },
  { label: "Pont fessier", detail: "3 × 15", duration: "4′" },
  { label: "Gainage face + côtés", detail: "3 × 40 s chaque", duration: "6′" },
];

const RENFO_B: PlanBlock[] = [
  x("Saut vertical réception tenue", "3 × 4, 2 s immobile à la réception"),
  x("Patineur", "3 × 4 par côté"),
  { label: "Descentes de marche lentes", detail: "3 × 10 par jambe, 3 s pour descendre", duration: "6′" },
  { label: "Squat bulgare", detail: "3 × 8 par jambe, lent", duration: "6′" },
  { label: "Équilibre sur une jambe", detail: "3 × 40 s par jambe, yeux fermés ensuite", duration: "5′" },
  { label: "Chevilles à l'élastique", detail: "2 × 15 dans les 4 directions", duration: "5′" },
  { label: "Ischios (pont une jambe)", detail: "3 × 10 par jambe", duration: "4′" },
];

/**
 * Routine anti-périostite, à la fin de chaque renfo : le jambier antérieur
 * et le soléaire amortissent l'impact qui irrite le tibia, la hanche garde
 * le genou et le pied dans l'axe.
 */
const TIBIAS: PlanBlock[] = [
  { label: "Relevés de pointes", detail: "2 × 20, dos au mur, talons au sol", duration: "2′", group: "tibias" },
  { label: "Mollets genoux fléchis", detail: "2 × 15 par jambe, sur une marche", duration: "2′", group: "tibias" },
  { label: "Marche talons puis pointes", detail: "2 × 30 s chaque", duration: "2′", group: "tibias" },
  { label: "Abduction de hanche couché", detail: "2 × 15 par jambe", duration: "2′", group: "tibias" },
];

/** Deux autres routines tibias : mêmes muscles, autres exercices, pour varier. */
const TIBIAS_2: PlanBlock[] = [
  { label: "Relevés de pointes à l'élastique", detail: "2 × 15 par pied, assis, élastique accroché devant", duration: "2′", group: "tibias" },
  { label: "Mollets assis lestés", detail: "2 × 20, sac posé sur les genoux", duration: "2′", group: "tibias" },
  { label: "Pied court (voûte plantaire)", detail: "2 × 10 par pied, 5 s tenues", duration: "2′", group: "tibias" },
  { label: "Coquillage (clamshell)", detail: "2 × 15 par côté", duration: "2′", group: "tibias" },
];
const TIBIAS_3: PlanBlock[] = [
  { label: "Relevés de pointes sur une marche", detail: "2 × 15, talons sur le bord, pointes dans le vide", duration: "2′", group: "tibias" },
  { label: "Chaise + mollets", detail: "2 × 15 montées sur pointes, dos au mur en chaise", duration: "2′", group: "tibias" },
  { label: "Serviette avec les orteils", detail: "2 × 30 s par pied", duration: "2′", group: "tibias" },
  { label: "Marche latérale à l'élastique", detail: "2 × 10 pas par côté, élastique aux chevilles", duration: "2′", group: "tibias" },
];

const TIBIAS_VERSIONS = [TIBIAS, TIBIAS_2, TIBIAS_3];

/** Le bloc principal d'un renfo en N tours (la routine tibias ne bouge pas). */
function inRounds(blocks: PlanBlock[], rounds: number): PlanBlock[] {
  return blocks.map((b) => (b.group === "tibias" ? b : { ...b, detail: b.detail.replace(/^\d+\s*×/, `${rounds} ×`) }));
}

const b = (label: string, detail: string, duration: string): PlanBlock => ({ label, detail, duration });

/**
 * Renfo A (force) et B (excentrique, équilibre) : deux versions par phase,
 * en alternance d'une semaine à l'autre, pour varier sans perdre le fil.
 * Fondation : les bases ; développement : on charge (sac lesté) et on
 * travaille sur une jambe ; spécifique : plus dynamique, plus proche du
 * trail. L'affûtage revient aux exercices connus.
 */
const RENFO_A2: PlanBlock[] = [
  x("Squat sauté", "3 × 5, réception souple"),
  x("Hip thrust explosif", "3 × 6, monter vite, descendre en 2 s"),
  b("Squats sumo", "3 × 15, pieds écartés, pointes ouvertes", "6′"),
  b("Fentes arrière", "3 × 10 par jambe", "6′"),
  b("Step-up latéral", "3 × 12 par jambe, de côté sur la marche", "6′"),
  b("Pont fessier pieds surélevés", "3 × 15, pieds sur une chaise", "4′"),
  b("Planche + touches d'épaules", "3 × 30 s", "5′"),
];
const RENFO_B2: PlanBlock[] = [
  x("Saut vertical réception tenue", "3 × 5, 2 s immobile à la réception"),
  x("Bonds latéraux", "3 × 4 par côté, sur une jambe"),
  b("Chaise contre le mur", "3 × 40 s", "5′"),
  b("Fentes latérales", "3 × 10 par jambe, lentement", "6′"),
  b("Équilibre sur une jambe", "3 × 40 s par jambe, l'autre jambe lancée devant, côté, derrière", "5′"),
  b("Chevilles à l'élastique", "3 × 15 dans les 4 directions", "5′"),
  b("Superman", "3 × 12, 2 s en haut", "4′"),
];
const RENFO_A3: PlanBlock[] = [
  x("Fentes sautées", "3 × 4 par jambe"),
  x("Bonds horizontaux", "3 × 4, pieds joints, réception tenue"),
  b("Fentes arrière avec sac", "3 × 10 par jambe, sac de 5 kg sur le dos", "6′"),
  b("Step-up avec sac lesté", "3 × 10 par jambe, marche haute", "6′"),
  b("Soulevé de terre sur une jambe", "3 × 10 par jambe, lent", "6′"),
  b("Ischios (pont une jambe)", "3 × 12 par jambe", "4′"),
  b("Planche + touches d'épaules", "3 × 40 s", "5′"),
];
const RENFO_A4: PlanBlock[] = [
  x("Squat sauté", "3 × 6, réception souple"),
  x("Montée de marche explosive", "3 × 5 par jambe"),
  b("Squat goblet avec sac", "3 × 12, sac serré contre la poitrine", "6′"),
  b("Fentes marchées", "3 × 12 pas par jambe", "6′"),
  b("Montées sur marche", "3 × 12 par jambe, genou haut", "6′"),
  b("Hip thrust sur canapé", "3 × 15, épaules sur le canapé", "5′"),
  b("Gainage latéral dynamique", "3 × 15 par côté", "4′"),
];
const RENFO_B3: PlanBlock[] = [
  x("Saut sur une jambe réception tenue", "3 × 3 par jambe"),
  x("Patineur", "3 × 5 par côté"),
  b("Descentes de marche hautes", "3 × 8 par jambe, marche haute, 4 s pour descendre", "6′"),
  b("Fentes marchées lentes", "3 × 10 pas par jambe, 3 s pour descendre", "6′"),
  b("Équilibre sur coussin", "3 × 40 s par jambe", "5′"),
  b("Chevilles à l'élastique", "3 × 15 dans les 4 directions", "5′"),
  b("Ischios nordiques assistés", "3 × 6, descente la plus lente possible", "5′"),
];
const RENFO_B4: PlanBlock[] = [
  x("Saut en contrebas réception tenue", "3 × 4, depuis une marche"),
  x("Bonds latéraux", "3 × 5 par côté, sur une jambe"),
  b("Squat bulgare", "3 × 10 par jambe, 3 s pour descendre", "6′"),
  b("Descentes de marche lentes", "3 × 12 par jambe, 3 s pour descendre", "6′"),
  b("Fentes latérales", "3 × 12 par jambe", "5′"),
  b("Équilibre yeux fermés", "3 × 30 s par jambe", "5′"),
  b("Superman", "3 × 15, 2 s en haut", "4′"),
];
const RENFO_A5: PlanBlock[] = [
  x("Bonds horizontaux", "3 × 5, pieds joints, réception tenue"),
  x("Fentes sautées", "3 × 5 par jambe"),
  b("Squats avec sac", "3 × 15, sac de 5 à 8 kg", "6′"),
  b("Fentes avant avec sac", "3 × 10 par jambe", "6′"),
  b("Montées de marche rapides", "3 × 20 s par jambe, monter vite, redescendre contrôlé", "5′"),
  b("Soulevé de terre sur une jambe", "3 × 12 par jambe", "6′"),
  b("Gainage avec rotations", "3 × 10 par côté", "5′"),
];
const RENFO_A6: PlanBlock[] = [
  x("Montée de marche explosive", "3 × 6 par jambe"),
  x("Squat sauté", "3 × 6, réception souple"),
  b("Squats sumo", "3 × 15, avec le sac", "6′"),
  b("Fentes arrière avec sac", "3 × 12 par jambe", "6′"),
  b("Step-up avec sac lesté", "3 × 12 par jambe", "6′"),
  b("Hip thrust sur canapé", "3 × 15, 1 s en haut", "5′"),
  b("Planche + touches d'épaules", "3 × 45 s", "5′"),
];
const RENFO_B5: PlanBlock[] = [
  x("Saut sur une jambe réception tenue", "3 × 4 par jambe"),
  x("Saut en contrebas réception tenue", "3 × 5, depuis une marche"),
  b("Descentes rapides contrôlées", "3 × 10 par jambe, vite mais sans à-coup", "5′"),
  b("Équilibre yeux fermés", "3 × 40 s par jambe", "5′"),
  b("Chevilles à l'élastique", "3 × 15 dans les 4 directions", "5′"),
  b("Ischios nordiques assistés", "3 × 8, descente lente", "5′"),
  b("Gainage dynamique", "3 × 40 s de mountain climbers", "4′"),
];
const RENFO_B6: PlanBlock[] = [
  x("Patineur", "3 × 6 par côté"),
  x("Bonds horizontaux", "3 × 4, pieds joints, réception tenue"),
  b("Squat bulgare", "3 × 10 par jambe, 3 s pour descendre", "6′"),
  b("Fentes marchées lentes", "3 × 12 pas par jambe", "6′"),
  b("Équilibre sur coussin", "3 × 45 s par jambe", "5′"),
  b("Superman", "3 × 15", "4′"),
  b("Gainage latéral dynamique", "3 × 15 par côté", "4′"),
];

const RENFO_VERSIONS: Record<Phase, [PlanBlock[], PlanBlock[]][]> = {
  Fondation: [[RENFO_A, RENFO_B], [RENFO_A2, RENFO_B2]],
  Développement: [[RENFO_A3, RENFO_B3], [RENFO_A4, RENFO_B4]],
  Spécifique: [[RENFO_A5, RENFO_B5], [RENFO_A6, RENFO_B6]],
  Affûtage: [[RENFO_A, RENFO_B]],
};

/** Les exercices du renfo A et B d'une semaine : la version alterne chaque semaine dans la phase. */
function renfoOf(weekIndex: number, phase: Phase): { a: PlanBlock[]; b: PlanBlock[] } {
  const firstOfPhase = WEEKS.findIndex((w) => w.phase === phase);
  const versions = RENFO_VERSIONS[phase];
  const [a, b2] = versions[(weekIndex - firstOfPhase) % versions.length];
  // La routine tibias tourne d'un renfo au suivant (lundi, mercredi, lundi…).
  const tibias = (n: number) => TIBIAS_VERSIONS[n % TIBIAS_VERSIONS.length];
  return { a: [...a, ...tibias(2 * weekIndex)], b: [...b2, ...tibias(2 * weekIndex + 1)] };
}

/** « squats sumo, fentes arrière… » pour le résumé de la séance. */
function renfoSummary(blocks: PlanBlock[]): string {
  const main = blocks.filter((bl) => !bl.group).map((bl) => bl.label.toLowerCase());
  return `explosivité, ${main.slice(0, 2).join(", ")}… + tibias`;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Séance coachée du club, le jeudi soir, sauf pendant les vacances scolaires
 * (zone B, académie de Nantes) et la semaine de course. Elle s'ajoute au
 * plan : le club travaille la vitesse, le plan garde côtes et seuil.
 */
export const CLUB_TITLE = "Séance club (coachée)";
/** Séance du jeudi les semaines sans club (vacances scolaires) : le fractionné du coach, en autonomie. */
export const THURSDAY_RUN_TITLE = "Fractionné VMA (sans club)";
/** Semaine du test VMA au club (jeudi 10 décembre). */
export const VMA_TEST_WEEK = 1;
const CLUB_KM = 11;
const SCHOOL_HOLIDAYS: [string, string][] = [
  ["2026-12-19", "2027-01-04"], // Noël
  ["2027-02-20", "2027-03-08"], // hiver, zone B
];

function hasClub(week: number, monday: string): boolean {
  if (week === WEEKS.length) return false;
  const thursday = addDays(monday, 3);
  return !SCHOOL_HOLIDAYS.some(([from, to]) => thursday >= from && thursday < to);
}

export const PLAN_WEEKS: PlanWeek[] = WEEKS.map((w, i) => {
  const monday = addDays(PLAN_START, i * 7);
  const club = hasClub(i + 1, monday);
  return {
    week: i + 1,
    phase: w.phase,
    monday,
    title: w.title,
    // Rempli plus bas, une fois les séances connues.
    km: 0,
    baseKm: 0,
    club,
    tip: w.tip,
    light: Boolean(w.light),
  };
});

/** Toutes les séances du plan, dans l'ordre de la semaine. */
export function plannedSessions(): PlannedSession[] {
  const out: PlannedSession[] = [];
  WEEKS.forEach((w, i) => {
    const week = i + 1;
    const q = QUALITY[i];
    const last = week === WEEKS.length;
    // Renfo : bloc principal + 8 min de routine tibias. À l'affûtage, 2 tours
    // seulement ; la semaine de course, un tour d'activation.
    const renfoRounds = w.phase !== "Affûtage" ? 3 : last ? 1 : 2;
    const renfoMinutes = w.phase === "Fondation" ? 38 : w.phase !== "Affûtage" ? 43 : last ? 20 : 30;
    const renfo = renfoOf(i, w.phase);
    const list: Omit<PlannedSession, "week" | "position">[] = [];

    const easy = last
      ? { title: "Footing tranquille", summary: `${w.easy} min · 6:45–7:15 /km`, why: "Deux jours avant la course : juste dérouler les jambes.", blocks: [{ label: "Endurance fondamentale", detail: "6:45–7:15 /km, en aisance respiratoire", duration: `${w.easy}′` }] }
      : footing(w.footing, w.easy, w.title.startsWith("Enchaînement"));
    list.push({
      kind: "course",
      ...easy,
      targetSeconds: minutes(w.easy),
      targetMeters: metersAt(minutes(w.easy), EASY_PACE),
      targetClimb: w.footing === "vallonne" && !last ? Math.round(w.easy * 1.5) : null,
    });

    list.push({
      kind: "renfo",
      title: "Renfo A · force & gainage",
      summary: last ? `${renfoMinutes} min · activation légère + tibias` : `${renfoMinutes} min · ${renfoSummary(renfo.a)}`,
      why: last
        ? "Semaine de course : un seul tour, pour garder les jambes réveillées sans les fatiguer."
        : "Des jambes et un tronc solides tiennent la foulée jusqu'au bout des 45 km.",
      blocks: inRounds(renfo.a, renfoRounds),
      targetSeconds: minutes(renfoMinutes),
      targetMeters: null,
      targetClimb: null,
    });

    list.push({
      kind: "course",
      title: q.title,
      summary: `${q.minutes} min · ${q.summary}`,
      why: q.why,
      blocks: q.blocks,
      targetSeconds: minutes(q.minutes),
      targetMeters: metersAt(minutes(q.minutes), QUALITY_PACE),
      targetClimb: q.climb,
    });

    if (!last) {
      list.push({
        kind: "renfo",
        title: "Renfo B · excentrique & proprio",
        summary: `${renfoMinutes} min · ${renfoSummary(renfo.b)}`,
        why: "Peu de dénivelé autour de toi : c'est ici que les cuisses apprennent à encaisser les descentes.",
        blocks: inRounds(renfo.b, renfoRounds),
        targetSeconds: minutes(renfoMinutes),
        targetMeters: null,
        targetClimb: null,
      });
    }

    if (week === WEEKS.length - 1) {
      list.push({
        kind: "course",
        title: "Semi d'Orvault",
        summary: `21,1 km · endurance active, ${ENDURANCE_ACTIVE} /km`,
        why: "À six jours du trail, le semi est une sortie longue encadrée : on ne le court pas à fond.",
        blocks: [
          { label: "Départ", detail: `laisse partir les autres, ${paceAt(0.63)} /km`, duration: "5 km" },
          { label: "Milieu", detail: `${ENDURANCE_ACTIVE} /km, en contrôle`, duration: "13 km" },
          { label: "Fin", detail: "tu peux accélérer un peu si tout va bien", duration: "3 km" },
        ],
        targetSeconds: minutes(130),
        targetMeters: 21100,
        targetClimb: null,
      });
    } else if (last) {
      list.push({
        kind: "course",
        title: "EcoTrail Paris · 45 km",
        summary: "samedi 20 mars · 10 h · Versailles → Iéna",
        why: "Le jour J. Pars lentement, marche les côtes raides, mange toutes les 40 min.",
        blocks: [
          { label: "Départ", detail: "plus lent que tu ne crois, ≈ 7:30 /km", duration: "10 km" },
          { label: "Cœur de course", detail: "allure régulière, ravitaillements sans traîner", duration: "25 km" },
          { label: "Final", detail: "s'il reste du jus, c'est maintenant", duration: "10 km" },
        ],
        targetSeconds: minutes(330),
        targetMeters: 45000,
        targetClimb: 800,
      });
    } else {
      list.push({
        kind: "course",
        ...longRun(w.sortie, w.long),
        targetSeconds: minutes(w.long),
        targetMeters: metersAt(minutes(w.long), LONG_PACE),
        targetClimb: w.longClimb,
      });
    }

    // Ajoutée en dernière position : les séances déjà enregistrées gardent la leur.
    if (PLAN_WEEKS[i].club && week === VMA_TEST_WEEK) {
      list.push({
        kind: "course",
        title: CLUB_TITLE,
        summary: "jeudi soir · test VMA avec le coach",
        why: "Le test donne ta vraie VMA : toutes les allures de seuil et de fractionné du plan en découlent. Arrive reposé : le renfo B passe au vendredi cette semaine.",
        blocks: [
          { label: "Échauffement du club", detail: "celui du coach, avec quelques accélérations", duration: "20′" },
          { label: "Test VMA", detail: "à fond jusqu'au bout ; note ton dernier palier (km/h) ou ta distance", duration: "15′" },
          { label: "Retour au calme", detail: "trot très lent puis marche", duration: "15′" },
        ],
        targetSeconds: minutes(50),
        targetMeters: 7000,
        targetClimb: null,
      });
    } else if (PLAN_WEEKS[i].club) {
      list.push({
        kind: "course",
        title: CLUB_TITLE,
        summary:
          week === WEEKS.length - 1
            ? "jeudi soir · 3 jours avant le semi : reste en dedans"
            : w.light
              ? "jeudi soir · semaine allégée : fais la séance sans forcer"
              : "jeudi soir · fractionné avec le coach",
        why: "Le fractionné encadré du club travaille la VMA ; le plan garde les côtes et le seuil pour le trail. Avec ta périostite, si les tibias tirent, dis-le au coach et lève le pied.",
        blocks: [
          { label: "Échauffement du club", detail: "celui du coach", duration: "20′" },
          { label: "Séance du coach", detail: `suis les consignes ; vers ${paceAt(1)}–${paceAt(0.95)} /km sur les fractions VMA`, duration: "40′" },
          { label: "Retour au calme", detail: "trot léger puis étirements", duration: "15′" },
        ],
        targetSeconds: minutes(75),
        targetMeters: CLUB_KM * 1000,
        targetClimb: null,
      });
    }

    // Pas de club (vacances scolaires) une semaine qui n'est ni allégée ni
    // d'affûtage : le fractionné VMA que ferait le coach, en autonomie.
    if (!PLAN_WEEKS[i].club && !w.light && w.phase !== "Affûtage") {
      const vma = THURSDAY_VMA[w.phase === "Fondation" ? 0 : w.phase === "Développement" ? 1 : 2];
      list.push({
        kind: "course",
        title: THURSDAY_RUN_TITLE,
        summary: `${vma.minutes} min · ${vma.summary} · pas de club (vacances)`,
        why: `Pas de club cette semaine : on garde son travail de VMA, en autonomie. ${vma.why} Sur terrain plat et souple (piste, chemin stabilisé) pour tes tibias ; si ça tire, passe en footing.`,
        blocks: vma.blocks,
        targetSeconds: minutes(vma.minutes),
        targetMeters: metersAt(minutes(vma.minutes), QUALITY_PACE),
        targetClimb: null,
      });
    }

    list.forEach((s, position) => out.push({ ...s, week, position }));
  });
  return out;
}

// Les km prévus d'une semaine sont ceux de ses séances de course.
{
  const sessions = plannedSessions();
  for (const w of PLAN_WEEKS) {
    const runs = sessions.filter((s) => s.week === w.week && s.kind === "course");
    const meters = (list: PlannedSession[]) => list.reduce((sum, s) => sum + (s.targetMeters ?? 0), 0);
    w.km = Math.round(meters(runs) / 1000);
    w.baseKm = Math.round(meters(runs.filter((s) => s.title !== CLUB_TITLE)) / 1000);
  }
}

function formatMinutes(total: number): string {
  if (total < 60) return `${total}′`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

export type Effort = "modéré" | "difficile" | "maximal";
export type CircuitItem = { label: string; perRound: string; note: string; effort: Effort };
export type CircuitKind = "explosif" | "main" | "tibias";
export type Circuit = { kind: CircuitKind; title: string; rounds: number; rest: string; items: CircuitItem[] };

/** Récup entre deux tours du bloc explosivité : il faut être frais pour sauter à fond. */
export const EXPLOSIVE_REST = "1 min 30";

/** L'effort attendu : à fond sur l'explosivité, contrôlé sur l'équilibre et les tibias. */
function effortOf(kind: CircuitKind, label: string): Effort {
  if (kind === "explosif") return "maximal";
  if (kind === "tibias" || /^(Équilibre|Chevilles)/.test(label)) return "modéré";
  return "difficile";
}

/** Récup entre deux tours du circuit de renfo. */
export const CIRCUIT_REST = "1 min";

/** Niveau de renfo : 1 à 3, plus de répétitions et moins de récup à chaque niveau, sans tour de plus. */
export const RENFO_LEVELS = 3;

/**
 * Durcit sans allonger : plus de répétitions (ou de secondes) par tour.
 * Niveau 1 : ×1,25 / +10 s ; niveau 2 : ×1,5 / +20 s ; niveau 3 : ×1,75 / +30 s.
 */
function harder(perRound: string, level: number): string {
  const step = Math.min(Math.max(level, 1), RENFO_LEVELS);
  const seconds = perRound.match(/^(\d+) s$/);
  if (seconds) return `${Number(seconds[1]) + 10 * step} s`;
  const reps = Number(perRound);
  return Number.isFinite(reps) ? String(Math.round(reps * (1 + 0.25 * step))) : perRound;
}

/**
 * Lit un renfo comme des circuits : « 3 × 15, descente lente » devient
 * 15 par tour (descente lente), et le nombre de tours est le plus fréquent
 * des « N × ». Le bloc explosivité d'abord, puis le bloc principal, puis la
 * routine tibias. Le niveau durcit le bloc principal seulement : l'explosivité
 * garde peu de répétitions (la qualité prime) et la routine tibias reste douce.
 * Renvoie null si un bloc ne suit pas ce format.
 */
export function renfoCircuits(blocks: PlanBlock[], level = 1): Circuit[] | null {
  const parsed = blocks.map((b) => {
    const m = b.detail.match(/^(\d+)\s*×\s*(\d+(?:\s*s\b)?)\s*,?\s*(.*)$/);
    if (!m) return null;
    const note = m[3].trim() === "chaque" ? (b.group === "tibias" ? "talons, puis pointes" : "face, puis chaque côté") : m[3].trim();
    return { kind: (b.group ?? "main") as CircuitKind, label: b.label, rounds: Number(m[1]), perRound: m[2].replace(/\s+/g, " "), note };
  });
  if (parsed.length === 0 || parsed.some((p) => p === null)) return null;
  const titles: Record<CircuitKind, string> = { explosif: "Explosivité", main: "Le bloc", tibias: "Tibias · anti-périostite" };
  const circuits: Circuit[] = [];
  for (const kind of ["explosif", "main", "tibias"] as const) {
    const list = parsed.filter((p) => p!.kind === kind);
    if (list.length === 0) continue;
    const counts = new Map<number, number>();
    for (const p of list) counts.set(p!.rounds, (counts.get(p!.rounds) ?? 0) + 1);
    const base = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    const main = kind === "main";
    circuits.push({
      kind,
      title: titles[kind],
      rounds: base,
      rest: kind === "explosif" ? EXPLOSIVE_REST : main ? (level >= 3 ? "45 s" : CIRCUIT_REST) : "30 s",
      items: list.map((p) => ({ label: p!.label, perRound: main ? harder(p!.perRound, level) : p!.perRound, note: p!.note, effort: effortOf(kind, p!.label) })),
    });
  }
  return circuits;
}

/**
 * Le mot du coach d'un renfo : comment aborder la séance, selon le renfo
 * (A force, B excentrique), la phase et le niveau.
 */
export function renfoCoachNote(session: { title: string; week: number }, level: number): string {
  const week = PLAN_WEEKS[session.week - 1];
  if (session.week === PLAN_WEEKS.length) {
    return "Semaine de course : un seul tour, tout en légèreté. Les sauts servent juste à réveiller les jambes, pas à les fatiguer.";
  }
  const explosive = "Sur l'explosivité, chaque répétition se fait à fond, avec une réception silencieuse : si tu ne peux plus sauter aussi haut, arrête le tour.";
  const shins = "Si un tibia tire pendant les sauts, remplace-les par le même mouvement sans décoller.";
  const focus = session.title.startsWith("Renfo B")
    ? "Ensuite, ralentis tout : c'est le freinage qui prépare tes cuisses aux descentes."
    : "Ensuite, des répétitions propres et appuyées : la force tient ta foulée jusqu'au bout.";
  const phase =
    week?.phase === "Affûtage"
      ? "Affûtage : on garde le rythme mais on ne cherche plus la fatigue."
      : level >= RENFO_LEVELS
        ? "Niveau max : récup courte, garde la qualité du geste jusqu'au dernier tour."
        : "Le renfo est au service de ta course : finis la séance avec de l'énergie, pas vidé.";
  return [explosive, focus, phase, shins].join(" ");
}

/** Jours de la semaine, à partir du lundi. */
export const WEEKDAYS_FR = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

/**
 * Le jour prévu d'une séance, en jours après le lundi de sa semaine :
 * lundi renfo A, mardi séance de qualité, mercredi renfo B, jeudi club,
 * vendredi repos, samedi footing (la veille de la sortie longue, comme en
 * trail), dimanche sortie longue. Le semi est un dimanche, l'EcoTrail un
 * samedi ; la semaine de course, le footing passe au jeudi.
 */
export function dayOffset(s: { week: number; position: number; title: string; kind: PlanKind }): number {
  if (s.title.startsWith("Renfo A")) return 0;
  // La veille du test VMA, pas de renfo excentrique : il passe au vendredi.
  if (s.title.startsWith("Renfo B")) return s.week === VMA_TEST_WEEK ? 4 : 2;
  if (s.title === CLUB_TITLE || s.title === THURSDAY_RUN_TITLE) return 3;
  if (s.title.startsWith("EcoTrail")) return 5;
  if (s.title === "Semi d'Orvault" || s.title === "Sortie longue") return 6;
  if (s.position === 0) return s.week === WEEKS.length ? 3 : 5;
  return 1;
}

/** Date prévue d'une séance (AAAA-MM-JJ). */
export function plannedDate(s: { week: number; position: number; title: string; kind: PlanKind }): string {
  return addDays(PLAN_WEEKS[s.week - 1].monday, dayOffset(s));
}
