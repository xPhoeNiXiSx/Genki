import Link from "next/link";
import { notFound } from "next/navigation";

import { bestView } from "@/lib/anatomy";
import { parisToday } from "@/lib/dates";
import { getIntervalsConnection } from "@/lib/intervals";
import { CLUB_TITLE, PLAN_WEEKS, RENFO_LEVELS, gammesLoop, plannedDate, renfoCircuits, renfoCoachNote } from "@/lib/plan-data";
import { getWatchEntry } from "@/lib/plan-watch";
import { planExerciseLinks } from "@/lib/plan-exercises";
import { glossaryFor } from "@/lib/plan-glossary";
import { garminRunsFor, getPlanSession, listAdjustments, listPlanSessions, renfoLevel, withAdjustment } from "@/lib/plan";

import { databaseBlocker } from "../../db-screens";
import { BodyMap } from "../../ui/body-map";
import { ConfirmDelete } from "../../ui/confirm-delete";
import { Icon } from "../../ui/icons";
import { Lanes } from "../../ui/lanes";
import { setPlanStatusAction } from "../actions";
import { hoursMinutes, km, planLine, shortDate } from "../format";
import { ReportSheet } from "./report-sheet";
import { WatchSheet, type WatchDay } from "./watch-sheet";

const WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

function addDays(iso: string, n: number): string {
  return new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
}

/** « mar. 8 déc ». */
function dayLabel(iso: string): string {
  return `${WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${shortDate(iso)}`;
}

