/**
 * Alimentation et sommeil de la prépa : recettes pour une personne, conseils
 * du jour selon la séance, et liste de courses. Repères généraux de
 * nutrition sportive pour l'endurance, pas un suivi de diététicien.
 */

export type MealType = "petit-dej" | "midi" | "diner" | "collation" | "sortie";
export type Aisle = "Fruits et légumes" | "Féculents" | "Protéines" | "Crèmerie" | "Épicerie";
export type Ingredient = { name: string; qty: number; unit: string; aisle: Aisle };
export type Recipe = {
  id: string;
  type: MealType;
  name: string;
  minutes: number;
  /** Quand c'est le plus utile dans la prépa. */
  best: string;
  ingredients: Ingredient[];
  steps: string[];
};

export const MEAL_TYPES: { key: MealType; label: string }[] = [
  { key: "petit-dej", label: "Petits-déjeuners" },
  { key: "midi", label: "Midis" },
  { key: "diner", label: "Dîners" },
  { key: "collation", label: "Collations et récup" },
  { key: "sortie", label: "Avant et pendant la sortie" },
];

export const AISLES: Aisle[] = ["Fruits et légumes", "Féculents", "Protéines", "Crèmerie", "Épicerie"];

const i = (name: string, qty: number, unit: string, aisle: Aisle): Ingredient => ({ name, qty, unit, aisle });

