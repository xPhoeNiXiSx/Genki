"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isAuthenticated } from "@/lib/auth";
import { parisToday } from "@/lib/dates";
import { deleteWeight, parseKilos, saveWeight } from "@/lib/weights";

async function guard() {
  if (!(await isAuthenticated())) redirect("/login?next=%2Fstats");
}

export type WeightState = { error: string | null };

/** Enregistre la pesée du jour. */
export async function saveWeightAction(_: WeightState, form: FormData): Promise<WeightState> {
  await guard();
  const raw = form.get("kilos");
  const grams = typeof raw === "string" ? parseKilos(raw) : null;
  if (grams === null) return { error: "Indique un poids en kg, par exemple 82,8." };
  await saveWeight(parisToday(), grams);
  revalidatePath("/stats");
  return { error: null };
}

export async function deleteWeightAction(form: FormData): Promise<void> {
  await guard();
  const day = form.get("day");
  if (typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) await deleteWeight(day);
  revalidatePath("/stats");
}
