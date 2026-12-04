import Link from "next/link";

import { buttonClass } from "@/shared/ui/button";

import type { LoggingSession } from "../log";
import { statusText } from "../progress";

// Øktoversikt (Story 3.1, UX-DR17): every exercise of today's strength session as an
// `exercise-row` with its status as icon and text, in any order, and «Fullfør økt» (Story 3.3)
// with no extra confirmation when sets are missing.

type Props = {
  slotId: string;
  title: string;
  day: string;
  session: LoggingSession;
};

export function SessionOverview({ slotId, title, day, session }: Props) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="text-label text-text-muted">{day}</p>
        <h1 className="text-display text-text [overflow-wrap:anywhere]">{title}</h1>
      </div>
      {session.active ? (
        <p className="text-body text-text">Velg en øvelse. Du bestemmer rekkefølgen selv.</p>
      ) : (
        <p className="text-body text-text">
          <span aria-hidden="true">✓ </span>Økta er fullført.
        </p>
      )}
      <ul className="flex flex-col gap-gap-card">
        {session.exercises.map((exercise) => {
          const status = statusText(exercise);
          return (
            <li key={exercise.exerciseId}>
              <Link
                href={`/okt/${slotId}/${exercise.exerciseId}`}
                className="flex min-h-tap-button flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md border border-border bg-surface p-4 text-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="min-w-0 text-title [overflow-wrap:anywhere]">{exercise.name}</span>
                <span className="flex items-center gap-3">
                  <span
                    className={`text-meta ${exercise.status === "done" ? "text-success" : "text-text-muted"}`}
                  >
                    <span aria-hidden="true">{status.icon} </span>
                    {status.text}
                  </span>
                  <span aria-hidden="true" className="text-title text-text-muted">
                    ›
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {session.active ? (
        <Link href={`/okt/${slotId}/fullfor`} className={buttonClass("primary")}>
          Fullfør økt
        </Link>
      ) : null}
    </>
  );
}