export const RECIPES: Recipe[] = [
  // --- Petits-déjeuners ---------------------------------------------------
  { id: "porridge", type: "petit-dej", name: "Porridge banane, miel, amandes", minutes: 8, best: "tous les jours, et le matin d'une sortie longue (2 h avant)",
    ingredients: [i("Flocons d'avoine", 60, "g", "Féculents"), i("Lait", 250, "ml", "Crèmerie"), i("Banane", 1, "", "Fruits et légumes"), i("Miel", 1, "c. à s.", "Épicerie"), i("Amandes", 15, "g", "Épicerie")],
    steps: ["Cuire les flocons dans le lait 4 à 5 min en remuant.", "Ajouter la banane en rondelles, le miel et les amandes concassées."] },
  { id: "tartines-cacahuete", type: "petit-dej", name: "Tartines beurre de cacahuète et banane", minutes: 5, best: "avant une séance de qualité ou le club",
    ingredients: [i("Pain complet", 3, "tranches", "Féculents"), i("Beurre de cacahuète", 1, "c. à s.", "Épicerie"), i("Banane", 1, "", "Fruits et légumes"), i("Jus d'orange", 200, "ml", "Épicerie")],
    steps: ["Toaster le pain, tartiner de beurre de cacahuète.", "Couvrir de rondelles de banane. Un verre de jus d'orange."] },
  { id: "omelette-matin", type: "petit-dej", name: "Œufs brouillés, pain complet, fruit", minutes: 8, best: "les jours de renfo ou de repos : plus de protéines",
    ingredients: [i("Œufs", 2, "", "Protéines"), i("Pain complet", 2, "tranches", "Féculents"), i("Pomme", 1, "", "Fruits et légumes")],
    steps: ["Brouiller les œufs à feu doux avec une pincée de sel.", "Servir avec le pain grillé et un fruit."] },
  { id: "yaourt-granola", type: "petit-dej", name: "Yaourt grec, granola, fruits rouges", minutes: 3, best: "matin pressé, ou après une sortie matinale",
    ingredients: [i("Yaourt grec", 1, "pot", "Crèmerie"), i("Granola", 50, "g", "Féculents"), i("Fruits rouges surgelés", 100, "g", "Fruits et légumes")],
    steps: ["Verser le yaourt, ajouter le granola et les fruits (décongelés au micro-ondes 30 s)."] },

  // --- Midis -------------------------------------------------------------
  { id: "bowl-riz-poulet", type: "midi", name: "Bowl riz, poulet, avocat, légumes", minutes: 20, best: "après une séance de qualité : recharge et récup",
    ingredients: [i("Riz", 80, "g", "Féculents"), i("Blanc de poulet", 1, "", "Protéines"), i("Avocat", 0.5, "", "Fruits et légumes"), i("Carotte", 1, "", "Fruits et légumes"), i("Concombre", 0.5, "", "Fruits et légumes"), i("Sauce soja", 1, "c. à s.", "Épicerie")],
    steps: ["Cuire le riz. Poêler le poulet en lamelles avec la sauce soja.", "Disposer riz, poulet, avocat, carotte râpée et concombre."] },
  { id: "salade-lentilles", type: "midi", name: "Salade de lentilles, feta, œuf", minutes: 15, best: "jour facile : fer et protéines végétales",
    ingredients: [i("Lentilles vertes cuites", 200, "g", "Féculents"), i("Feta", 50, "g", "Crèmerie"), i("Œufs", 1, "", "Protéines"), i("Tomates cerises", 100, "g", "Fruits et légumes"), i("Échalote", 1, "", "Fruits et légumes"), i("Huile d'olive", 1, "c. à s.", "Épicerie")],
    steps: ["Cuire l'œuf 9 min, l'écaler.", "Mélanger lentilles, tomates, échalote émincée, feta, huile et vinaigre. L'œuf par-dessus."] },
  { id: "wrap-thon", type: "midi", name: "Wraps thon, crudités, fromage frais", minutes: 10, best: "midi au travail, la veille d'une sortie",
    ingredients: [i("Galettes de blé", 2, "", "Féculents"), i("Thon au naturel", 1, "boîte", "Protéines"), i("Fromage frais", 40, "g", "Crèmerie"), i("Salade", 1, "poignée", "Fruits et légumes"), i("Tomate", 1, "", "Fruits et légumes")],
    steps: ["Tartiner les galettes de fromage frais.", "Garnir de thon émietté, salade et tomate, rouler."] },
  { id: "quinoa-pois-chiches", type: "midi", name: "Quinoa, pois chiches, légumes rôtis", minutes: 30, best: "à préparer le dimanche pour deux midis",
    ingredients: [i("Quinoa", 80, "g", "Féculents"), i("Pois chiches cuits", 150, "g", "Féculents"), i("Courgette", 1, "", "Fruits et légumes"), i("Poivron", 1, "", "Fruits et légumes"), i("Huile d'olive", 1, "c. à s.", "Épicerie"), i("Cumin", 1, "pincée", "Épicerie")],
    steps: ["Rôtir courgette et poivron en dés 20 min à 200 °C avec huile et cumin.", "Cuire le quinoa, mélanger avec les pois chiches et les légumes."] },

  // --- Dîners ------------------------------------------------------------
  { id: "pates-saumon", type: "diner", name: "Pâtes complètes au saumon et courgettes", minutes: 25, best: "la veille d'une sortie longue : plein de glucides",
    ingredients: [i("Pâtes complètes", 120, "g", "Féculents"), i("Pavé de saumon", 1, "", "Protéines"), i("Courgette", 1, "", "Fruits et légumes"), i("Citron", 0.5, "", "Fruits et légumes"), i("Parmesan", 20, "g", "Crèmerie")],
    steps: ["Cuire les pâtes. Poêler la courgette en dés.", "Ajouter le saumon en morceaux 5 min.", "Mélanger avec les pâtes, citron et parmesan."] },
  { id: "curry-poulet", type: "diner", name: "Curry de poulet coco, riz, haricots verts", minutes: 25, best: "après une séance de qualité ou le club",
    ingredients: [i("Blanc de poulet", 1, "", "Protéines"), i("Riz", 80, "g", "Féculents"), i("Lait de coco", 100, "ml", "Épicerie"), i("Haricots verts surgelés", 150, "g", "Fruits et légumes"), i("Pâte de curry", 1, "c. à c.", "Épicerie"), i("Oignon", 0.5, "", "Fruits et légumes")],
    steps: ["Cuire le riz. Faire revenir l'oignon et le poulet en dés.", "Ajouter curry, lait de coco et haricots, laisser mijoter 10 min."] },
  { id: "dahl", type: "diner", name: "Dahl de lentilles corail, œuf mollet", minutes: 25, best: "jour de renfo : fer et protéines",
    ingredients: [i("Lentilles corail", 80, "g", "Féculents"), i("Lait de coco", 100, "ml", "Épicerie"), i("Tomates concassées", 200, "g", "Épicerie"), i("Œufs", 1, "", "Protéines"), i("Oignon", 0.5, "", "Fruits et légumes"), i("Épices (curry, cumin)", 1, "c. à c.", "Épicerie")],
    steps: ["Faire revenir l'oignon et les épices, ajouter lentilles, tomates, coco et 200 ml d'eau.", "Cuire 15 min. Servir avec un œuf mollet (6 min)."] },
  { id: "wok-boeuf", type: "diner", name: "Wok de bœuf, nouilles et brocoli", minutes: 20, best: "après le fractionné : fer et récup",
    ingredients: [i("Bœuf émincé", 120, "g", "Protéines"), i("Nouilles", 80, "g", "Féculents"), i("Brocoli", 0.5, "", "Fruits et légumes"), i("Carotte", 1, "", "Fruits et légumes"), i("Sauce soja", 2, "c. à s.", "Épicerie"), i("Gingembre", 1, "petit morceau", "Fruits et légumes")],
    steps: ["Cuire les nouilles. Sauter le bœuf à feu vif 2 min, réserver.", "Sauter brocoli et carotte 5 min avec gingembre et soja, remettre bœuf et nouilles."] },
  { id: "omelette-patate-douce", type: "diner", name: "Omelette, patate douce rôtie, épinards", minutes: 30, best: "jour de renfo ou de repos",
    ingredients: [i("Œufs", 3, "", "Protéines"), i("Patate douce", 1, "", "Fruits et légumes"), i("Épinards", 100, "g", "Fruits et légumes"), i("Huile d'olive", 1, "c. à s.", "Épicerie")],
    steps: ["Rôtir la patate douce en cubes 25 min à 200 °C.", "Faire tomber les épinards, ajouter les œufs battus, cuire en omelette."] },
  { id: "soupe-pain-fromage", type: "diner", name: "Soupe de légumes, pain complet, fromage", minutes: 30, best: "jour de repos : léger mais complet",
    ingredients: [i("Légumes à soupe (poireau, carotte, pomme de terre)", 500, "g", "Fruits et légumes"), i("Pain complet", 2, "tranches", "Féculents"), i("Comté", 40, "g", "Crèmerie")],
    steps: ["Cuire les légumes 25 min dans 1 L d'eau salée, mixer (2 portions).", "Servir avec pain et fromage."] },
  { id: "cabillaud-riz", type: "diner", name: "Papillote de cabillaud, riz, carottes", minutes: 25, best: "deux jours avant la course : digeste",
    ingredients: [i("Dos de cabillaud", 1, "", "Protéines"), i("Riz", 80, "g", "Féculents"), i("Carotte", 2, "", "Fruits et légumes"), i("Citron", 0.5, "", "Fruits et légumes")],
    steps: ["Cuire le riz. Poisson et carottes en fines rondelles en papillote, citron, 15 min à 200 °C."] },
  { id: "poulet-pdt", type: "diner", name: "Poulet rôti, pommes de terre, salade", minutes: 40, best: "le soir de la sortie longue : récup",
    ingredients: [i("Cuisse de poulet", 1, "", "Protéines"), i("Pommes de terre", 300, "g", "Féculents"), i("Salade", 1, "poignée", "Fruits et légumes"), i("Huile d'olive", 1, "c. à s.", "Épicerie")],
    steps: ["Rôtir le poulet et les pommes de terre en quartiers 35 min à 200 °C.", "Servir avec la salade."] },

  // --- Collations et récup ----------------------------------------------
  { id: "lait-chocolat", type: "collation", name: "Lait chocolaté de récup", minutes: 1, best: "dans l'heure après une séance dure ou une sortie longue",
    ingredients: [i("Lait", 300, "ml", "Crèmerie"), i("Cacao en poudre", 1, "c. à s.", "Épicerie")],
    steps: ["Mélanger. Glucides et protéines dans le bon rapport pour récupérer."] },
  { id: "yaourt-fruit", type: "collation", name: "Yaourt, fruit, poignée d'amandes", minutes: 2, best: "goûter des jours d'entraînement",
    ingredients: [i("Yaourt nature", 1, "pot", "Crèmerie"), i("Pomme", 1, "", "Fruits et légumes"), i("Amandes", 15, "g", "Épicerie")],
    steps: ["Tout simplement."] },
  { id: "smoothie", type: "collation", name: "Smoothie banane, avoine, cacao", minutes: 3, best: "récup après le club du jeudi soir",
    ingredients: [i("Lait", 250, "ml", "Crèmerie"), i("Banane", 1, "", "Fruits et légumes"), i("Flocons d'avoine", 30, "g", "Féculents"), i("Cacao en poudre", 1, "c. à c.", "Épicerie")],
    steps: ["Mixer le tout."] },

  // --- Avant et pendant la sortie ---------------------------------------
  { id: "avant-sortie", type: "sortie", name: "Pain blanc, miel, banane (2 h avant)", minutes: 3, best: "avant une sortie longue ou une course",
    ingredients: [i("Pain blanc", 3, "tranches", "Féculents"), i("Miel", 1, "c. à s.", "Épicerie"), i("Banane", 1, "", "Fruits et légumes")],
    steps: ["Rien de nouveau avant une sortie longue : toujours le même petit-déjeuner, 2 h avant."] },
  { id: "boules-energie", type: "sortie", name: "Boules d'énergie dattes-amandes", minutes: 15, best: "à emporter sur les sorties de plus de 1 h 30 (une toutes les 40 min)",
    ingredients: [i("Dattes dénoyautées", 150, "g", "Épicerie"), i("Amandes", 80, "g", "Épicerie"), i("Flocons d'avoine", 40, "g", "Féculents"), i("Cacao en poudre", 1, "c. à s.", "Épicerie")],
    steps: ["Mixer dattes, amandes, flocons et cacao.", "Former 10 boules, garder au frais une semaine."] },
  { id: "gels", type: "sortie", name: "Gels et pâtes de fruits du commerce", minutes: 0, best: "à tester sur les sorties longues : ce que tu prendras le jour J",
    ingredients: [i("Gels énergétiques", 4, "", "Épicerie"), i("Pâtes de fruits", 6, "", "Épicerie")],
    steps: ["Après 1 h : 30 à 60 g de glucides par heure (un gel ou deux pâtes de fruits toutes les 40 min), avec de l'eau."] },
];

