"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isAuthenticated } from "@/lib/auth";
import { addShoppingRecipes, addStarterWeek, clearShopping, removeShoppingRecipe, toggleCheckedItem } from "@/lib/shopping";

async function guard(path: string) {
  if (!(await isAuthenticated())) redirect(`/login?next=${encodeURIComponent(path)}`);
}

const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.slice(0, 200) : "";
};

/** Ajoute une recette (ses ingrédients) à la liste de courses. */
export async function addToShoppingAction(form: FormData): Promise<void> {
  await guard("/repas/recettes");
  await addShoppingRecipes([text(form, "recipe")]);
  revalidatePath("/repas", "layout");
}

export async function starterWeekAction(): Promise<void> {
  await guard("/repas/courses");
  await addStarterWeek();
  revalidatePath("/repas", "layout");
}

export async function removeFromShoppingAction(form: FormData): Promise<void> {
  await guard("/repas/courses");
  const id = text(form, "id");
  if (/^[0-9a-f-]{36}$/i.test(id)) await removeShoppingRecipe(id);
  revalidatePath("/repas", "layout");
}

export async function clearShoppingAction(): Promise<void> {
  await guard("/repas/courses");
  await clearShopping();
  revalidatePath("/repas", "layout");
}

export async function toggleItemAction(form: FormData): Promise<void> {
  await guard("/repas/courses");
  const key = text(form, "key");
  if (key) await toggleCheckedItem(key);
  revalidatePath("/repas/courses");
}
