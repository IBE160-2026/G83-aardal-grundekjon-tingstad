import Link from "next/link";

import { Banner } from "@/shared/ui/banner";
import { HintCard } from "@/shared/ui/hint-card";
import { ProgressBar } from "@/shared/ui/progress-bar";

import { dismissWelcomeHintAction } from "../actions";
import type { CurrentWeek } from "../week";
import { ProgramCard } from "./program-card";
import {
  buildDays,
  dayName,
  distanceText,
  nextSession,
  nextSessionText,
  NO_SESSIONS_LEFT,
  progressText,
  NEW_WEEK_BANNER,
  REST_LINES,
  sessionName,
  type DayView,
} from "../view";

// Uke: the new-week banner (Story 2.5), the counter, the welcome hint, «Neste økt» and a day-row
// per day (Story 2.3, FR4, FR5).
// No week browsing and no change marker (FR15).

function sessionMeta(day: Extract<DayView, { type: "session" }>): string | null {
  const { session } = day;
  return session.kind === "run" && session.distanceKm !== null
    ? distanceText(session.distanceKm)
    : null;
}

function DayRow({
  day,
  focus,
  activeSlotId,
}: {
  day: DayView;
  focus: CurrentWeek["focus"];
  activeSlotId: string | null;
}) {
  const base = "flex flex-col gap-1 rounded-md bg-surface text-text";
  const name = dayName(day.date);
  if (day.type === "rest") {
    return (
      <li
        className={`${base} border border-border p-4 text-text-muted ${day.today ? "border-2 border-primary p-5" : ""}`}
      >
        <span className="text-label">
          {name}
          {day.today ? " (i dag)" : ""}
        </span>
        <span className="text-body">Hviledag</span>
        <span className="text-meta">{REST_LINES[focus]}</span>
      </li>
    );
  }
  const meta = sessionMeta(day);
  // Today's strength session opens logging (Story 3.1); everything else the plan's session page.
  const logs = day.today && day.session.kind === "strength";
  const resume = logs && activeSlotId === day.session.slotId;
  return (
    <li>
      <Link
        href={logs ? `/okt/${day.session.slotId}` : `/uke/${day.session.slotId}`}
        className={`${base} min-h-tap-min border ${day.today ? "border-2 border-primary p-5" : "border-border p-4"} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
      >
        <span className="text-label">
          {name}
          {day.today ? " (i dag)" : ""}
        </span>
        <span className="text-title [overflow-wrap:anywhere]">
          {sessionName(day.session.nameKey)}
        </span>
        {meta ? <span className="text-meta text-text-muted">{meta}</span> : null}
        {resume ? <span className="text-label text-primary">Fortsett økta</span> : null}
      </Link>
    </li>
  );
}

export function WeekView({
  week,
  showWelcome,
  activeSlotId = null,
}: {
  week: CurrentWeek;
  showWelcome: boolean;
  /** Today's session the user has started but not finished: «Fortsett økta» (Story 3.1). */
  activeSlotId?: string | null;
}) {
  const days = buildDays(week.weekStart, week.programStart, week.today, week.sessions);
  const todayHasSession = days.some((d) => d.today && d.type === "session");
  const next = todayHasSession ? null : nextSession(week.sessions, week.today);
  return (
    <>
      {/* Until Epic 3 logs sessions the banner shows the whole week; then it goes after the first. */}
      {week.isNewWeek ? <Banner label="Ny uke">{NEW_WEEK_BANNER}</Banner> : null}
      {/* Week 9 of a strength program: the program card takes the banner's place (Story 2.7). */}
      {week.programCard ? <ProgramCard /> : null}
      {showWelcome ? (
        <HintCard action={dismissWelcomeHintAction}>
          Velkommen! Her ser du uka di. Trykk på en økt for å se hva som står på planen.
        </HintCard>
      ) : null}
      {week.sessions.length === 0 ? (
        <p className="text-body text-text">{NO_SESSIONS_LEFT}</p>
      ) : (
        <ProgressBar
          label={progressText(0, week.sessions.length)}
          value={0}
          max={week.sessions.length}
        />
      )}
      {next ? <p className="text-body text-text">{nextSessionText(next)}</p> : null}
      <ul className="flex flex-col gap-gap-card">
        {days.map((day) => (
          <DayRow key={day.date} day={day} focus={week.focus} activeSlotId={activeSlotId} />
        ))}
      </ul>
    </>
  );
}
