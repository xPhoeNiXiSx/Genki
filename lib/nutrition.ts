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
  { key: "petit-dej", label: "Matin" },
  { key: "midi", label: "Midi" },
  { key: "diner", label: "Soir" },
  { key: "collation", label: "Collations et récup" },
  { key: "sortie", label: "Avant et pendant l'effort" },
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

  // --- Matin (suite) -------------------------------------------------------
  { id: "overnight-oats", type: "petit-dej", name: "Overnight oats pomme-cannelle", minutes: 5, best: "préparé la veille : idéal avant le travail",
    ingredients: [i("Flocons d'avoine", 50, "g", "Féculents"), i("Lait", 150, "ml", "Crèmerie"), i("Yaourt nature", 1, "pot", "Crèmerie"), i("Pomme", 1, "", "Fruits et légumes"), i("Cannelle", 1, "pincée", "Épicerie")],
    steps: ["La veille : mélanger flocons, lait, yaourt et cannelle dans un bocal.", "Le matin : ajouter la pomme râpée."] },
  { id: "pancakes-avoine", type: "petit-dej", name: "Pancakes avoine-banane", minutes: 15, best: "le week-end, après la sortie longue",
    ingredients: [i("Flocons d'avoine", 60, "g", "Féculents"), i("Banane", 1, "", "Fruits et légumes"), i("Œufs", 2, "", "Protéines"), i("Lait", 50, "ml", "Crèmerie"), i("Sirop d'érable", 1, "c. à s.", "Épicerie")],
    steps: ["Mixer flocons, banane, œufs et lait.", "Cuire de petits pancakes 2 min par face. Un filet de sirop d'érable."] },
  { id: "tartine-avocat-oeuf", type: "petit-dej", name: "Tartine avocat et œuf poché", minutes: 10, best: "jour de renfo : bonnes graisses et protéines",
    ingredients: [i("Pain complet", 2, "tranches", "Féculents"), i("Avocat", 0.5, "", "Fruits et légumes"), i("Œufs", 1, "", "Protéines"), i("Citron", 0.25, "", "Fruits et légumes")],
    steps: ["Écraser l'avocat avec un trait de citron sur le pain grillé.", "Pocher l'œuf 3 min dans l'eau frémissante, le poser dessus."] },
  { id: "muesli-maison", type: "petit-dej", name: "Muesli, lait, fruit de saison", minutes: 2, best: "tous les jours, rapide",
    ingredients: [i("Muesli sans sucre ajouté", 60, "g", "Féculents"), i("Lait", 200, "ml", "Crèmerie"), i("Kiwi", 2, "", "Fruits et légumes")],
    steps: ["Verser le lait sur le muesli, ajouter les kiwis en morceaux (vitamine C, utile pour le fer)."] },
  { id: "fromage-blanc-fruits", type: "petit-dej", name: "Fromage blanc, flocons, miel, poire", minutes: 3, best: "matin léger avant un footing",
    ingredients: [i("Fromage blanc", 200, "g", "Crèmerie"), i("Flocons d'avoine", 30, "g", "Féculents"), i("Miel", 1, "c. à c.", "Épicerie"), i("Poire", 1, "", "Fruits et légumes")],
    steps: ["Mélanger fromage blanc, flocons et miel, ajouter la poire en dés."] },
  { id: "riz-au-lait", type: "petit-dej", name: "Riz au lait vanille (veille de course)", minutes: 30, best: "la veille ou le matin d'une sortie longue : glucides faciles",
    ingredients: [i("Riz rond", 60, "g", "Féculents"), i("Lait", 400, "ml", "Crèmerie"), i("Sucre", 1, "c. à s.", "Épicerie"), i("Vanille", 1, "gousse", "Épicerie")],
    steps: ["Cuire le riz dans le lait vanillé à feu doux 25 min en remuant.", "Sucrer, laisser tiédir. Se garde 3 jours au frais."] },

  // --- Midi (suite) ------------------------------------------------------
  { id: "salade-pates-poulet", type: "midi", name: "Salade de pâtes, poulet, pesto", minutes: 20, best: "la veille d'une sortie longue, à emporter",
    ingredients: [i("Pâtes", 100, "g", "Féculents"), i("Blanc de poulet", 1, "", "Protéines"), i("Tomates cerises", 100, "g", "Fruits et légumes"), i("Pesto", 1, "c. à s.", "Épicerie"), i("Mozzarella", 60, "g", "Crèmerie")],
    steps: ["Cuire les pâtes, les rafraîchir. Poêler le poulet en dés.", "Mélanger avec tomates, mozzarella et pesto."] },
  { id: "buddha-bowl", type: "midi", name: "Buddha bowl patate douce, pois chiches, épinards", minutes: 30, best: "jour facile : fibres et protéines végétales",
    ingredients: [i("Patate douce", 1, "", "Fruits et légumes"), i("Pois chiches cuits", 150, "g", "Féculents"), i("Épinards", 50, "g", "Fruits et légumes"), i("Houmous", 2, "c. à s.", "Épicerie"), i("Graines de courge", 1, "c. à s.", "Épicerie")],
    steps: ["Rôtir patate douce en cubes et pois chiches 25 min à 200 °C.", "Servir sur les épinards avec houmous et graines."] },
  { id: "croque-complet", type: "midi", name: "Croque complet jambon-fromage, salade", minutes: 10, best: "midi rapide un jour de renfo",
    ingredients: [i("Pain complet", 4, "tranches", "Féculents"), i("Jambon blanc", 2, "tranches", "Protéines"), i("Emmental râpé", 40, "g", "Crèmerie"), i("Salade", 1, "poignée", "Fruits et légumes")],
    steps: ["Garnir le pain de jambon et fromage, griller 5 min au four ou à la poêle.", "Servir avec la salade."] },
  { id: "riz-saute-oeuf", type: "midi", name: "Riz sauté aux légumes et œuf", minutes: 15, best: "avec un reste de riz : la veille d'une sortie",
    ingredients: [i("Riz", 80, "g", "Féculents"), i("Œufs", 2, "", "Protéines"), i("Petits pois surgelés", 80, "g", "Fruits et légumes"), i("Carotte", 1, "", "Fruits et légumes"), i("Sauce soja", 1, "c. à s.", "Épicerie")],
    steps: ["Faire sauter carotte en dés et petits pois 5 min.", "Ajouter le riz cuit, puis les œufs battus, remuer. Soja."] },
  { id: "taboule-quinoa", type: "midi", name: "Taboulé de quinoa, menthe, feta", minutes: 20, best: "à préparer pour deux midis",
    ingredients: [i("Quinoa", 80, "g", "Féculents"), i("Concombre", 0.5, "", "Fruits et légumes"), i("Tomate", 1, "", "Fruits et légumes"), i("Menthe", 1, "bouquet", "Fruits et légumes"), i("Feta", 50, "g", "Crèmerie"), i("Citron", 0.5, "", "Fruits et légumes")],
    steps: ["Cuire le quinoa, laisser refroidir.", "Ajouter concombre, tomate, menthe, feta, jus de citron et huile."] },
  { id: "soupe-lentilles", type: "midi", name: "Soupe de lentilles, pain complet", minutes: 30, best: "l'hiver, jour de repos : fer et chaleur",
    ingredients: [i("Lentilles vertes", 80, "g", "Féculents"), i("Carotte", 1, "", "Fruits et légumes"), i("Oignon", 0.5, "", "Fruits et légumes"), i("Bouillon de légumes", 1, "cube", "Épicerie"), i("Pain complet", 2, "tranches", "Féculents")],
    steps: ["Faire revenir oignon et carotte, ajouter lentilles, bouillon et 600 ml d'eau.", "Cuire 25 min, mixer à moitié. Servir avec le pain."] },
  { id: "omelette-pdt", type: "midi", name: "Tortilla pommes de terre-oignons", minutes: 30, best: "à manger chaude ou froide, deux parts",
    ingredients: [i("Pommes de terre", 300, "g", "Féculents"), i("Œufs", 4, "", "Protéines"), i("Oignon", 1, "", "Fruits et légumes"), i("Huile d'olive", 2, "c. à s.", "Épicerie")],
    steps: ["Cuire pommes de terre et oignon en fines tranches à la poêle 15 min.", "Verser les œufs battus, cuire à couvert 10 min."] },

  // --- Soir (suite) ------------------------------------------------------
  { id: "risotto-champignons", type: "diner", name: "Risotto champignons et poulet", minutes: 35, best: "veille de sortie longue : glucides digestes",
    ingredients: [i("Riz arborio", 90, "g", "Féculents"), i("Champignons", 150, "g", "Fruits et légumes"), i("Blanc de poulet", 1, "", "Protéines"), i("Bouillon de légumes", 1, "cube", "Épicerie"), i("Parmesan", 20, "g", "Crèmerie"), i("Oignon", 0.5, "", "Fruits et légumes")],
    steps: ["Faire revenir oignon et riz, mouiller de bouillon chaud louche par louche 18 min.", "Ajouter champignons et poulet poêlés, finir au parmesan."] },
  { id: "chili", type: "diner", name: "Chili con carne, riz", minutes: 40, best: "après le club : fer et glucides (deux parts)",
    ingredients: [i("Bœuf haché 5 %", 150, "g", "Protéines"), i("Haricots rouges cuits", 200, "g", "Féculents"), i("Tomates concassées", 400, "g", "Épicerie"), i("Riz", 80, "g", "Féculents"), i("Oignon", 1, "", "Fruits et légumes"), i("Épices chili", 1, "c. à c.", "Épicerie")],
    steps: ["Faire revenir oignon et bœuf, ajouter épices, tomates et haricots.", "Mijoter 25 min. Servir avec le riz."] },
  { id: "saumon-quinoa", type: "diner", name: "Saumon au four, quinoa, brocoli", minutes: 25, best: "oméga 3 pour la récup, une fois par semaine",
    ingredients: [i("Pavé de saumon", 1, "", "Protéines"), i("Quinoa", 70, "g", "Féculents"), i("Brocoli", 0.5, "", "Fruits et légumes"), i("Citron", 0.5, "", "Fruits et légumes")],
    steps: ["Saumon et brocoli en fleurettes au four 15 min à 200 °C, citron.", "Servir avec le quinoa."] },
  { id: "gratin-pates", type: "diner", name: "Gratin de pâtes, jambon, épinards", minutes: 30, best: "veille de sortie longue, réconfortant",
    ingredients: [i("Pâtes", 120, "g", "Féculents"), i("Jambon blanc", 2, "tranches", "Protéines"), i("Épinards", 100, "g", "Fruits et légumes"), i("Crème légère", 10, "cl", "Crèmerie"), i("Emmental râpé", 30, "g", "Crèmerie")],
    steps: ["Cuire les pâtes. Mélanger avec jambon, épinards tombés et crème.", "Parsemer de fromage, gratiner 15 min."] },
  { id: "dinde-semoule", type: "diner", name: "Escalope de dinde, semoule, ratatouille", minutes: 20, best: "soir de séance de qualité",
    ingredients: [i("Escalope de dinde", 1, "", "Protéines"), i("Semoule", 80, "g", "Féculents"), i("Ratatouille (bocal)", 250, "g", "Épicerie")],
    steps: ["Poêler l'escalope. Préparer la semoule à l'eau bouillante.", "Réchauffer la ratatouille, servir le tout."] },
  { id: "tofu-wok", type: "diner", name: "Wok de tofu, légumes et riz", minutes: 20, best: "soir végétarien, léger",
    ingredients: [i("Tofu ferme", 150, "g", "Protéines"), i("Riz", 80, "g", "Féculents"), i("Poivron", 1, "", "Fruits et légumes"), i("Brocoli", 0.5, "", "Fruits et légumes"), i("Sauce soja", 2, "c. à s.", "Épicerie")],
    steps: ["Cuire le riz. Dorer le tofu en cubes, réserver.", "Sauter les légumes 5 min, remettre le tofu, soja."] },
  { id: "pizza-maison", type: "diner", name: "Pizza maison légumes-mozzarella", minutes: 25, best: "samedi soir avant la sortie longue, sans trop de garniture grasse",
    ingredients: [i("Pâte à pizza", 1, "", "Féculents"), i("Coulis de tomate", 150, "g", "Épicerie"), i("Mozzarella", 125, "g", "Crèmerie"), i("Champignons", 100, "g", "Fruits et légumes"), i("Poivron", 1, "", "Fruits et légumes")],
    steps: ["Étaler la pâte, coulis, légumes émincés et mozzarella.", "Cuire 12 à 15 min à 240 °C."] },
  { id: "hachis-parmentier", type: "diner", name: "Hachis parmentier (deux parts)", minutes: 45, best: "le dimanche soir après la sortie longue",
    ingredients: [i("Pommes de terre", 500, "g", "Féculents"), i("Bœuf haché 5 %", 200, "g", "Protéines"), i("Lait", 100, "ml", "Crèmerie"), i("Oignon", 1, "", "Fruits et légumes"), i("Emmental râpé", 30, "g", "Crèmerie")],
    steps: ["Cuire les pommes de terre, écraser avec le lait.", "Faire revenir oignon et bœuf, couvrir de purée et fromage, gratiner 15 min."] },

  // --- Collations (suite) ---------------------------------------------------
  { id: "tartine-miel", type: "collation", name: "Tartine pain d'épices et banane", minutes: 1, best: "30 à 60 min avant une séance du soir",
    ingredients: [i("Pain d'épices", 2, "tranches", "Épicerie"), i("Banane", 1, "", "Fruits et légumes")],
    steps: ["Facile à digérer juste avant l'effort."] },
  { id: "fruits-secs", type: "collation", name: "Mélange fruits secs et oléagineux", minutes: 2, best: "à avoir dans le sac, au bureau",
    ingredients: [i("Abricots secs", 40, "g", "Épicerie"), i("Noix", 20, "g", "Épicerie"), i("Raisins secs", 20, "g", "Épicerie")],
    steps: ["Mélanger, garder dans une boîte. Les abricots secs apportent du fer."] },
  { id: "compote-biscuits", type: "collation", name: "Compote et biscuits secs", minutes: 1, best: "goûter avant le club du jeudi",
    ingredients: [i("Compote sans sucre ajouté", 1, "gourde", "Épicerie"), i("Biscuits secs (petit-beurre)", 4, "", "Épicerie")],
    steps: ["Glucides rapides et digestes avant l'effort."] },
  { id: "skyr-cereales", type: "collation", name: "Skyr, céréales, fruits rouges", minutes: 2, best: "récup du soir, riche en protéines",
    ingredients: [i("Skyr", 1, "pot", "Crèmerie"), i("Céréales complètes", 30, "g", "Féculents"), i("Fruits rouges surgelés", 80, "g", "Fruits et légumes")],
    steps: ["Mélanger. Les protéines du skyr aident les muscles la nuit."] },
  { id: "pain-fromage", type: "collation", name: "Pain complet, fromage, raisin", minutes: 2, best: "fin d'après-midi, jour de repos",
    ingredients: [i("Pain complet", 1, "tranche", "Féculents"), i("Comté", 30, "g", "Crèmerie"), i("Raisin", 100, "g", "Fruits et légumes")],
    steps: ["Une collation complète et simple."] },

  // --- Sortie (suite) -------------------------------------------------------
  { id: "boisson-effort", type: "sortie", name: "Boisson d'effort maison", minutes: 2, best: "sorties de plus de 1 h 30 ou par temps chaud",
    ingredients: [i("Jus de raisin", 200, "ml", "Épicerie"), i("Sel", 1, "pincée", "Épicerie")],
    steps: ["200 ml de jus de raisin + 300 ml d'eau + une pincée de sel dans une flasque de 500 ml.", "Environ 30 g de glucides et du sodium : à boire par petites gorgées sur une heure."] },
  { id: "cake-sale", type: "sortie", name: "Mini-cakes salés pour les longues sorties", minutes: 40, best: "sorties de 2 h 30 et plus : du salé change du sucré",
    ingredients: [i("Farine", 150, "g", "Épicerie"), i("Œufs", 3, "", "Protéines"), i("Lait", 100, "ml", "Crèmerie"), i("Dés de jambon", 100, "g", "Protéines"), i("Emmental râpé", 50, "g", "Crèmerie"), i("Levure chimique", 1, "sachet", "Épicerie")],
    steps: ["Mélanger farine, levure, œufs, lait, jambon et fromage.", "Cuire en moules à muffins 20 min à 180 °C. Se congèle."] },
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
  // matins
  "porridge", "porridge", "overnight-oats", "tartines-cacahuete", "muesli-maison", "omelette-matin", "avant-sortie",
  // midis
  "bowl-riz-poulet", "salade-pates-poulet", "buddha-bowl", "wrap-thon", "taboule-quinoa", "riz-saute-oeuf",
  // soirs
  "dahl", "saumon-quinoa", "chili", "soupe-pain-fromage", "risotto-champignons", "poulet-pdt", "wok-boeuf",
  // collations et sorties
  "lait-chocolat", "yaourt-fruit", "fruits-secs", "smoothie", "boules-energie",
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

