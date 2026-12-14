import Link from "next/link";

import { AISLES, quantity, recipe, shoppingList } from "@/lib/nutrition";
import { listCheckedItems, listShoppingRecipes } from "@/lib/shopping";

import { databaseBlocker } from "../../db-screens";
import { ConfirmDelete } from "../../ui/confirm-delete";
import { Icon } from "../../ui/icons";
import { Lanes } from "../../ui/lanes";
import { TabBar } from "../../ui/tab-bar";
import { clearShoppingAction, removeFromShoppingAction, starterWeekAction, toggleItemAction } from "../actions";
import { RepasNav } from "../nav";

export default async function CoursesPage() {
  const blocked = await databaseBlocker();
  if (blocked) return blocked;

  const [entries, checked] = await Promise.all([listShoppingRecipes(), listCheckedItems()]);
  const items = shoppingList(entries.map((e) => e.recipeId));
  const done = items.filter((it) => checked.has(it.key)).length;

  return (
    <main className="screen">
      <Lanes />
      <p className="katakana" aria-hidden="true" style={{ fontSize: 44 }}>ゴハン</p>

      <h1 className="display title">Mange &amp; dors</h1>
      <RepasNav active="/repas/courses" />

      {items.length === 0 ? (
        <div className="galet" style={{ marginTop: 18, borderRadius: 22, display: "grid", gap: 10 }}>
          <strong style={{ fontSize: 15 }}>Ta liste est vide</strong>
          <span className="muted" style={{ fontSize: 13, lineHeight: 1.45 }}>Ajoute des recettes avec « Aux courses », ou pars d&apos;une semaine type : tous les repas d&apos;une semaine de prépa, pour une personne.</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <form action={starterWeekAction}>
              <button type="submit" className="btn volt" style={{ height: 44, borderRadius: 22, padding: "0 18px" }}>Semaine type</button>
            </form>
            <Link href="/repas/recettes" className="btn" style={{ height: 44, borderRadius: 22, padding: "0 18px", background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>Voir les recettes</Link>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 20 }}>
            <span className="label muted">Pour {entries.length} repas</span>
            <span className="mono" style={{ fontSize: 11 }}>{done} / {items.length} cochés</span>
          </div>

          {AISLES.map((aisle) => {
            const list = items.filter((it) => it.aisle === aisle);
            if (list.length === 0) return null;
            return (
              <section key={aisle}>
                <strong style={{ display: "block", marginTop: 16, fontSize: 13 }}>{aisle}</strong>
                <div className="settings" style={{ marginTop: 6 }}>
                  {list.map((it) => {
                    const on = checked.has(it.key);
                    return (
                      <form key={it.key} action={toggleItemAction}>
                        <input type="hidden" name="key" value={it.key} />
                        <button type="submit" role="checkbox" aria-checked={on} className="setting-row" style={{ minHeight: 48 }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <span aria-hidden="true" style={{ width: 22, height: 22, flex: "none", borderRadius: 7, display: "grid", placeItems: "center", background: on ? "var(--ink)" : "transparent", color: "var(--volt)", border: on ? 0 : "1.5px solid rgba(26,26,29,.45)" }}>
                              {on ? <Icon name="check" size={14} strokeWidth={3} /> : null}
                            </span>
                            <span style={{ fontSize: 14, textDecoration: on ? "line-through" : undefined, color: on ? "var(--grey)" : undefined }}>{it.name}</span>
                          </span>
                          <span className="mono muted" style={{ fontSize: 11 }}>{quantity(it)}</span>
                        </button>
                      </form>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <span className="label muted" style={{ display: "block", marginTop: 22 }}>Les repas de la liste</span>
          <div className="settings" style={{ marginTop: 8 }}>
            {entries.map((e) => (
              <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "8px 8px 8px 18px" }}>
                <span style={{ fontSize: 14 }}>{recipe(e.recipeId)?.name}</span>
                <form action={removeFromShoppingAction}>
                  <input type="hidden" name="id" value={e.id} />
                  <button type="submit" className="round" aria-label={`Retirer ${recipe(e.recipeId)?.name} de la liste`} style={{ width: 36, height: 36 }}>
                    <Icon name="minus" size={16} />
                  </button>
                </form>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8, marginTop: 18 }}>
            <form action={starterWeekAction}>
              <button type="submit" className="btn" style={{ width: "100%", height: 48, borderRadius: 24, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>+ Semaine type</button>
            </form>
            <ConfirmDelete
              action={clearShoppingAction}
              title="Vider la liste de courses ?"
              message="Les repas choisis et les articles cochés seront effacés."
              confirmLabel="Vider la liste"
              className="btn"
              style={{ width: "100%", height: 48, borderRadius: 24, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}
            >
              Vider
            </ConfirmDelete>
          </div>
        </>
      )}

      <TabBar />
    </main>
  );
}