export function recipe(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}

/** Une semaine type, pour remplir la liste de courses d'un coup. */
export const STARTER_WEEK = [
  "porridge", "porridge", "porridge", "tartines-cacahuete", "tartines-cacahuete", "omelette-matin", "avant-sortie",
  "bowl-riz-poulet", "salade-lentilles", "wrap-thon", "wrap-thon", "quinoa-pois-chiches",
  "omelette-patate-douce", "curry-poulet", "dahl", "wok-boeuf", "soupe-pain-fromage", "pates-saumon", "poulet-pdt",
  "lait-chocolat", "yaourt-fruit", "yaourt-fruit", "smoothie", "boules-energie",
];

export type ShoppingItem = { key: string; name: string; qty: number; unit: string; aisle: Aisle };

/** Additionne les ingrédients des recettes choisies (même nom, même unité). */
export function shoppingList(recipeIds: string[]): ShoppingItem[] {
  const items = new Map<string, ShoppingItem>();
  for (const id of recipeIds) {
    const r = recipe(id);
    if (!r) continue;
    for (const ing of r.ingredients) {
      const key = `${ing.name}|${ing.unit}`;
      const current = items.get(key);
      if (current) current.qty += ing.qty;
      else items.set(key, { key, name: ing.name, qty: ing.qty, unit: ing.unit, aisle: ing.aisle });
    }
  }
  // Un demi-avocat dans une recette, c'est un avocat à acheter.
  for (const item of items.values()) if (item.unit === "") item.qty = Math.ceil(item.qty);
  return [...items.values()].sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.name.localeCompare(b.name, "fr"));
}

