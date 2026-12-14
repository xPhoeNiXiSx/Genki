import { redirect } from "next/navigation";

/** Les recettes sont maintenant la page d'accueil de l'onglet Repas. */
export default function RecettesPage() {
  redirect("/repas");
}
