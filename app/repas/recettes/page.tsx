import Link from "next/link";

import { MEAL_TYPES, RECIPES, quantity, type MealType } from "@/lib/nutrition";
import { listShoppingRecipes } from "@/lib/shopping";

import { databaseBlocker } from "../../db-screens";
import { Icon } from "../../ui/icons";
import { Lanes } from "../../ui/lanes";
import { TabBar } from "../../ui/tab-bar";
import { addToShoppingAction } from "../actions";
import { RepasNav } from "../nav";

export default async function RecettesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const blocked = await databaseBlocker();
  if (blocked) return blocked;

  const { type } = await searchParams;
  const filter = MEAL_TYPES.find((t) => t.key === type)?.key as MealType | undefined;
  const inList = new Map<string, number>();
  for (const r of await listShoppingRecipes()) inList.set(r.recipeId, (inList.get(r.recipeId) ?? 0) + 1);
  const groups = MEAL_TYPES.filter((t) => !filter || t.key === filter).map((t) => ({ ...t, recipes: RECIPES.filter((r) => r.type === t.key) }));

  return (
    <main className="screen">
      <Lanes />
      <p className="katakana" aria-hidden="true" style={{ fontSize: 44 }}>ゴハン</p>

      <h1 className="display title">Mange &amp; dors</h1>
      <RepasNav active="/repas/recettes" />

      <nav aria-label="Type de repas" style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap" }}>
        <Link href="/repas/recettes" className={!filter ? "chip on" : "chip"} style={{ height: 30, fontSize: 12 }}>Tout</Link>
        {MEAL_TYPES.map((t) => (
          <Link key={t.key} href={`/repas/recettes?type=${t.key}`} className={filter === t.key ? "chip on" : "chip"} style={{ height: 30, fontSize: 12 }}>
            {t.label}
          </Link>
        ))}
      </nav>
      <p className="muted" style={{ margin: "10px 0 0", fontSize: 12 }}>Pour une personne. « Aux courses » ajoute les ingrédients à ta liste.</p>

      {groups.map((g) => (
        <section key={g.key}>
          <span className="label muted" style={{ display: "block", marginTop: 22 }}>{g.label}</span>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {g.recipes.map((r) => (
              <details key={r.id} id={r.id} style={{ borderRadius: 22, background: "var(--white)", border: "1px solid var(--line)", padding: "14px 16px" }}>
                <summary style={{ listStyle: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ flex: 1, minWidth: 0, display: "grid", gap: 3 }}>
                    <strong style={{ fontSize: 15 }}>{r.name}</strong>
                    <span className="mono muted" style={{ fontSize: 11 }}>{r.minutes ? `${r.minutes} min · ` : ""}{r.best}</span>
                  </span>
                  {inList.get(r.id) ? <span className="mono" style={{ fontSize: 11, padding: "2px 8px", borderRadius: 8, background: "var(--volt)" }}>×{inList.get(r.id)}</span> : null}
                  <Icon name="chevron" size={16} />
                </summary>
                <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                  <strong style={{ fontSize: 12 }}>Ingrédients</strong>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                    {r.ingredients.map((ing) => (
                      <li key={ing.name}>{ing.name} · {quantity(ing)}</li>
                    ))}
                  </ul>
                  <strong style={{ fontSize: 12 }}>Étapes</strong>
                  <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
                    {r.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <form action={addToShoppingAction}>
                    <input type="hidden" name="recipe" value={r.id} />
                    <button type="submit" className="btn" style={{ height: 44, borderRadius: 22, padding: "0 18px", background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>
                      <Icon name="plus" size={16} /> Aux courses
                    </button>
                  </form>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}

      <TabBar />
    </main>
  );
}
