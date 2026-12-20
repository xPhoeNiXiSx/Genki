"use client";

import { useActionState, useEffect, useRef } from "react";

import { kilosLabel } from "@/lib/weight-format";
import type { Weight } from "@/lib/weights";

import { ConfirmDelete } from "../ui/confirm-delete";
import { Icon } from "../ui/icons";
import { deleteWeightAction, saveWeightAction, type WeightState } from "./actions";

const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(`${day}T12:00:00Z`));

/**
 * Graphique d'évolution : l'axe des dates suit le calendrier (pas le nombre
 * de pesées), l'axe des kg s'ajuste à l'écart entre les pesées, au moins 2 kg.
 */
function Curve({ weights }: { weights: Weight[] }) {
  const w = 300;
  const h = 150;
  const left = 30;
  const right = 10;
  const top = 10;
  const bottom = 24;
  const t = (day: string) => new Date(`${day}T12:00:00Z`).getTime();
  const t0 = t(weights[0].day);
  const span = t(weights.at(-1)!.day) - t0;
  const lo = Math.min(...weights.map((p) => p.grams));
  const hi = Math.max(...weights.map((p) => p.grams));
  const mid = (lo + hi) / 2;
  const half = Math.max(1000, (hi - lo) / 2 + 300);
  const min = Math.floor((mid - half) / 500) * 500;
  const max = Math.ceil((mid + half) / 500) * 500;
  const x = (day: string) => (span === 0 ? (left + w - right) / 2 : left + ((t(day) - t0) / span) * (w - left - right));
  const y = (grams: number) => top + (1 - (grams - min) / (max - min)) * (h - top - bottom);
  // Repères en kg ronds : tous les 1 kg, ou 2 kg si l'écart est grand.
  const step = max - min <= 4000 ? 1000 : 2000;
  const ticks: number[] = [];
  for (let g = Math.ceil(min / step) * step; g <= max; g += step) ticks.push(g);
  const points = weights.map((p) => [x(p.day), y(p.grams)] as const);
  const last = points.at(-1)!;
  const dates = span === 0 ? [weights[0].day] : [weights[0].day, weights.at(-1)!.day];
  return (
    <svg role="img" aria-label={`Évolution du poids : ${weights.map((p) => `${dayLabel(p.day)} ${kilosLabel(p.grams)} kg`).join(", ")}`} viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", marginTop: 12, display: "block" }}>
      {ticks.map((g) => (
        <g key={g}>
          <line x1={left} x2={w - right} y1={y(g)} y2={y(g)} stroke="#1A1A1D" strokeOpacity={0.15} strokeDasharray="3 3" />
          <text x={left - 6} y={y(g) + 3.5} textAnchor="end" fontFamily="DM Mono, monospace" fontSize={10} fill="#64635B">{kilosLabel(g)}</text>
        </g>
      ))}
      {points.length > 1 ? <polyline points={points.map(([px, py]) => `${px},${py}`).join(" ")} fill="none" stroke="#1A1A1D" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /> : null}
      {points.slice(0, -1).map(([px, py], i) => <circle key={i} cx={px} cy={py} r={2.5} fill="#1A1A1D" />)}
      <circle cx={last[0]} cy={last[1]} r={5} fill="#D7FF3E" stroke="#1A1A1D" strokeWidth={1.5} />
      {dates.map((day, i) => (
        <text key={day} x={x(day)} y={h - 6} textAnchor={dates.length === 1 ? "middle" : i === 0 ? "start" : "end"} fontFamily="DM Mono, monospace" fontSize={10} fill="#64635B">{dayLabel(day)}</text>
      ))}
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
            {delta === null ? "Première pesée : la courbe se trace à partir de la prochaine." : `${delta > 0 ? "+" : delta < 0 ? "−" : "±"}${kilosLabel(Math.abs(delta))} kg depuis le ${dayLabel(first!.day)}`}
          </p>
          <Curve weights={weights} />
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