/** Les 8 jours proposés : à partir d'aujourd'hui, ou du lundi de la semaine si elle n'a pas commencé. */
function watchDays(week: number): WatchDay[] {
  const today = parisToday();
  const monday = PLAN_WEEKS.find((w) => w.week === week)?.monday ?? today;
  const start = monday > today ? monday : today;
  return Array.from({ length: 8 }, (_, i) => {
    const value = addDays(start, i);
    const [, m, d] = value.split("-");
    const label = value === today ? "Auj." : value === addDays(today, 1) ? "Dem." : WEEKDAYS[new Date(`${value}T12:00:00Z`).getUTCDay()];
    return { value, label, date: `${d}/${m}` };
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** « 1 tour », « 3 tours ». */
const tours = (n: number) => `${n} tour${n > 1 ? "s" : ""}`;

export default async function PlanSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const blocked = await databaseBlocker();
  if (blocked) return blocked;

  const { id } = await params;
  const stored = UUID.test(id) ? await getPlanSession(id) : null;
  if (!stored) notFound();
  const adjustment = (await listAdjustments()).get(stored.week);
  const session = withAdjustment(stored, adjustment?.factor);
  // Les fiches s'ouvrent depuis les exercices de renfo et les gammes.
  const links = await planExerciseLinks();
  const glossary = glossaryFor([session.title, session.summary, ...session.blocks.flatMap((b) => [b.label, b.detail])]);
  const all = await listPlanSessions();
  const level = renfoLevel(all);
  const count = all.filter((s) => s.week === session.week).length;
  const garmin = await garminRunsFor(session);
  const circuits = session.kind === "renfo" ? renfoCircuits(session.blocks, session.status === "todo" ? level.level : 1) : null;
  const explosive = circuits?.find((c) => c.kind === "explosif") ?? null;
  const mainCircuit = circuits?.find((c) => c.kind === "main") ?? null;
  const tibias = circuits?.find((c) => c.kind === "tibias") ?? null;
  const gammes = session.kind === "course" ? gammesLoop(session.blocks) : null;
  const firstGamme = session.blocks.findIndex((b) => b.group === "gammes");
  // La séance club se fait avec le coach : rien à envoyer à la montre.
  const watchable = session.kind === "course" && session.status === "todo" && session.title !== CLUB_TITLE;
  const [watch, intervals] = watchable ? await Promise.all([getWatchEntry(session.id), getIntervalsConnection()]) : [null, null];

  const stats: { label: string; value: string }[] = [
    { label: "Durée", value: hoursMinutes(session.targetSeconds) },
    ...(session.targetMeters ? [{ label: "Distance", value: `≈ ${km(session.targetMeters)}` }] : []),
    ...(session.targetClimb ? [{ label: "D+", value: `≈ ${session.targetClimb} m` }] : []),
  ];

  return (
    <main className="screen bare" style={{ display: "flex", flexDirection: "column" }}>
      <Lanes />
      <div className="top-bar">
        <Link href={`/plan?semaine=${session.week}`} className="round" aria-label="Retour au plan"><Icon name="back" size={20} /></Link>
        <span className="mono" style={{ fontSize: 12, border: "1.5px solid var(--ink)", borderRadius: 14, padding: "4px 12px" }}>S{session.week} · séance {session.position + 1} / {count}</span>
      </div>

      <span className="label" style={{ alignSelf: "flex-start", marginTop: 22, padding: "3px 10px", borderRadius: 8, fontSize: 10, background: session.kind === "course" ? "var(--volt)" : "var(--ink)", color: session.kind === "course" ? "var(--ink)" : "var(--volt)" }}>
        {session.kind === "course" ? "Course" : "Renfo"}
      </span>
      <h1 className="display" style={{ fontSize: 32, marginTop: 10 }}>{session.title}</h1>
      <p className="muted" style={{ margin: "6px 0 0", fontSize: 14 }}>{session.summary}</p>
      {session.adjusted && adjustment ? (
        <p className="mono" style={{ margin: "8px 0 0", fontSize: 12 }}>Ajustée : {adjustment.reason}</p>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`, gap: 8, marginTop: 20 }}>
        {stats.map((s, i) => (
          <div key={s.label} className={i === 0 ? "stat volt" : "stat"}>
            <span className="label">{s.label}</span>
            <span className="display" style={{ fontSize: stats.length > 2 ? 17 : 22, whiteSpace: "nowrap" }}>{s.value}</span>
          </div>
        ))}
      </div>

      {watchable ? (
        <WatchSheet sessionId={session.id} days={watchDays(session.week)} sentDay={watch?.day ?? null} sentLabel={watch ? dayLabel(watch.day) : null} connected={intervals !== null} plannedDay={plannedDate(session)} />
      ) : null}

      {session.status === "done" ? (
        <div className="galet" style={{ marginTop: 14, borderRadius: 22, display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 30, height: 30, flex: "none", borderRadius: "50%", background: "var(--ink)", color: "var(--volt)", display: "grid", placeItems: "center" }}><Icon name="check" size={16} strokeWidth={3} /></span>
          <span style={{ display: "grid", gap: 2 }}>
            <strong>Faite</strong>
            <span className="mono" style={{ fontSize: 12 }}>{planLine(session)}</span>
            {session.activityId ? <span className="muted" style={{ fontSize: 12 }}>avec ta sortie Garmin</span> : null}
            {session.note ? <span className="muted" style={{ fontSize: 13 }}>{session.note}</span> : null}
          </span>
        </div>
      ) : null}

      {circuits && mainCircuit ? (
        <>
          <div style={{ marginTop: 20, padding: "16px 18px", borderRadius: 22, background: "var(--volt)", border: "1.5px solid var(--ink)", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span className="label" style={{ fontSize: 10 }}>Comment faire</span>
              <span className="mono" style={{ fontSize: 11, padding: "2px 10px", borderRadius: 10, background: "var(--ink)", color: "var(--volt)" }}>niveau {level.level} / {RENFO_LEVELS}</span>
            </div>
            <span className="display" style={{ fontSize: 20, lineHeight: 1.15 }}>{explosive ? "Explosivité, puis " : ""}{tours(mainCircuit.rounds)} du bloc{tibias ? ", puis les tibias" : " complet"}</span>
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
              {explosive ? <li>Commence par l&apos;explosivité : {tours(explosive.rounds)}, chaque répétition à fond{explosive.rounds > 1 ? `, ${explosive.rest} de récup entre deux` : ""}.</li> : null}
              <li>Fais les {mainCircuit.items.length} exercices du bloc à la suite, juste le temps de changer entre deux.</li>
              <li>Récupère <strong>{mainCircuit.rest}</strong>.</li>
              {mainCircuit.rounds > 1 ? <li>Recommence le bloc : {mainCircuit.rounds} tours en tout.</li> : null}
              {tibias ? <li>Termine par la routine tibias : {tours(tibias.rounds)}{tibias.rounds > 1 ? `, ${tibias.rest} entre deux` : ""}.</li> : null}
            </ol>
            {session.status === "todo" && level.reason ? <span className="mono" style={{ fontSize: 11 }}>{level.reason}</span> : null}
          </div>

          <div style={{ marginTop: 14, padding: "14px 18px", borderRadius: 22, background: "var(--white)", border: "1.5px solid var(--ink)", display: "grid", gap: 6 }}>
            <span className="label" style={{ fontSize: 10 }}>Mot du coach</span>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>{renfoCoachNote(session, session.status === "todo" ? level.level : 1)}</p>
          </div>

          {circuits.map((circuit) => (
            <div key={circuit.title}>
              <span className="field-label">{circuit.title}</span>
              <section aria-label={`${circuit.title} : à faire ${circuit.rounds} fois`} style={{ border: "1.5px solid var(--ink)", borderRadius: 26, padding: "10px 8px 8px", display: "grid", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 8px" }}>
                  <span className="label">Boucle · {tours(circuit.rounds)}</span>
                  <span className="chip on" style={{ height: 28, fontSize: 13 }}>×{circuit.rounds}</span>
                </div>
                {circuit.items.map((item, i) => {
                  const link = links.get(item.label);
                  const content = (
                    <>
                      {link ? (
                        <BodyMap view={bestView(link.muscles)} highlight={link.muscles} height={60} />
                      ) : (
                        <span className="mono" style={{ width: 30, height: 30, flex: "none", borderRadius: "50%", background: "var(--ink)", color: "var(--volt)", display: "grid", placeItems: "center", fontSize: 11 }}>{String(i + 1).padStart(2, "0")}</span>
                      )}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontWeight: 900, fontSize: 15 }}>{item.label}</span>
                        <span className="muted" style={{ display: "block", fontSize: 12 }}>
                          {item.note ? `${item.note} · ` : ""}effort <strong style={{ color: "var(--ink)" }}>{item.effort}</strong>
                        </span>
                      </span>
                      <span style={{ flex: "none", display: "grid", justifyItems: "end" }}>
                        <span className="display" style={{ fontSize: 18, lineHeight: 1, whiteSpace: "nowrap" }}>{item.perRound}</span>
                        <span className="mono muted" style={{ fontSize: 10 }}>par tour</span>
                      </span>
                      {link ? <Icon name="chevron" size={16} /> : null}
                    </>
                  );
                  const style = { display: "flex", alignItems: "center", gap: 12, padding: link ? "6px 14px 6px 10px" : "12px 14px", borderRadius: 18, background: "var(--white)", border: "1px solid var(--line)" } as const;
                  return link ? (
                    <Link key={i} href={`/exercices/${link.id}?retour=/plan/${session.id}`} style={style}>{content}</Link>
                  ) : (
                    <div key={i} style={style}>{content}</div>
                  );
                })}
                {circuit.rounds > 1 ? (
                  <div className="mono" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 18, border: "1.5px dashed rgba(26,26,29,.45)", fontSize: 12, textAlign: "center" }}>
                    ↻ récup {circuit.rest} · puis on reprend au 1er exercice
                  </div>
                ) : null}
              </section>
              {circuit.kind === "tibias" ? (
                <p className="muted" style={{ margin: "8px 0 0", fontSize: 12, lineHeight: 1.45 }}>
                  Douleur au tibia en courant ? Si elle dépasse 3/10, dure après la sortie ou se réveille au repos : on arrête de courir et on montre ça à un kiné ou un médecin (une fracture de fatigue est à écarter).
                </p>
              ) : null}
            </div>
          ))}
          {session.blocks.some((b) => links.has(b.label)) ? <p className="muted" style={{ margin: "8px 0 0", fontSize: 12 }}>Touche un exercice pour voir comment le faire.</p> : null}
        </>
      ) : (
        <>
        <span className="field-label">{session.kind === "course" ? "Déroulé" : "Exercices"}</span>
        <div style={{ display: "grid", gap: 8 }}>
          {session.blocks.map((b, i) => {
            if (gammes && b.group === "gammes") {
              if (i !== firstGamme) return null;
              return (
                <section key={i} aria-label={`Gammes : la série ${gammes.rounds} fois`} style={{ border: "1.5px solid var(--ink)", borderRadius: 26, padding: "10px 8px 8px", display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "0 8px" }}>
                    <span className="label">Gammes · {tours(gammes.rounds)}</span>
                    <span className="chip on" style={{ height: 28, fontSize: 13 }}>×{gammes.rounds}</span>
                  </div>
                  {gammes.steps.map((step, k) => {
                    const drillLink = links.get(step.label);
                    const content = (
                      <>
                        {drillLink ? (
                          <BodyMap view={bestView(drillLink.muscles)} highlight={drillLink.muscles} height={60} />
                        ) : null}
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: "block", fontWeight: 900, fontSize: 15 }}>{step.label}</span>
                          <span className="muted" style={{ display: "block", fontSize: 12 }}>puis {step.rest}{step.note ? ` · ${step.note}` : ""}</span>
                        </span>
                        <span className="display" style={{ flex: "none", fontSize: 18, lineHeight: 1, whiteSpace: "nowrap" }}>{step.work}</span>
                        {drillLink ? <Icon name="chevron" size={16} /> : null}
                      </>
                    );
                    const style = { display: "flex", alignItems: "center", gap: 12, padding: drillLink ? "6px 14px 6px 10px" : "12px 14px", borderRadius: 18, background: "var(--white)", border: "1px solid var(--line)" } as const;
                    return drillLink ? (
                      <Link key={k} href={`/exercices/${drillLink.id}?retour=/plan/${session.id}`} style={style}>{content}</Link>
                    ) : (
                      <div key={k} style={style}>{content}</div>
                    );
                  })}
                  <div className="mono" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 18, border: "1.5px dashed rgba(26,26,29,.45)", fontSize: 12, textAlign: "center" }}>
                    ↻ puis on reprend la série au 1er éducatif
                  </div>
                </section>
              );
            }
            const link = links.get(b.label);
            if (link) {
              return (
                <Link key={i} href={`/exercices/${link.id}?retour=/plan/${session.id}`} style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 16px 6px 12px", borderRadius: 18, background: "var(--white)", border: "1px solid var(--line)" }}>
                  <BodyMap view={bestView(link.muscles)} highlight={link.muscles} height={60} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 900, fontSize: 15 }}>{b.label}</span>
                    <span className="muted" style={{ fontSize: 12 }}>{b.detail}</span>
                  </span>
                  <span className="mono" style={{ fontSize: 14, flex: "none" }}>{b.duration}</span>
                  <Icon name="chevron" size={16} />
                </Link>
              );
            }
            return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 18, background: "var(--white)", border: "1px solid var(--line)" }}>
              <span className="mono" style={{ width: 30, height: 30, flex: "none", borderRadius: "50%", background: i === 0 ? "var(--volt)" : "var(--ink)", color: i === 0 ? "var(--ink)" : "var(--volt)", border: i === 0 ? "1.5px solid var(--ink)" : 0, display: "grid", placeItems: "center", fontSize: 11 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 900, fontSize: 15 }}>{b.label}</span>
                <span className="muted" style={{ fontSize: 12 }}>{b.detail}</span>
              </span>
              <span className="mono" style={{ fontSize: 14, flex: "none" }}>{b.duration}</span>
            </div>
            );
          })}
        </div>
        {session.blocks.some((b) => links.has(b.label)) ? <p className="muted" style={{ margin: "8px 0 0", fontSize: 12 }}>Touche un exercice pour voir comment le faire.</p> : null}
        </>
      )}

      <div className="galet ink" style={{ marginTop: 14, borderRadius: 22, padding: "14px 18px", fontSize: 13, lineHeight: 1.45 }}>
        <strong style={{ color: "var(--volt)" }}>Pourquoi</strong> — {session.why}
      </div>

      {glossary.length > 0 ? (
        <>
          <span className="field-label">Les mots de la séance</span>
          <div className="settings" style={{ padding: "4px 0" }}>
            {glossary.map((g) => (
              <details key={g.term} style={{ padding: "12px 18px", borderTop: "1px solid var(--line)" }}>
                <summary style={{ listStyle: "none", fontWeight: 900, fontSize: 15, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  {g.term} <Icon name="chevron" size={16} />
                </summary>
                <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.5 }}>{g.text}</p>
              </details>
            ))}
          </div>
        </>
      ) : null}

      <div style={{ marginTop: "auto", paddingTop: 22 }}>
        {session.status === "todo" ? (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr)", gap: 10 }}>
            <form action={setPlanStatusAction}>
              <input type="hidden" name="id" value={session.id} />
              <input type="hidden" name="status" value="skipped" />
              <button type="submit" className="btn" style={{ width: "100%", height: 56, borderRadius: 28, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>Pas faite</button>
            </form>
            <ReportSheet session={session} label="Je l'ai faite" garmin={garmin} />
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: session.status === "done" ? "minmax(0, 1fr) minmax(0, 1.4fr)" : "1fr", gap: 10 }}>
            {session.status === "done" ? (
              <ConfirmDelete
                action={setPlanStatusAction}
                fields={{ id: session.id, status: "todo" }}
                title="Remettre la séance à faire ?"
                message="Le ressenti, la durée, la distance et la note saisis pour cette séance seront effacés."
                confirmLabel="Effacer et remettre à faire"
                className="btn"
                style={{ width: "100%", height: 56, borderRadius: 28, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}
              >
                <Icon name="restart" size={18} /> À refaire
              </ConfirmDelete>
            ) : (
              <form action={setPlanStatusAction}>
                <input type="hidden" name="id" value={session.id} />
                <input type="hidden" name="status" value="todo" />
                <button type="submit" className="btn" style={{ width: "100%", height: 56, borderRadius: 28, background: "transparent", color: "var(--ink)", border: "1.5px solid var(--ink)" }}>
                  <Icon name="restart" size={18} /> Remettre à faire
                </button>
              </form>
            )}
            {session.status === "done" ? <ReportSheet session={session} label="Corriger" garmin={garmin} /> : null}
          </div>
        )}
      </div>
    </main>
  );
}