// --- Conseils ----------------------------------------------------------------

export type AdviceSection = { id: string; title: string; intro: string; items: { title: string; text: string }[] };

/** Les conseils de la prépa, par thème. */
export const ADVICE: AdviceSection[] = [
  {
    id: "boire",
    title: "Boire",
    intro: "Combien, quand et quoi boire, au quotidien et pendant les sorties.",
    items: [
      { title: "Au quotidien", text: "1,5 à 2 L d'eau par jour, plus ce que tu perds en courant. Bois tout au long de la journée plutôt que beaucoup d'un coup. Repère simple : des urines claires." },
      { title: "Avant une sortie", text: "Un grand verre (300 à 500 ml) dans les 2 h qui précèdent, puis quelques gorgées juste avant de partir." },
      { title: "Pendant", text: "Moins d'1 h : rien d'obligatoire. Au-delà : 400 à 750 ml par heure selon la chaleur, par petites gorgées toutes les 15 à 20 min. N'attends pas d'avoir soif." },
      { title: "Sortie de plus de 1 h 30", text: "Ajoute du sel et des glucides : boisson d'effort (ou eau + jus + pincée de sel). Boire uniquement de l'eau en grande quantité sur plusieurs heures peut faire baisser le sodium." },
      { title: "Après", text: "Rebois environ 1,5 fois ce que tu as perdu : pèse-toi avant et après une sortie longue pour le savoir (1 kg perdu = 1,5 L à reboire sur quelques heures)." },
      { title: "Café et alcool", text: "Le café n'empêche pas de s'hydrater, mais pas après 14 h pour le sommeil. L'alcool ralentit la récupération : à éviter la veille et le soir d'une sortie longue." },
    ],
  },
  {
    id: "dormir",
    title: "Dormir",
    intro: "C'est la nuit que le corps répare et assimile l'entraînement.",
    items: [
      { title: "Combien", text: "7 h 30 à 9 h par nuit pendant la prépa, plus les semaines chargées. Les nuits courtes répétées font monter le risque de blessure." },
      { title: "Régularité", text: "Se coucher et se lever à peu près à la même heure, même le week-end : c'est ce qui compte le plus pour la qualité du sommeil." },
      { title: "Le soir", text: "Pas d'écran la dernière demi-heure, lumière tamisée, chambre fraîche (17-19 °C) et sombre. Un dîner pas trop tardif, au moins 2 h avant le coucher." },
      { title: "Séance du soir", text: "Après le club, il faut parfois 1 à 2 h pour redescendre : douche tiède, collation, et un moment calme avant de se coucher." },
      { title: "Sieste", text: "20 min en début d'après-midi aide à récupérer d'une nuit courte. Au-delà de 30 min, elle peut gêner la nuit suivante." },
      { title: "Avant la course", text: "La nuit qui compte, c'est l'avant-veille : la veille, le stress fait souvent mal dormir, ce n'est pas grave si les nuits d'avant étaient bonnes." },
      { title: "Ta montre", text: "Une VFC qui baisse ou une FC au repos qui monte plusieurs jours de suite : le corps encaisse mal. Dors plus, et le plan s'allège tout seul." },
    ],
  },
  {
    id: "manger",
    title: "Bien manger au quotidien",
    intro: "Pas de régime pendant une prépa : manger assez, varié, à heures régulières.",
    items: [
      { title: "L'assiette type", text: "La moitié en légumes, un quart en féculents (plus les jours chargés), un quart en protéines. Un fruit ou un laitage pour finir." },
      { title: "Protéines", text: "Une portion à chaque repas (œufs, viande, poisson, laitages, légumineuses, tofu). Elles reconstruisent les muscles, surtout après le renfo et les séances dures." },
      { title: "Glucides", text: "C'est le carburant de la course : féculents à chaque repas, un peu plus la veille et le jour des grosses séances, un peu moins les jours de repos." },
      { title: "Fer", text: "Les coureurs en manquent souvent (fatigue, essoufflement). Viande rouge 1 à 2 fois par semaine, lentilles, boudin noir, avec un fruit riche en vitamine C. Le thé et le café au repas gênent son absorption." },
      { title: "Bonnes graisses", text: "Poissons gras 1 à 2 fois par semaine (oméga 3, contre l'inflammation), huile d'olive ou de colza, noix, avocat." },
      { title: "Vitamine D", text: "L'hiver, on en manque presque tous : poissons gras, œufs, et parles-en à ton médecin pour une éventuelle supplémentation." },
      { title: "Manger assez", text: "Avec 4 sorties et 2 renfos par semaine, tu dépenses beaucoup. Manquer d'énergie fatigue, blesse (fractures de fatigue, périostite) et fait stagner." },
    ],
  },
  {
    id: "seances",
    title: "Autour des séances",
    intro: "Quoi manger avant, pendant et après l'entraînement.",
    items: [
      { title: "Avant", text: "Un repas 2 à 3 h avant, ou une petite collation digeste 30 à 60 min avant (banane, compote, pain d'épices). Peu de fibres et de gras juste avant." },
      { title: "Pendant", text: "Sortie de plus de 1 h 15 : 30 à 60 g de glucides par heure (un gel ou une boule d'énergie toutes les 40 min) à partir de la 45e minute. Sur les très longues sorties, on peut monter vers 60 à 90 g si l'estomac a été entraîné." },
      { title: "Entraîner l'estomac", text: "Le jour J, on ne mange que ce qu'on a testé : profite des sorties longues pour essayer gels, boissons et aliments solides du ravitaillement." },
      { title: "Après", text: "Dans l'heure : glucides + protéines (lait chocolaté, yaourt et fruit, smoothie), puis un vrai repas. C'est encore plus important quand une séance suit le lendemain." },
      { title: "Courir à jeun", text: "Possible pour un footing court et facile, jamais avant une séance dure ou une sortie longue." },
    ],
  },
  {
    id: "repos",
    title: "Repos et récupération",
    intro: "Le corps progresse pendant le repos, pas pendant la séance.",
    items: [
      { title: "Le jour off", text: "Au moins un jour sans course par semaine (le vendredi dans ton plan). Marcher, s'étirer doucement, c'est très bien ; rattraper une séance, non." },
      { title: "Semaines allégées", text: "Elles sont faites pour récupérer : moins de volume, même si tu te sens bien. C'est souvent après qu'on se sent le plus en forme." },
      { title: "Signes de fatigue", text: "Jambes lourdes plusieurs jours, sommeil agité, FC au repos plus haute de 5 battements, envie en baisse, petites douleurs qui reviennent : lève le pied 2 ou 3 jours." },
      { title: "Douleurs", text: "Une gêne qui disparaît en s'échauffant et ne revient pas : surveille. Une douleur qui augmente en courant, qui boite ou qui réveille la nuit : arrête et consulte. Pour la périostite : moins d'impact, glace 15 min, et la routine tibias." },
      { title: "Récupération active", text: "Le lendemain d'une grosse séance, 20 à 30 min de marche ou de vélo très facile aide plus que rester assis toute la journée." },
      { title: "Massage et étirements", text: "Rouleau de massage et étirements doux le soir des jours faciles. Pas d'étirements forcés juste après une séance dure." },
    ],
  },
  {
    id: "course",
    title: "La semaine de course",
    intro: "Arriver frais, plein et serein le 20 mars.",
    items: [
      { title: "Les 3 derniers jours", text: "Augmente un peu les féculents (pâtes, riz, pain, pommes de terre) et réduis les fibres (crudités, légumineuses) pour remplir les réserves sans gêne digestive." },
      { title: "La veille", text: "Dîner habituel et digeste, assez tôt. Rien de nouveau, pas d'alcool. Prépare ton sac, tes ravitos et ta tenue." },
      { title: "Le matin", text: "Petit-déjeuner testé à l'entraînement, 3 h avant le départ. Boire 500 ml d'ici le départ, puis quelques gorgées." },
      { title: "Pendant les 45 km", text: "Mange dès la première heure, toutes les 30 à 40 min, et bois à chaque ravitaillement. Le salé (cake, chips, bouillon) aide sur la deuxième moitié." },
      { title: "Après", text: "Bois, mange salé et sucré, puis un vrai repas. Quelques jours de marche et de repos avant de reprendre doucement." },
    ],
  },
];
