import { query } from "@/lib/db";
import { createExercise } from "@/lib/exercises";
import { normalizeMuscles, type MuscleKey } from "@/lib/muscles";

/**
 * Les exercices des renfos du plan, en fiches de la bibliothèque : chaque
 * ligne de renfo ouvre sa fiche (pas-à-pas, muscles sur la planche
 * anatomique, illustration du mouvement). Les fiches sont créées à la
 * première visite, sous leur nom ; une fiche existante du même nom sert
 * telle quelle, et reçoit l'illustration si elle n'a pas encore d'image.
 */

/** Les illustrations vivent dans `public/illustrations`. */
const illustration = (slug: string | undefined) => (slug ? `/illustrations/${slug}.jpg` : null);

type PlanExercise = { label: string; image?: string; name: string; muscles: MuscleKey[]; equipment: string | null; description: string };

const EXERCISES: PlanExercise[] = [
  {
    label: "Squats",
    image: "squat",
    name: "Squat",
    muscles: ["quadriceps", "fessiers", "adducteurs"],
    equipment: null,
    description: "1. Pieds largeur d'épaules, pointes légèrement ouvertes.\n2. Descends comme pour t'asseoir sur une chaise, en 3 s, jusqu'à ce que les cuisses soient presque parallèles au sol.\n3. Remonte en poussant dans les talons.\n\nÀ surveiller : genoux dans l'axe des pieds (ils ne rentrent pas vers l'intérieur), dos droit, talons au sol.",
  },
  {
    label: "Fentes avant",
    image: "fentes-avant",
    name: "Fentes avant",
    muscles: ["quadriceps", "fessiers", "ischio-jambiers"],
    equipment: null,
    description: "1. Debout, fais un grand pas en avant.\n2. Descends jusqu'à ce que le genou arrière frôle le sol.\n3. Reviens en poussant sur le pied avant, puis change de jambe.\n\nÀ surveiller : le genou avant reste au-dessus de la cheville, le buste reste droit.",
  },
  {
    label: "Montées sur marche",
    image: "montees-sur-marche",
    name: "Montées sur marche",
    muscles: ["quadriceps", "fessiers", "mollets"],
    equipment: "Marche ou banc",
    description: "1. Pose un pied entier sur une marche ou un banc solide (hauteur genou au plus).\n2. Monte en poussant uniquement sur cette jambe, l'autre genou monte haut.\n3. Redescends lentement, toujours sur la même jambe. Fais toutes les répétitions, puis change.\n\nÀ surveiller : ne pas s'aider de la jambe au sol pour monter.",
  },
  {
    label: "Pont fessier",
    image: "pont-fessier",
    name: "Pont fessier",
    muscles: ["fessiers", "ischio-jambiers", "lombaires"],
    equipment: "Tapis",
    description: "1. Allongé sur le dos, genoux pliés, pieds à plat au sol largeur de hanches.\n2. Monte le bassin en serrant les fessiers jusqu'à aligner genoux, hanches et épaules.\n3. Tiens 1 s en haut, redescends lentement.\n\nÀ surveiller : ce sont les fessiers qui poussent, pas le bas du dos (ne creuse pas).",
  },
  {
    label: "Ischios (pont une jambe)",
    image: "pont-une-jambe",
    name: "Pont fessier une jambe",
    muscles: ["ischio-jambiers", "fessiers"],
    equipment: "Tapis",
    description: "1. Même position que le pont fessier, une jambe tendue en l'air.\n2. Monte le bassin en poussant sur le talon de la jambe au sol.\n3. Redescends lentement. Toutes les répétitions, puis change de jambe.\n\nÀ surveiller : le bassin reste horizontal, il ne bascule pas du côté de la jambe levée.",
  },
  {
    label: "Gainage face + côtés",
    image: "gainage",
    name: "Gainage face et côtés",
    muscles: ["abdominaux", "obliques", "lombaires", "epaules"],
    equipment: "Tapis",
    description: "Face : en appui sur les avant-bras et la pointe des pieds, corps droit comme une planche, ventre serré.\nCôté : sur un avant-bras, coude sous l'épaule, pieds empilés, bassin levé.\nEnchaîne face, côté droit, côté gauche.\n\nÀ surveiller : ni dos creusé ni fesses en l'air ; respire normalement.",
  },
  {
    label: "Gainage dynamique",
    image: "mountain-climbers",
    name: "Mountain climbers",
    muscles: ["abdominaux", "obliques", "epaules"],
    equipment: "Tapis",
    description: "1. En position de pompe, bras tendus, mains sous les épaules.\n2. Ramène vite un genou vers la poitrine, repose, puis l'autre, en alternance, comme si tu courais au sol.\n\nÀ surveiller : les fesses restent basses, les épaules au-dessus des mains.",
  },
  {
    label: "Mollets",
    image: "mollets",
    name: "Mollets sur marche",
    muscles: ["mollets"],
    equipment: "Marche ou banc",
    description: "1. Sur le bord d'une marche, l'avant des pieds en appui, talons dans le vide. Tiens-toi au mur.\n2. Monte sur la pointe des pieds le plus haut possible.\n3. Redescends lentement, talons sous le niveau de la marche.\n\nPlus dur : sur une seule jambe.",
  },
  {
    label: "Descentes de marche lentes",
    image: "descentes-de-marche",
    name: "Descentes de marche lentes",
    muscles: ["quadriceps", "fessiers"],
    equipment: "Marche ou banc",
    description: "1. Debout sur une marche, sur une jambe, l'autre pied dans le vide devant.\n2. Plie la jambe d'appui pour descendre l'autre talon vers le sol en 3 s.\n3. Effleure le sol sans t'y poser, remonte.\n\nÀ surveiller : le genou d'appui reste dans l'axe du pied. C'est l'exercice qui prépare les cuisses aux descentes.",
  },
  {
    label: "Squat bulgare",
    image: "squat-bulgare",
    name: "Squat bulgare",
    muscles: ["quadriceps", "fessiers", "adducteurs"],
    equipment: "Marche ou banc",
    description: "1. Dos à une chaise ou un banc, pose le dessus du pied arrière dessus.\n2. Descends lentement sur la jambe avant jusqu'à ce que la cuisse soit presque parallèle au sol.\n3. Remonte en poussant dans le talon avant. Toutes les répétitions, puis change.\n\nÀ surveiller : le genou avant ne part pas vers l'intérieur.",
  },
  {
    label: "Équilibre sur une jambe",
    image: "equilibre",
    name: "Équilibre sur une jambe",
    muscles: ["mollets", "fessiers"],
    equipment: null,
    description: "1. Debout sur une jambe, genou légèrement fléchi, l'autre pied décollé.\n2. Tiens 40 s sans poser le pied.\n3. Quand c'est facile : yeux fermés, ou sur un coussin.\n\nÀ surveiller : le bassin reste horizontal.",
  },
  {
    label: "Chevilles à l'élastique",
    image: "chevilles-elastique",
    name: "Chevilles à l'élastique",
    muscles: ["mollets"],
    equipment: "Élastique",
    description: "1. Assis jambe tendue, l'élastique passé autour de l'avant du pied.\n2. Pousse le pied vers l'avant, puis tire-le vers toi, puis vers l'intérieur et l'extérieur (l'élastique attaché sur le côté), contre la résistance.\n\nSans élastique : 1 min sur la pointe des pieds, 1 min sur les talons.",
  },
  {
    label: "Sauts légers",
    image: "sauts-legers",
    name: "Sauts légers",
    muscles: ["mollets", "quadriceps"],
    equipment: null,
    description: "1. Pieds joints, petits sauts sur l'avant du pied, genoux souples.\n2. Réception douce et silencieuse, rebondis aussitôt.\n\nÀ surveiller : arrête au moindre choc dans les genoux ou les tibias.",
  },
  // Bloc explosivité : peu de répétitions, à fond, réception souple.
  { label: "Squat sauté", name: "Squat sauté", muscles: ["quadriceps", "fessiers", "mollets"], equipment: null,
    description: "1. Pieds largeur d'épaules, descends en quart de squat.\n2. Saute le plus haut possible en lançant les bras.\n3. Reçois-toi sur l'avant du pied, genoux souples, et marque un temps avant la suivante.\n\nÀ surveiller : réception silencieuse, genoux dans l'axe. Tibia qui tire : fais le squat rapide sans décoller." },
  { label: "Montée de marche explosive", name: "Montée de marche explosive", muscles: ["quadriceps", "fessiers", "mollets"], equipment: "Marche ou banc",
    description: "1. Un pied sur une marche haute.\n2. Pousse fort sur ce pied pour monter le plus vite possible, genou opposé lancé haut.\n3. Redescends calmement et repars. Toutes les répétitions, puis change de jambe.\n\nC'est la poussée en côte, en accéléré." },
  { label: "Saut vertical réception tenue", name: "Saut vertical réception tenue", muscles: ["quadriceps", "fessiers", "mollets"], equipment: null,
    description: "1. Saute le plus haut possible.\n2. Reçois-toi pieds largeur de hanches, genoux fléchis, et reste immobile 2 s.\n\nOn apprend aux jambes à absorber le choc : c'est le geste des descentes." },
  { label: "Patineur", name: "Patineur", muscles: ["fessiers", "adducteurs", "quadriceps"], equipment: null,
    description: "1. Sur une jambe, bondis sur le côté pour te recevoir sur l'autre jambe.\n2. Tiens la réception 1 s, genou au-dessus du pied, puis repars dans l'autre sens.\n\nRenforce le moyen fessier et la stabilité de la cheville en appui latéral." },
  { label: "Hip thrust explosif", name: "Hip thrust explosif", muscles: ["fessiers", "ischio-jambiers"], equipment: "Canapé",
    description: "1. Haut du dos contre un canapé, pieds au sol.\n2. Monte le bassin d'un coup, le plus vite possible, en serrant les fessiers.\n3. Redescends en 2 s.\n\nLa vitesse de la poussée compte plus que le nombre." },
  { label: "Bonds latéraux", name: "Bonds latéraux sur une jambe", muscles: ["mollets", "fessiers", "tibias"], equipment: null,
    description: "1. Sur une jambe, bondis de côté par-dessus une ligne imaginaire.\n2. Reçois-toi sur la même jambe, stable, puis reviens.\n\nÀ surveiller : réception sur l'avant du pied, genou qui ne rentre pas. Arrête au moindre choc dans le tibia." },
  { label: "Fentes sautées", name: "Fentes sautées", muscles: ["quadriceps", "fessiers", "ischio-jambiers"], equipment: null,
    description: "1. En position de fente.\n2. Saute et inverse les jambes en l'air.\n3. Reçois-toi en fente, genou arrière près du sol, en amortissant.\n\nVersion plus douce : une fente rapide sans sauter." },
  { label: "Bonds horizontaux", name: "Bonds horizontaux", muscles: ["fessiers", "quadriceps", "ischio-jambiers"], equipment: null,
    description: "1. Pieds joints, bras en arrière.\n2. Saute le plus loin possible vers l'avant en lançant les bras.\n3. Reçois-toi pieds joints, genoux fléchis, et tiens la position avant de revenir.\n\nToute la chaîne de la poussée travaille ensemble." },
  { label: "Saut sur une jambe réception tenue", name: "Saut sur une jambe réception tenue", muscles: ["mollets", "quadriceps", "fessiers", "tibias"], equipment: null,
    description: "1. Sur une jambe, petit saut vers l'avant.\n2. Reçois-toi sur la même jambe et reste immobile 2 s, genou souple.\n\nLa cheville et la hanche apprennent à stabiliser chaque appui sur les chemins." },
  { label: "Saut en contrebas réception tenue", name: "Saut en contrebas réception tenue", muscles: ["quadriceps", "fessiers", "mollets"], equipment: "Marche",
    description: "1. Debout sur une marche basse.\n2. Laisse-toi tomber devant (sans sauter vers le haut).\n3. Reçois-toi sur les deux pieds, genoux fléchis, et fige la position 2 s.\n\nLe meilleur exercice pour apprendre aux cuisses à encaisser les descentes." },
  // Gammes (éducatifs de course), au temps.
  { label: "Montées de genoux", name: "Montées de genoux", muscles: ["quadriceps", "abdominaux", "mollets"], equipment: null,
    description: "20 s d'exercice, puis 40 s de trot pour revenir.\n\n1. Avance doucement en montant les genoux à hauteur de hanche, l'un après l'autre.\n2. Reste sur l'avant du pied, pas sur les talons.\n3. Buste droit, bras pliés à 90° qui accompagnent les jambes.\n\nÀ surveiller : la fréquence compte plus que la vitesse d'avancée. Ne te penche pas en arrière." },
  { label: "Talons-fesses", name: "Talons-fesses", muscles: ["ischio-jambiers", "mollets"], equipment: null,
    description: "20 s d'exercice, puis 40 s de trot pour revenir.\n\n1. Avance doucement en ramenant les talons vers les fesses à chaque pas.\n2. Genoux qui pointent vers le sol, sans monter devant.\n3. Appuis courts sur l'avant du pied, bras relâchés.\n\nÀ surveiller : rapide et souple, pas besoin de toucher les fesses." },
  { label: "Pas chassés", name: "Pas chassés", muscles: ["fessiers", "adducteurs", "mollets"], equipment: null,
    description: "20 s d'exercice (10 s face d'un côté, 10 s de l'autre), puis 40 s de trot.\n\n1. De profil, avance de côté : un pied s'écarte, l'autre vient le rejoindre sans le croiser.\n2. Reste sur l'avant du pied, genoux légèrement fléchis.\n3. Bras écartés ou qui se lèvent en rythme.\n\nÀ surveiller : les pieds ne se touchent pas et ne se croisent pas." },
  { label: "Foulées bondissantes", name: "Foulées bondissantes", muscles: ["fessiers", "quadriceps", "mollets"], equipment: null,
    description: "15 s d'exercice, puis 45 s de trot pour revenir.\n\n1. Cours en exagérant chaque foulée : pousse fort sur le pied d'appui pour bondir loin et un peu haut.\n2. Le genou avant monte, le bras opposé part devant.\n3. Reçois-toi sur l'avant du pied et rebondis aussitôt.\n\nÀ surveiller : amplitude, pas vitesse. Si un tibia tire, remplace par des montées de genoux." },
  { label: "Accélérations progressives", name: "Accélérations progressives", muscles: ["quadriceps", "ischio-jambiers", "mollets"], equipment: null,
    description: "20 s d'accélération, puis 40 s de marche.\n\n1. Pars en trottinant.\n2. Accélère progressivement pendant les 20 s jusqu'à environ 90 % de ta vitesse maximale.\n3. Reste relâché : épaules basses, mains ouvertes, mâchoire détendue.\n\nÀ surveiller : on ne sprinte pas à fond, on finit en contrôle." },
  // Variantes par phase (renfos variés).
  { label: "Squats sumo", name: "Squats sumo", muscles: ["adducteurs", "quadriceps", "fessiers"], equipment: null,
    description: "1. Pieds bien plus écartés que les épaules, pointes ouvertes vers l'extérieur.\n2. Descends en gardant le buste droit, genoux qui suivent les pointes.\n3. Remonte en poussant dans les talons.\n\nÀ surveiller : les genoux ne rentrent pas vers l'intérieur." },
  { label: "Fentes arrière", name: "Fentes arrière", muscles: ["quadriceps", "fessiers", "ischio-jambiers"], equipment: null,
    description: "1. Debout, recule une jambe d'un grand pas.\n2. Descends jusqu'à ce que le genou arrière frôle le sol.\n3. Reviens en poussant sur le talon avant.\n\nPlus douce pour les genoux que la fente avant : le genou avant reste au-dessus de la cheville." },
  { label: "Step-up latéral", name: "Step-up latéral", muscles: ["fessiers", "quadriceps"], equipment: "Marche ou banc",
    description: "1. De profil à une marche, pose le pied le plus proche dessus.\n2. Monte en poussant sur cette jambe, l'autre pied effleure la marche.\n3. Redescends lentement. Toutes les répétitions, puis change de côté.\n\nTravaille le moyen fessier, qui stabilise le bassin à chaque foulée." },
  { label: "Pont fessier pieds surélevés", name: "Pont fessier pieds surélevés", muscles: ["fessiers", "ischio-jambiers"], equipment: "Chaise",
    description: "1. Allongé sur le dos, talons posés sur une chaise, genoux pliés à 90°.\n2. Monte le bassin en serrant les fessiers, jusqu'à aligner épaules, hanches et genoux.\n3. Redescends lentement.\n\nPlus difficile que le pont au sol : les ischios travaillent aussi." },
  { label: "Planche + touches d'épaules", name: "Planche avec touches d'épaules", muscles: ["abdominaux", "obliques", "epaules"], equipment: "Tapis",
    description: "1. En position de pompe, bras tendus, pieds un peu écartés.\n2. Touche l'épaule opposée avec une main, puis l'autre, en alternance.\n\nÀ surveiller : le bassin ne bouge pas, ni rotation ni fesses en l'air." },
  { label: "Mollets sur une jambe", name: "Mollets sur une jambe", muscles: ["mollets"], equipment: "Marche ou banc",
    description: "1. Sur le bord d'une marche, sur un pied, talon dans le vide. Tiens-toi au mur.\n2. Monte sur la pointe le plus haut possible, puis redescends lentement sous le niveau de la marche.\n\nC'est la version difficile des mollets : elle prépare les tendons d'Achille aux montées." },
  { label: "Chaise contre le mur", name: "Chaise contre le mur", muscles: ["quadriceps", "fessiers"], equipment: null,
    description: "1. Dos contre un mur, descends jusqu'à avoir les cuisses parallèles au sol, genoux à 90°.\n2. Tiens la position, bras le long du corps.\n\nUn travail statique qui endurcit les cuisses, sans impact." },
  { label: "Fentes latérales", name: "Fentes latérales", muscles: ["adducteurs", "quadriceps", "fessiers"], equipment: null,
    description: "1. Pieds écartés, fléchis une jambe en poussant les fesses en arrière, l'autre reste tendue.\n2. Reviens au centre, puis l'autre côté.\n\nTravaille les adducteurs, souvent oubliés et très sollicités sur les sentiers." },
  { label: "Superman", name: "Superman", muscles: ["lombaires", "fessiers", "dorsaux"], equipment: "Tapis",
    description: "1. À plat ventre, bras tendus devant.\n2. Lève en même temps bras, poitrine et jambes de quelques centimètres, tiens 2 s.\n3. Repose doucement.\n\nRenforce le bas du dos, qui tient le buste droit en fin de course." },
  { label: "Gainage latéral dynamique", name: "Gainage latéral dynamique", muscles: ["obliques", "abdominaux", "fessiers"], equipment: "Tapis",
    description: "1. En gainage sur le côté, sur l'avant-bras, coude sous l'épaule, pieds empilés.\n2. Descends le bassin jusqu'à frôler le sol, puis remonte au-dessus de l'alignement.\n\nÀ surveiller : le corps reste dans un même plan, sans basculer en avant." },
  { label: "Fentes arrière avec sac", name: "Fentes arrière avec sac", muscles: ["quadriceps", "fessiers", "ischio-jambiers"], equipment: "Sac à dos lesté",
    description: "Les fentes arrière avec un sac à dos chargé (5 kg : bouteilles d'eau, livres).\n\n1. Recule une jambe, descends jusqu'à frôler le sol avec le genou arrière.\n2. Reviens en poussant sur le talon avant.\n\nÀ surveiller : le buste reste droit malgré le poids." },
  { label: "Step-up avec sac lesté", name: "Step-up avec sac lesté", muscles: ["quadriceps", "fessiers", "mollets"], equipment: "Marche ou banc, sac à dos lesté",
    description: "1. Sac chargé sur le dos, un pied entier sur une marche haute (hauteur de genou).\n2. Monte en poussant uniquement sur cette jambe.\n3. Redescends lentement. Toutes les répétitions, puis change.\n\nC'est la montée de trail, en plus dur." },
  { label: "Soulevé de terre sur une jambe", name: "Soulevé de terre sur une jambe", muscles: ["ischio-jambiers", "fessiers", "lombaires"], equipment: null,
    description: "1. Debout sur une jambe, genou légèrement fléchi.\n2. Penche le buste en avant, dos droit, en levant l'autre jambe derrière, jusqu'à être presque à l'horizontale.\n3. Remonte en serrant le fessier.\n\nTravaille ischios et équilibre : avec une bouteille d'eau dans chaque main pour corser." },
  { label: "Squat goblet avec sac", name: "Squat goblet avec sac", muscles: ["quadriceps", "fessiers", "abdominaux"], equipment: "Sac à dos lesté",
    description: "1. Tiens le sac chargé serré contre la poitrine, coudes vers le bas.\n2. Descends en squat profond, dos droit, talons au sol.\n3. Remonte en poussant dans les talons.\n\nLe poids devant aide à garder le buste droit." },
  { label: "Fentes marchées", name: "Fentes marchées", muscles: ["quadriceps", "fessiers", "ischio-jambiers"], equipment: null,
    description: "1. Fais une fente avant, puis enchaîne directement avec l'autre jambe en avançant.\n2. Avance ainsi sur 12 pas par jambe.\n\nÀ surveiller : genou avant au-dessus de la cheville, buste droit." },
  { label: "Hip thrust sur canapé", name: "Hip thrust sur canapé", muscles: ["fessiers", "ischio-jambiers"], equipment: "Canapé",
    description: "1. Haut du dos appuyé contre le bord d'un canapé, pieds au sol, genoux pliés.\n2. Monte le bassin jusqu'à l'horizontale en serrant fort les fessiers.\n3. Redescends lentement.\n\nLe meilleur exercice pour les fessiers, le moteur de la foulée en côte." },
  { label: "Descentes de marche hautes", name: "Descentes de marche hautes", muscles: ["quadriceps", "fessiers"], equipment: "Marche ou banc",
    description: "1. Debout sur une marche haute (ou un banc), sur une jambe.\n2. Plie la jambe d'appui pour descendre l'autre talon vers le sol en 4 s.\n3. Effleure le sol, remonte.\n\nPlus dur que la descente de marche : c'est l'exercice anti-courbatures des descentes." },
  { label: "Fentes marchées lentes", name: "Fentes marchées lentes", muscles: ["quadriceps", "fessiers"], equipment: null,
    description: "Les fentes marchées, avec une descente lente en 3 s à chaque pas.\n\nLe muscle freine en s'allongeant (travail excentrique), comme dans les descentes du trail." },
  { label: "Équilibre sur coussin", name: "Équilibre sur coussin", muscles: ["mollets", "fessiers", "tibias"], equipment: "Coussin",
    description: "1. Debout sur une jambe sur un coussin plié (ou une serviette roulée).\n2. Tiens la position, genou légèrement fléchi.\n\nLe support instable réveille les réflexes des chevilles : moins d'entorses sur les chemins." },
  { label: "Ischios nordiques assistés", name: "Ischios nordiques assistés", muscles: ["ischio-jambiers"], equipment: "Tapis, appui pour les pieds",
    description: "1. À genoux, chevilles coincées sous un canapé (ou tenues par quelqu'un).\n2. Bascule le corps droit vers l'avant le plus lentement possible.\n3. Rattrape-toi avec les mains, repousse pour revenir.\n\nTrès efficace contre les claquages des ischios. Commence doucement : courbatures garanties la première fois." },
  { label: "Équilibre yeux fermés", name: "Équilibre yeux fermés", muscles: ["mollets", "fessiers", "tibias"], equipment: null,
    description: "1. Debout sur une jambe, genou légèrement fléchi.\n2. Ferme les yeux et tiens la position.\n\nSans la vue, les chevilles et les hanches font tout le travail. Reste près d'un mur." },
  { label: "Squats avec sac", name: "Squats avec sac", muscles: ["quadriceps", "fessiers", "adducteurs"], equipment: "Sac à dos lesté",
    description: "Les squats, avec un sac à dos chargé (5 à 8 kg).\n\n1. Pieds largeur d'épaules, descends jusqu'à avoir les cuisses presque parallèles au sol.\n2. Remonte en poussant dans les talons.\n\nÀ surveiller : dos droit, genoux dans l'axe des pieds." },
  { label: "Fentes avant avec sac", name: "Fentes avant avec sac", muscles: ["quadriceps", "fessiers", "ischio-jambiers"], equipment: "Sac à dos lesté",
    description: "Les fentes avant, avec un sac à dos chargé.\n\n1. Grand pas en avant, descends jusqu'à frôler le sol avec le genou arrière.\n2. Reviens en poussant sur le pied avant." },
  { label: "Montées de marche rapides", name: "Montées de marche rapides", muscles: ["quadriceps", "fessiers", "mollets"], equipment: "Marche ou banc",
    description: "1. Un pied sur la marche, monte vite et explosif, genou de l'autre jambe qui monte haut.\n2. Redescends en contrôlant.\n3. Enchaîne pendant 20 s, puis change de jambe.\n\nDonne du dynamisme dans les côtes." },
  { label: "Gainage avec rotations", name: "Gainage avec rotations", muscles: ["obliques", "abdominaux", "epaules"], equipment: "Tapis",
    description: "1. En planche sur les avant-bras.\n2. Pivote sur le côté en gainage latéral, bras vers le ciel, puis reviens et pivote de l'autre côté.\n\nÀ surveiller : le bassin reste haut pendant la rotation." },
  { label: "Descentes rapides contrôlées", name: "Descentes rapides contrôlées", muscles: ["quadriceps", "fessiers"], equipment: "Marche ou banc",
    description: "1. Debout sur une marche, sur une jambe.\n2. Descends l'autre pied vers le sol vite, mais en freinant sans à-coup, puis remonte.\n\nPrépare les cuisses aux descentes rapides de fin de course. Arrête si le genou fait mal." },
  // Routines tibias 2 et 3.
  { label: "Relevés de pointes à l'élastique", name: "Relevés de pointes à l'élastique", muscles: ["tibias"], equipment: "Élastique",
    description: "1. Assis jambe tendue, l'élastique accroché devant toi (pied de table) et passé sur le dessus du pied.\n2. Tire la pointe du pied vers toi contre l'élastique, puis relâche lentement.\n\nRenforce le muscle devant le tibia, celui qui amortit la pose du pied." },
  { label: "Mollets assis lestés", name: "Mollets assis lestés", muscles: ["mollets"], equipment: "Chaise, sac à dos lesté",
    description: "1. Assis, pieds à plat, le sac chargé posé sur les genoux.\n2. Monte les talons le plus haut possible, redescends lentement.\n\nGenoux pliés, c'est le soléaire qui travaille : il soulage le tibia à chaque foulée." },
  { label: "Pied court (voûte plantaire)", name: "Pied court", muscles: ["tibias", "mollets"], equipment: null,
    description: "1. Debout ou assis, pied à plat.\n2. Sans plier les orteils, rapproche la base du gros orteil du talon pour creuser la voûte du pied. Tiens 5 s.\n\nRenforce les petits muscles du pied, qui soutiennent la voûte et soulagent le tibia." },
  { label: "Coquillage (clamshell)", name: "Coquillage", muscles: ["fessiers"], equipment: "Tapis",
    description: "1. Allongé sur le côté, genoux pliés, pieds joints.\n2. Ouvre le genou du dessus comme un coquillage, sans décoller les pieds ni basculer le bassin.\n3. Referme lentement.\n\nRenforce le moyen fessier, qui garde genou et pied dans l'axe." },
  { label: "Relevés de pointes sur une marche", name: "Relevés de pointes sur une marche", muscles: ["tibias"], equipment: "Marche",
    description: "1. Talons sur le bord d'une marche, l'avant du pied dans le vide. Tiens-toi au mur.\n2. Laisse descendre les pointes, puis relève-les le plus haut possible.\n\nUn travail plus ample du muscle devant le tibia." },
  { label: "Chaise + mollets", name: "Chaise et mollets", muscles: ["mollets", "quadriceps"], equipment: null,
    description: "1. Dos contre un mur en position de chaise, cuisses presque parallèles au sol.\n2. Monte sur la pointe des pieds, redescends, sans quitter la chaise.\n\nLe soléaire travaille genoux pliés, comme à l'impact de chaque foulée." },
  { label: "Serviette avec les orteils", name: "Serviette avec les orteils", muscles: ["tibias", "mollets"], equipment: "Serviette",
    description: "1. Assis, pied posé sur une serviette étalée au sol.\n2. Fronce la serviette vers toi avec les orteils, sans bouger le talon.\n\nRéveille les muscles du pied, souvent paresseux chez les coureurs." },
  { label: "Marche latérale à l'élastique", name: "Marche latérale à l'élastique", muscles: ["fessiers"], equipment: "Élastique",
    description: "1. Élastique autour des chevilles, genoux légèrement fléchis.\n2. Fais des pas de côté en gardant l'élastique tendu, puis reviens.\n\nRenforce les fessiers qui stabilisent le genou : moins de contraintes sur le tibia." },
  // Routine anti-périostite.
  {
    label: "Relevés de pointes",
    name: "Relevés de pointes",
    muscles: ["tibias"],
    equipment: null,
    description: "1. Dos et fesses contre un mur, talons à 30 cm du mur, jambes tendues.\n2. Relève les pointes de pieds le plus haut possible, talons au sol.\n3. Redescends lentement, sans poser complètement l'avant du pied, et recommence.\n\nÀ surveiller : ça brûle sur le devant du tibia, c'est normal. Plus dur : sur une jambe.",
  },
  {
    label: "Mollets genoux fléchis",
    name: "Mollets genoux fléchis",
    muscles: ["mollets"],
    equipment: "Marche ou banc",
    description: "1. Sur le bord d'une marche, sur une jambe, genou plié (environ 30°) et qui reste plié.\n2. Monte sur la pointe du pied, puis redescends lentement le talon sous le niveau de la marche.\n\nGenou plié, c'est le soléaire qui travaille : le muscle profond du mollet, qui amortit chaque foulée et soulage le tibia.",
  },
  {
    label: "Marche talons puis pointes",
    name: "Marche talons puis pointes",
    muscles: ["tibias", "mollets"],
    equipment: null,
    description: "1. Marche 30 s sur les talons, pointes de pieds relevées.\n2. Puis 30 s sur la pointe des pieds, talons hauts.\n\nÀ surveiller : petits pas, buste droit. Pieds nus sur un sol souple, c'est encore mieux.",
  },
  {
    label: "Abduction de hanche couché",
    name: "Abduction de hanche couché",
    muscles: ["fessiers"],
    equipment: "Tapis",
    description: "1. Allongé sur le côté, jambes tendues dans l'alignement du corps, tête posée sur le bras.\n2. Monte la jambe du dessus d'environ 40 cm, pointe de pied légèrement vers le bas, talon qui mène.\n3. Redescends lentement. Toutes les répétitions, puis change de côté.\n\nÀ surveiller : le bassin ne bascule pas en arrière. Ce muscle (moyen fessier) garde le genou et le pied dans l'axe à chaque foulée.",
  },
];

export type PlanExerciseLink = { id: string; muscles: MuscleKey[] };

/** Crée les fiches qui manquent ; renvoie, par libellé de bloc, la fiche à ouvrir. */
export async function planExerciseLinks(): Promise<Map<string, PlanExerciseLink>> {
  const rows = await query<{ id: string; name: string; muscles: string[]; image_url: string | null }>(
    `select id, name, muscles, image_url from exercises where lower(name) = any($1::text[])`,
    [EXERCISES.map((e) => e.name.toLowerCase())],
  );
  const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r]));
  const links = new Map<string, PlanExerciseLink>();
  for (const e of EXERCISES) {
    const found = byName.get(e.name.toLowerCase());
    if (found) {
      if (!found.image_url && e.image) {
        await query(`update exercises set image_url = $2 where id = $1`, [found.id, illustration(e.image)]);
      }
      links.set(e.label, { id: found.id, muscles: normalizeMuscles(found.muscles) });
      continue;
    }
    const id = await createExercise({
      name: e.name,
      description: e.description,
      imageUrl: illustration(e.image),
      category: "Musculaire",
      equipment: e.equipment,
      muscles: e.muscles,
    });
    links.set(e.label, { id, muscles: e.muscles });
  }
  return links;
}
