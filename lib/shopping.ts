import { query } from "@/lib/db";
import { recipe, STARTER_WEEK } from "@/lib/nutrition";

/** Les recettes mises dans la liste de courses, dans l'ordre d'ajout. */
export async function listShoppingRecipes(): Promise<{ id: string; recipeId: string }[]> {
  const rows = await query<{ id: string; recipe_id: string }>(`select id, recipe_id from shopping_recipes order by added_at, id`);
  return rows.filter((r) => recipe(r.recipe_id)).map((r) => ({ id: r.id, recipeId: r.recipe_id }));
}

export async function addShoppingRecipes(ids: string[]): Promise<void> {
  const known = ids.filter((id) => recipe(id));
  if (known.length === 0) return;
  await query(`insert into shopping_recipes (recipe_id) select unnest($1::text[])`, [known]);
}

export async function addStarterWeek(): Promise<void> {
  await addShoppingRecipes(STARTER_WEEK);
}

export async function removeShoppingRecipe(entryId: string): Promise<void> {
  await query(`delete from shopping_recipes where id = $1`, [entryId]);
}

/** Vide la liste : recettes et articles cochés. */
export async function clearShopping(): Promise<void> {
  await query(`delete from shopping_recipes`);
  await query(`delete from shopping_checked`);
}

export async function listCheckedItems(): Promise<Set<string>> {
  const rows = await query<{ item_key: string }>(`select item_key from shopping_checked`);
  return new Set(rows.map((r) => r.item_key));
}

export async function toggleCheckedItem(key: string): Promise<void> {
  const removed = await query<{ item_key: string }>(`delete from shopping_checked where item_key = $1 returning item_key`, [key]);
  if (removed.length === 0) await query(`insert into shopping_checked (item_key) values ($1) on conflict do nothing`, [key]);
}