/** « 2,5 », « 300 g », « 2 tranches ». */
export function quantity(item: Pick<ShoppingItem, "qty" | "unit">): string {
  const q = Math.round(item.qty * 10) / 10;
  return `${String(q).replace(".", ",")}${item.unit ? ` ${item.unit}` : ""}`;
}

// --- Conseils du jour ------------------------------------------------------

export type DayKind = "veille" | "longue" | "dure" | "renfo" | "facile" | "repos";

export type DayAdvice = {
  kind: DayKind;
  title: string;
  idea: string;
  moments: { when: string; what: string; detail: string; recipe?: string }[];
  sleepHours: string;
};

/** Ce qu'on mange et quand, selon la séance du jour (et celle du lendemain). */
export function dayAdvice(kind: DayKind): DayAdvice {
  switch (kind) {
    case "veille":
      return { kind, title: "Veille de sortie longue", idea: "Faire le plein de glucides pour demain, et boire régulièrement dans la journée.", sleepHours: "8 h",
        moments: [
          { when: "midi", what: "Repas normal, un peu plus de féculents", detail: "Riz, pâtes ou pain en plus ; légumes cuits plutôt que crudités.", recipe: "wrap-thon" },
          { when: "16 h", what: "Collation", detail: "Banane et quelques amandes, un grand verre d'eau.", recipe: "yaourt-fruit" },
          { when: "dîner", what: "Grosse part de féculents", detail: "Évite le très gras, l'alcool et les plats nouveaux.", recipe: "pates-saumon" },
          { when: "demain", what: "Petit-déjeuner 2 h avant", detail: "Toujours le même, rien de nouveau.", recipe: "avant-sortie" },
        ] };
    case "longue":
      return { kind, title: "Jour de sortie longue", idea: "Partir avec un réservoir plein, manger pendant si ça dure, et récupérer dans l'heure.", sleepHours: "8 h",
        moments: [
          { when: "2 h avant", what: "Petit-déjeuner habituel", detail: "Facile à digérer, avec un café si tu en prends d'habitude.", recipe: "avant-sortie" },
          { when: "pendant", what: "Boire et manger", detail: "Eau toutes les 20 min ; au-delà d'1 h 30, un gel ou une boule d'énergie toutes les 40 min.", recipe: "boules-energie" },
          { when: "dans l'heure", what: "Récup", detail: "Glucides + protéines tout de suite, puis un vrai repas.", recipe: "lait-chocolat" },
          { when: "dîner", what: "Repas complet", detail: "Protéines, féculents, légumes : c'est maintenant que les muscles se reconstruisent.", recipe: "poulet-pdt" },
        ] };
    case "dure":
      return { kind, title: "Jour de séance intense", idea: "Des glucides avant pour avoir du peps, des protéines après pour récupérer.", sleepHours: "7 h 30 à 8 h",
        moments: [
          { when: "matin", what: "Petit-déjeuner glucides", detail: "Pain ou flocons, fruit.", recipe: "tartines-cacahuete" },
          { when: "2-3 h avant", what: "Dernier repas", detail: "Léger et digeste avant le fractionné : pas de gros repas juste avant.", recipe: "bowl-riz-poulet" },
          { when: "après", what: "Récup", detail: "Dans l'heure : lait chocolaté ou smoothie.", recipe: "smoothie" },
          { when: "dîner", what: "Recharger", detail: "Féculents et protéines (le fer aide aussi).", recipe: "wok-boeuf" },
        ] };
    case "renfo":
      return { kind, title: "Jour de renfo", idea: "Les muscles travaillent : une portion de protéines à chaque repas.", sleepHours: "7 h 30",
        moments: [
          { when: "matin", what: "Petit-déjeuner protéiné", detail: "Œufs ou yaourt grec.", recipe: "omelette-matin" },
          { when: "midi", what: "Assiette équilibrée", detail: "Féculents, légumes, protéines.", recipe: "salade-lentilles" },
          { when: "après le renfo", what: "Collation", detail: "Yaourt et fruit.", recipe: "yaourt-fruit" },
          { when: "dîner", what: "Protéines et fer", detail: "Œufs, lentilles, viande ou poisson.", recipe: "dahl" },
        ] };
    case "facile":
      return { kind, title: "Jour de footing", idea: "Une journée normale et équilibrée : pas besoin de manger plus.", sleepHours: "7 h 30",
        moments: [
          { when: "matin", what: "Petit-déjeuner habituel", detail: "Flocons ou pain, fruit, laitage.", recipe: "porridge" },
          { when: "midi", what: "Assiette équilibrée", detail: "Moitié légumes, un quart féculents, un quart protéines.", recipe: "quinoa-pois-chiches" },
          { when: "dîner", what: "Repas complet", detail: "Féculents si un entraînement suit le lendemain.", recipe: "curry-poulet" },
        ] };
    default:
      return { kind, title: "Jour de repos", idea: "Le corps assimile l'entraînement : mange normalement, dors bien, bois.", sleepHours: "7 h 30 à 8 h",
        moments: [
          { when: "matin", what: "Petit-déjeuner complet", detail: "Pas besoin de sauter de repas : le repos aussi demande de l'énergie.", recipe: "yaourt-granola" },
          { when: "midi", what: "Riche en légumes", detail: "Et une portion de protéines.", recipe: "salade-lentilles" },
          { when: "dîner", what: "Léger mais complet", detail: "Soupe, pain, fromage.", recipe: "soupe-pain-fromage" },
        ] };
  }
}

/** Repères de toute la prépa. */
export const BASICS: { name: string; value: string }[] = [
  { name: "Protéines", value: "une portion à chaque repas" },
  { name: "Eau", value: "1,5 à 2 L par jour, plus les sorties" },
  { name: "Fer", value: "viande rouge, lentilles, boudin noir ; avec un fruit (vitamine C)" },
  { name: "Vitamine D", value: "l'hiver : poissons gras, œufs, un peu de soleil" },
  { name: "Café", value: "pas après 14 h, pour le sommeil" },
  { name: "Sommeil", value: "7 h 30 à 8 h, à heures régulières" },
];
