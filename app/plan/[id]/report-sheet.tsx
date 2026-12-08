"use client";

import { useActionState, useState } from "react";

import type { GarminRun, PlanSession } from "@/lib/plan";

import { Spinner } from "../../spinner";
import { Icon } from "../../ui/icons";
import { completePlanAction, type PlanReportState } from "../actions";
import { hoursMinutes, km } from "../format";

const FEELINGS = ["très dur", "dur", "correct", "bien", "facile"];

/** Durée en « h:mm » pour pré-remplir le champ. */
function clock(seconds: number): string {
  const m = Math.round(seconds / 60);
  return m < 60 ? String(m) : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

const WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const kmText = (meters: number) => String(Math.round(meters / 100) / 10).replace(".", ",");
/** « sam. 12/12 ». */
const dayText = (iso: string) => `${WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Bouton qui ouvre le panneau « séance faite » : ressenti, durée, km, D+,
 * note. Pour une course, les sorties Garmin des jours autour sont proposées :
 * en choisir une remplit durée, km et D+.
 */
export function ReportSheet({ session, label, garmin = [] }: { session: PlanSession; label: string; garmin?: GarminRun[] }) {
  const [open, setOpen] = useState(false);
  const [feeling, setFeeling] = useState<number | null>(session.feeling);
  const initial = session.activityId ? garmin.find((r) => r.id === session.activityId) : session.status === "done" ? undefined : garmin[0];
  const [activity, setActivity] = useState<string | null>(initial?.id ?? null);
  const [duration, setDuration] = useState(initial && !session.actualSeconds ? clock(initial.seconds) : clock(session.actualSeconds ?? session.targetSeconds));
  const [kmValue, setKmValue] = useState(initial && !session.actualMeters ? kmText(initial.meters) : session.actualMeters ? kmText(session.actualMeters) : "");
  const [climb, setClimb] = useState(initial && session.actualClimb === null ? String(initial.climb) : session.actualClimb !== null ? String(session.actualClimb) : "");
  const pick = (run: GarminRun | null) => {
    setActivity(run?.id ?? null);
    if (!run) return;
    setDuration(clock(run.seconds));
    setKmValue(kmText(run.meters));
    setClimb(String(run.climb));
  };
  const [state, action, pending] = useActionState<PlanReportState, FormData>(completePlanAction, {});
  const course = session.kind === "course";
  const planned = [hoursMinutes(session.targetSeconds), session.targetMeters ? `≈ ${km(session.targetMeters)}` : null, session.targetClimb ? `≈ ${session.targetClimb} m D+` : null].filter(Boolean).join(" · ");

  return (
    <>
      <button type="button" className="btn volt" style={{ width: "100%", height: 56, borderRadius: 28 }} onClick={() => setOpen(true)}>
        <Icon name="check" size={18} strokeWidth={3} /> {label}
      </button>
      {open ? (
        <div className="sheet-veil" onClick={() => setOpen(false)}>
          <form action={action} className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Valider la séance">
            <input type="hidden" name="id" value={session.id} />
            {feeling ? <input type="hidden" name="feeling" value={feeling} /> : null}
            {activity ? <input type="hidden" name="activityId" value={activity} /> : null}
            <h2 className="display" style={{ fontSize: 22 }}>{session.title} faite !</h2>
            <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>Prévu : {planned}</p>

            {course && garmin.length > 0 ? (
              <>
                <span className="field-label">Ta sortie Garmin</span>
                <div role="radiogroup" aria-label="Sortie Garmin" style={{ display: "grid", gap: 8 }}>
                  {[...garmin, null].map((run) => {
                    const on = activity === (run?.id ?? null);
                    return (
                      <button key={run?.id ?? "aucune"} type="button" role="radio" aria-checked={on} onClick={() => pick(run)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 18, textAlign: "left", font: "inherit", cursor: "pointer", background: on ? "var(--ink)" : "var(--white)", color: on ? "var(--volt)" : "var(--ink)", border: on ? "1.5px solid var(--ink)" : "1px solid var(--line)" }}>
                        {run ? (
                          <>
                            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                              <strong style={{ fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{run.name}</strong>
                              <span className="mono" style={{ fontSize: 11 }}>{dayText(run.day)} · {hoursMinutes(run.seconds)}{run.climb ? ` · +${run.climb} m` : ""}</span>
                            </span>
                            <span className="display" style={{ fontSize: 18, whiteSpace: "nowrap" }}>{kmText(run.meters)} km</span>
                          </>
                        ) : (
                          <span style={{ fontSize: 14 }}>Aucune : je saisis à la main</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            <span className="field-label">Ressenti</span>
            <div role="radiogroup" aria-label="Ressenti" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              {FEELINGS.map((f, i) => {
                const value = i + 1;
                const on = feeling === value;
                const size = 30 + i * 4;
                return (
                  <button key={f} type="button" role="radio" aria-checked={on} aria-label={`${value} · ${f}`} onClick={() => setFeeling(value)} style={{ display: "grid", justifyItems: "center", gap: 6, background: "none", border: 0, padding: 0, cursor: "pointer" }}>
                    <span style={{ width: 46, height: 46, display: "grid", placeItems: "center" }}>
                      <span style={{ width: size, height: size, boxSizing: "border-box", borderRadius: "50%", background: on ? "var(--volt)" : "var(--white)", border: on ? "1.5px solid var(--ink)" : "1px solid var(--line)" }} />
                    </span>
                    <span className="mono muted" style={{ fontSize: 11 }}>{value}</span>
                  </button>
                );
              })}
            </div>
            <div className="mono muted" style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 2 }}>
              <span>très dur</span>
              <span>facile</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: course ? "repeat(3, minmax(0, 1fr))" : "1fr", gap: 8, marginTop: 6 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span className="field-label" style={{ margin: 0 }}>Durée</span>
                <input name="duration" className="input mono" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="1:24" aria-describedby="duree-aide" />
              </label>
              {course ? (
                <>
                  <label style={{ display: "grid", gap: 6 }}>
                    <span className="field-label" style={{ margin: 0 }}>Km</span>
                    <input name="km" className="input mono" inputMode="decimal" value={kmValue} onChange={(e) => setKmValue(e.target.value)} placeholder={session.targetMeters ? String(Math.round(session.targetMeters / 100) / 10).replace(".", ",") : "10"} />
                  </label>
                  <label style={{ display: "grid", gap: 6 }}>
                    <span className="field-label" style={{ margin: 0 }}>D+ (m)</span>
                    <input name="climb" className="input mono" inputMode="numeric" value={climb} onChange={(e) => setClimb(e.target.value)} placeholder={session.targetClimb ? String(session.targetClimb) : "0"} />
                  </label>
                </>
              ) : null}
            </div>
            <p id="duree-aide" className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>Durée en minutes (45) ou en heures:minutes (1:24).</p>

            <label style={{ display: "grid", gap: 6 }}>
              <span className="field-label">Note</span>
              <textarea name="note" className="textarea" rows={2} defaultValue={session.note ?? ""} placeholder="Une gêne, une sensation, la météo…" />
            </label>

            {state.error ? <p className="error" role="alert" style={{ marginTop: 12 }}>{state.error}</p> : null}

            <button type="submit" className="btn wide" style={{ marginTop: 18 }} disabled={pending}>
              {pending ? <Spinner /> : <Icon name="check" size={20} />} {pending ? "Enregistrement…" : "Valider la séance"}
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
