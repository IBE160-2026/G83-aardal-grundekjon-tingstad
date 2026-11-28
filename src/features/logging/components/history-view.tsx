import Link from "next/link";

import { formatPace, type SessionStatus } from "@/shared/engine/logs";
import { buttonClass } from "@/shared/ui/button";

import type { HistoryDetail, HistoryEntry } from "../journal";
import { formatDuration, formatKg, formatKm } from "../validation";

// Historikk and Øktdetalj (Story 3.7, FR8, UX-DR25): finished sessions newest first, and one
// session read-only. Status and effort are given as text, never only as colour or an icon.

const DAY_NAMES = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
const MONTHS = [
  "januar",
  "februar",
  "mars",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "desember",
];
const STATUS: Record<SessionStatus, { icon: string; text: string }> = {
  completed: { icon: "✓", text: "Fullført" },
  partly_completed: { icon: "◐", text: "Delvis fullført" },
  not_completed: { icon: "○", text: "Ikke fullført" },
};
const EFFORT = { easy: "Lett", ok: "Passe", hard: "Tung" } as const;
const SESSION_NAMES: Record<string, string> = {
  full_body: "Fullkropp",
  upper: "Overkropp",
  lower: "Underkropp",
  push: "Push",
  pull: "Pull",
  legs: "Bein",
  easy_short: "Rolig kortløp",
  fast_short: "Rask kortløp",
  long: "Langtur",
};

export const EMPTY_HISTORY =
  "Ingen økter ennå. Når du har logget din første økt, dukker den opp her.";

/** «Tirsdag 24. november» for a calendar date `YYYY-MM-DD`. */
export function historyDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  return `${DAY_NAMES[weekday]} ${day}. ${MONTHS[month - 1]}`;
}

const sessionName = (nameKey: string) => SESSION_NAMES[nameKey] ?? nameKey;
const effortText = (entry: HistoryEntry) =>
  entry.effort ? EFFORT[entry.effort] : "Fullført ved midnatt";

function StatusLine({ entry }: { entry: HistoryEntry }) {
  const status = STATUS[entry.status];
  return (
    <span className="text-meta text-text-muted">
      <span aria-hidden="true">{status.icon} </span>
      {status.text} · {effortText(entry)}
    </span>
  );
}

export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <>
        <p className="text-body text-text">{EMPTY_HISTORY}</p>
        <Link href="/uke" className={buttonClass("primary")}>
          Gå til Uke
        </Link>
      </>
    );
  }
  return (
    <ul className="flex flex-col gap-gap-card" aria-label="Fullførte økter">
      {entries.map((entry) => (
        <li key={entry.slotId}>
          <Link
            href={`/historikk/${entry.slotId}`}
            className="flex min-h-tap-button flex-col gap-1 rounded-md border border-border bg-surface p-4 text-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="text-label text-text-muted">{historyDate(entry.date)}</span>
            <span className="text-title [overflow-wrap:anywhere]">
              {sessionName(entry.nameKey)}
            </span>
            <StatusLine entry={entry} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HistoryDetailView({ detail }: { detail: HistoryDetail }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-label text-text-muted">{historyDate(detail.date)}</p>
        <h1 className="text-display text-text [overflow-wrap:anywhere]">
          {sessionName(detail.nameKey)}
        </h1>
        <StatusLine entry={detail} />
      </div>

      {detail.kind === "run" ? (
        detail.run ? (
          <dl className="flex flex-col rounded-md border border-border bg-surface px-4">
            {[
              ["Distanse", `${formatKm(detail.run.distanceKm)} km`],
              ["Tid", formatDuration(detail.run.durationSeconds)],
              [
                "Pace",
                `${formatPace(detail.run.durationSeconds, detail.run.distanceKm) ?? "–"} min/km`,
              ],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={`flex min-h-tap-min items-center justify-between gap-4 py-2 ${index > 0 ? "border-t border-border" : ""}`}
              >
                <dt className="text-meta text-text-muted">{label}</dt>
                <dd className="text-body text-text">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-body text-text">Ingen løpetur lagret.</p>
        )
      ) : (
        <ul className="flex flex-col gap-gap-card">
          {detail.exercises.map((exercise) => (
            <li
              key={exercise.exerciseId}
              className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4"
            >
              <h2 className="text-title text-text [overflow-wrap:anywhere]">{exercise.name}</h2>
              {exercise.sets.length === 0 ? (
                <p className="text-meta text-text-muted">Ingen sett logget</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {exercise.sets.map((set) => (
                    <li key={set.setNumber} className="text-body text-text">
                      Sett {set.setNumber}:{" "}
                      {set.loadKg === null ? "" : `${formatKg(set.loadKg)} kg × `}
                      {set.reps} reps
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {detail.note ? (
        <section aria-label="Notat" className="flex flex-col gap-1">
          <h2 className="text-label text-text">Notat</h2>
          <p className="text-body text-text [overflow-wrap:anywhere]">{detail.note}</p>
        </section>
      ) : null}

      <Link href="/historikk" className={buttonClass("secondary")}>
        Tilbake til historikken
      </Link>
    </>
  );
}
