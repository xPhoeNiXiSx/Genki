import Link from "next/link";

import { parisToday } from "@/lib/dates";
import { ADVICE, dayAdvice, recipe, type DayKind } from "@/lib/nutrition";
import { listPlanSessions, type PlanSession } from "@/lib/plan";
import { CLUB_TITLE, PLAN_START, plannedDate } from "@/lib/plan-data";
import { addDays, recoveryOf } from "@/lib/stats";
import { listWellness } from "@/lib/wellness";

import { databaseBlocker } from "../../db-screens";
import { hoursMinutes } from "../../plan/format";
import { Icon } from "../../ui/icons";
import { Lanes } from "../../ui/lanes";
import { TabBar } from "../../ui/tab-bar";
import { RepasNav } from "../nav";

const WEEKDAYS = ["DIM.", "LUN.", "MAR.", "MER.", "JEU.", "VEN.", "SAM."];
const isLong = (s: PlanSession) => s.title === "Sortie longue" || s.title === "Semi d'Orvault" || s.title.startsWith("EcoTrail");

/** Le type de journée, d'après les séances d'aujourd'hui et de demain. */
function kindOf(today: PlanSession[], tomorrow: PlanSession[]): DayKind {
  if (today.some(isLong)) return "longue";
  if (tomorrow.some(isLong)) return "veille";
  if (today.some((s) => s.kind === "course" && (s.position === 2 || s.title === CLUB_TITLE))) return "dure";
  if (today.some((s) => s.kind === "renfo")) return "renfo";
  if (today.some((s) => s.kind === "course")) return "facile";
  return "repos";
}

export default async function ConseilsPage() {
  const blocked = await databaseBlocker();
  if (blocked) return blocked;

  const today = parisToday();
  const [sessions, wellness] = await Promise.all([listPlanSessions(), listWellness(addDays(today, -10), today)]);
  const on = (day: string) => sessions.filter((s) => plannedDate(s) === day);
  const todaySessions = on(today);
  const kind = today < PLAN_START ? "facile" : kindOf(todaySessions, on(addDays(today, 1)));
  const advice = dayAdvice(kind);
  const sleep = recoveryOf(wellness).sleepSecs;
  const [, month, day] = today.split("-");
  const label = `${WEEKDAYS[new Date(`${today}T12:00:00Z`).getUTCDay()]} ${Number(day)}/${month}`;

  return (
    <main className="screen">
      <Lanes />
      <p className="katakana" aria-hidden="true" style={{ fontSize: 44 }}>ゴハン</p>

      <h1 className="display title">Mange &amp; dors</h1>
      <RepasNav active="/repas/conseils" />
      <nav aria-label="Thèmes" style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
        {ADVICE.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="chip" style={{ height: 30, fontSize: 12 }}>{s.title}</a>
        ))}
      </nav>

      <p className="mono muted" style={{ margin: "18px 0 0", fontSize: 12 }}>
        {label} · {todaySessions.length ? todaySessions.map((s) => s.title.split(" ·")[0]).join(" + ") : "pas de séance"}
      </p>
      <div style={{ marginTop: 8, padding: "16px 18px", borderRadius: 22, background: "var(--volt)", border: "1.5px solid var(--ink)", display: "grid", gap: 6 }}>
        <span className="label" style={{ fontSize: 10 }}>{advice.title}</span>
        <span className="display" style={{ fontSize: 20, lineHeight: 1.15 }}>{advice.idea}</span>
      </div>

      <span className="label muted" style={{ display: "block", marginTop: 22 }}>Ta journée</span>
      <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
        {advice.moments.map((m) => {
          const r = m.recipe ? recipe(m.recipe) : undefined;
          return (
            <div key={m.when} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 16px", borderRadius: 22, background: "var(--white)", border: "1px solid var(--line)" }}>
              <span className="mono muted" style={{ width: 70, flex: "none", fontSize: 11, paddingTop: 2 }}>{m.when}</span>
              <span style={{ flex: 1, minWidth: 0, display: "grid", gap: 3 }}>
                <strong style={{ fontSize: 15 }}>{m.what}</strong>
                <span className="muted" style={{ fontSize: 12, lineHeight: 1.4 }}>{m.detail}</span>
                {r ? (
                  <Link href={`/repas#${r.id}`} className="mono" style={{ fontSize: 11, textDecoration: "underline" }}>
                    idée : {r.name}
                  </Link>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>

      <span className="label muted" style={{ display: "block", marginTop: 22 }}>Sommeil</span>
      <div className="galet ink" style={{ marginTop: 8, borderRadius: 22, display: "grid", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <span className="display" style={{ fontSize: 26, color: "var(--volt)" }}>{advice.sleepHours}</span>
          <span className="mono" style={{ fontSize: 12, opacity: 0.85 }}>de sommeil visé{kind === "veille" || kind === "longue" ? " cette nuit" : ""}</span>
        </div>
        <span style={{ fontSize: 13, lineHeight: 1.45, opacity: 0.9 }}>
          {sleep ? `Ta moyenne sur 7 nuits : ${hoursMinutes(sleep)} (montre). ` : ""}
          Couche-toi à heure régulière, pas d&apos;écran la dernière demi-heure, chambre fraîche, pas de café après 14 h.
        </span>
      </div>

      {ADVICE.map((section) => (
        <section key={section.id} id={section.id}>
          <h2 className="section" style={{ marginBottom: 4 }}>{section.title}</h2>
          <p className="muted" style={{ margin: "0 0 10px", fontSize: 13 }}>{section.intro}</p>
          <div className="settings" style={{ padding: "4px 0" }}>
            {section.items.map((item) => (
              <details key={item.title} style={{ padding: "12px 18px" }}>
                <summary style={{ listStyle: "none", fontWeight: 900, fontSize: 15, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  {item.title} <Icon name="chevron" size={16} />
                </summary>
                <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.5 }}>{item.text}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <Link href="/repas/courses" className="btn" style={{ marginTop: 18, height: 52, borderRadius: 26, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>
        <Icon name="list" size={18} /> Ma liste de courses
      </Link>
      <p className="muted" style={{ margin: "14px 0 0", fontSize: 11, lineHeight: 1.45 }}>
        Repères généraux de nutrition sportive pour l&apos;endurance, pas un suivi de diététicien.
      </p>

      <TabBar />
    </main>
  );
}
