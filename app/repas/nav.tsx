import Link from "next/link";

const PARTS = [
  { href: "/repas", label: "Aujourd’hui" },
  { href: "/repas/recettes", label: "Recettes" },
  { href: "/repas/courses", label: "Courses" },
];

/** Les trois parties de l'onglet Repas, en pastilles. */
export function RepasNav({ active }: { active: string }) {
  return (
    <nav aria-label="Repas" style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
      {PARTS.map((p) => (
        <Link key={p.href} href={p.href} className={active === p.href ? "chip on" : "chip"} aria-current={active === p.href ? "page" : undefined}>
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
