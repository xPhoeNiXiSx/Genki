"use client";

import { useActionState, useEffect, useRef } from "react";

import { kilosLabel } from "@/lib/weight-format";
import type { Weight } from "@/lib/weights";

import { ConfirmDelete } from "../ui/confirm-delete";
import { Icon } from "../ui/icons";
import { deleteWeightAction, saveWeightAction, type WeightState } from "./actions";

const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${day}T12:00:00Z`));

/** Courbe des pesées : l'axe des dates suit le calendrier, pas le nombre de pesées. */
function Curve({ weights }: { weights: Weight[] }) {
  const w = 300;
  const h = 90;
  const pad = 8;
  const t = (day: string) => new Date(`${day}T12:00:00Z`).getTime();
  const t0 = t(weights[0].day);
  const span = Math.max(1, t(weights.at(-1)!.day) - t0);
  const min = Math.min(...weights.map((p) => p.grams)) - 300;
  const max = Math.max(...weights.map((p) => p.grams)) + 300;
  const points = weights.map((p) => [pad + ((t(p.day) - t0) / span) * (w - 2 * pad), pad + (1 - (p.grams - min) / (max - min)) * (h - 2 * pad)] as const);
  const last = points.at(-1)!;
  return (
    <svg role="img" aria-label={`Poids : ${weights.map((p) => `${dayLabel(p.day)} ${kilosLabel(p.grams)} kg`).join(", ")}`} viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: h, marginTop: 12 }}>
      <polyline points={points.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#1A1A1D" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.slice(0, -1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} fill="#1A1A1D" />)}
      <circle cx={last[0]} cy={last[1]} r={5} fill="#D7FF3E" stroke="#1A1A1D" strokeWidth={1.5} />
    </svg>
  );
}

export function WeightCard({ weights }: { weights: Weight[] }) {
  const [state, action, pending] = useActionState<WeightState, FormData>(saveWeightAction, { error: null });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!pending && state.error === null) form.current?.reset();
  }, [pending, state]);

  const latest = weights.at(-1) ?? null;
  const first = weights[0] ?? null;
  const delta = latest && first && latest.day !== first.day ? latest.grams - first.grams : null;

  return (
    <div style={{ marginTop: 8, padding: 18, borderRadius: 26, background: "var(--white)", border: "1px solid var(--line)" }}>
      {latest ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <span className="display" style={{ fontSize: 36, lineHeight: 1 }}>{kilosLabel(latest.grams)}</span>
            <span className="mono muted" style={{ fontSize: 12 }}>kg · le {dayLabel(latest.day)}</span>
          </div>
          <p className="mono muted" style={{ margin: "6px 0 0", fontSize: 12 }}>
            {delta === null ? "Première pesée : la courbe apparaît dès la deuxième." : `${delta > 0 ? "+" : delta < 0 ? "−" : "±"}${kilosLabel(Math.abs(delta))} kg depuis le ${dayLabel(first!.day)}`}
          </p>
          {weights.length >= 2 ? <Curve weights={weights} /> : null}
        </>
      ) : (
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Pas encore de pesée. Pèse-toi le matin, à jeun, pour comparer d&apos;un jour à l&apos;autre.</p>
      )}

      <form ref={form} action={action} style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center" }}>
        <label style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <span className="sr-only">Poids du jour en kg</span>
          <input name="kilos" className="input mono" inputMode="decimal" placeholder={latest ? kilosLabel(latest.grams) : "82,8"} autoComplete="off" required style={{ minWidth: 0 }} />
          <span className="mono" style={{ flex: "none" }}>kg</span>
        </label>
        <button type="submit" className="btn" disabled={pending} style={{ flex: "none" }}>
          {pending ? "…" : "Ajouter"}
        </button>
      </form>
      {state.error ? <p className="error" role="alert" style={{ marginTop: 8 }}>{state.error}</p> : null}

      {weights.length > 0 ? (
        <details style={{ marginTop: 12 }}>
          <summary className="mono muted" style={{ cursor: "pointer", fontSize: 12 }}>Historique · {weights.length} pesée{weights.length > 1 ? "s" : ""}</summary>
          <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gap: 2 }}>
            {[...weights].reverse().map((p) => (
              <li key={p.day} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
                <span className="mono" style={{ fontSize: 13 }}>{dayLabel(p.day)}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <strong>{kilosLabel(p.grams)} kg</strong>
                  <ConfirmDelete
                    action={deleteWeightAction}
                    fields={{ day: p.day }}
                    title="Supprimer cette pesée ?"
                    message={`La pesée du ${dayLabel(p.day)} (${kilosLabel(p.grams)} kg) sera retirée de la courbe.`}
                    style={{ background: "none", border: 0, padding: 4, color: "var(--grey)", cursor: "pointer" }}
                  >
                    <Icon name="trash" size={16} />
                    <span className="sr-only">Supprimer la pesée du {dayLabel(p.day)}</span>
                  </ConfirmDelete>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
