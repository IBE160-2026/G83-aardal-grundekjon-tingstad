"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Stepper } from "@/shared/ui/stepper";

import { logSetAction, removeSetAction } from "../actions";
import type { ExerciseProgress } from "../progress";
import { formatKg, LOAD_STEP_KG, type SetErrors, validateSet } from "../validation";

// The exercise card (Story 3.1, UX-DR18): name, «Sett N av M», steppers for load and reps,
// «Logg sett», and the logged sets (tap to change, ✕ to remove). Each set is saved on the server
// at once. After the last set the card moves on to the next unfinished exercise or the overview.

const SAVE_FAILED = "Kunne ikke lagre settet. Prøv igjen.";
const FIRST_TIME_HINT =
  "Velg en vekt du kan løfte kontrollert. Neste gang foreslår vi en vekt til deg.";

type Props = {
  slotId: string;
  exercise: ExerciseProgress;
  active: boolean;
  firstTime: boolean;
  /** The starting values: the previous set's, else empty load and the planned reps. */
  initialLoad: string;
  initialReps: string;
  /** Set by the previous card when it moved on, so the announcement is not lost. */
  announced: string | null;
  /** What the user did last time (Story 3.5); null when the exercise was not logged before. */
  lastTime: { loadKg: number | null; reps: number } | null;
  /** The load stored on the plan for this session, or null when it has none yet. */
  recommended: number | null;
  /**
   * A new program's guidance (R13, Story 2.7b): the old exercise this one took over for and its
   * last load. Shown only until the exercise is logged (`lastTime` null); never fills the field.
   */
  guide: { name: string; loadKg: number } | null;
};

export function ExerciseLogger({
  slotId,
  exercise,
  active,
  firstTime,
  initialLoad,
  initialReps,
  announced,
  lastTime,
  recommended,
  guide,
}: Props) {
  const router = useRouter();
  const [load, setLoad] = useState(initialLoad);
  const [reps, setReps] = useState(initialReps);
  const [editing, setEditing] = useState<number | null>(null);
  const [errors, setErrors] = useState<SetErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(announced);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  const setNumber = editing ?? exercise.nextSetNumber;
  const overview = `/okt/${slotId}`;

  function run(task: () => Promise<void>) {
    // A second press while the first is saving does nothing (NFR9).
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setSaveError(null);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setSaveError(SAVE_FAILED);
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  function logSet() {
    if (setNumber === null) return;
    const checked = validateSet(
      { load: exercise.bodyweight ? null : load, reps },
      exercise.bodyweight,
    );
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const wasEditing = editing !== null;
    run(async () => {
      const result = await logSetAction({
        slotId,
        exerciseId: exercise.exerciseId,
        setNumber,
        load: exercise.bodyweight ? null : load,
        reps,
      });
      if (!result.ok) {
        // The values stay in the steppers.
        if (result.fieldErrors?.load || result.fieldErrors?.reps) {
          setErrors({ load: result.fieldErrors.load, reps: result.fieldErrors.reps });
        } else {
          setSaveError(result.code === "unexpected" ? SAVE_FAILED : result.message);
        }
        return;
      }
      const message = `Sett ${result.data.setNumber} logget. Neste!`;
      setStatus(message);
      setEditing(null);
      if (!wasEditing && result.data.next !== undefined) {
        const query = `?logget=${result.data.setNumber}`;
        router.push(result.data.next ? `${overview}/${result.data.next}${query}` : overview);
        return;
      }
      router.refresh();
    });
  }

  function edit(number: number) {
    const set = exercise.logged.find((s) => s.setNumber === number);
    if (!set) return;
    setEditing(number);
    setLoad(set.loadKg === null ? "" : formatKg(set.loadKg));
    setReps(String(set.reps));
    setErrors({});
  }

  function remove(number: number) {
    run(async () => {
      const result = await removeSetAction({
        slotId,
        exerciseId: exercise.exerciseId,
        setNumber: number,
      });
      if (!result.ok) {
        setSaveError(result.code === "unexpected" ? SAVE_FAILED : result.message);
        return;
      }
      setEditing(null);
      setStatus(`Sett ${number} fjernet.`);
      router.refresh();
    });
  }

  return (
    <article className="flex flex-col gap-gap-card rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-display text-text [overflow-wrap:anywhere]">{exercise.name}</h1>
        <p className="text-label text-text-muted">
          {setNumber === null
            ? "Alle sett er logget"
            : `Sett ${setNumber} av ${exercise.sets}${editing !== null ? " (endrer)" : ""}`}
          {" · "}
          {exercise.reps} repetisjoner{exercise.bodyweight ? " · kroppsvekt" : ""}
        </p>
      </div>

      {lastTime ? (
        <p className="text-label text-text">
          {exercise.bodyweight || lastTime.loadKg === null
            ? `Forrige: ${lastTime.reps} reps`
            : `Forrige: ${formatKg(lastTime.loadKg)} kg`}
          {recommended !== null && !exercise.bodyweight ? (
            <>
              {" · "}
              <span className="text-accent">Anbefalt: {formatKg(recommended)} kg</span>
            </>
          ) : null}
        </p>
      ) : guide && !exercise.bodyweight ? (
        <p className="text-label text-text">
          I forrige program: {guide.name}, {formatKg(guide.loadKg)} kg
        </p>
      ) : null}

      {firstTime && active ? (
        <p className="rounded-md border-2 border-accent bg-surface p-4 text-body text-text">
          {FIRST_TIME_HINT}
        </p>
      ) : null}

      <p role="status" className="text-label text-text empty:hidden">
        {status}
      </p>

      {active ? null : (
        <p className="text-body text-text">
          <span aria-hidden="true">✓ </span>Økta er fullført.
        </p>
      )}

      {active && setNumber !== null ? (
        <>
          {exercise.bodyweight ? null : (
            <Stepper
              label="Vekt (kg)"
              name="load"
              value={load}
              onChange={(value) => {
                setLoad(value);
                setErrors((e) => ({ ...e, load: undefined }));
              }}
              step={LOAD_STEP_KG}
              noun="vekt"
              unit="kilo"
              decimals
              error={errors.load}
            />
          )}
          <Stepper
            label="Reps"
            name="reps"
            value={reps}
            onChange={(value) => {
              setReps(value);
              setErrors((e) => ({ ...e, reps: undefined }));
            }}
            step={1}
            noun="reps"
            error={errors.reps}
          />
          <Button variant="primary" pending={pending} onClick={logSet}>
            {editing !== null ? `Lagre sett ${editing}` : "Logg sett"}
          </Button>
          {editing !== null ? (
            <Button variant="text" onClick={() => setEditing(null)}>
              Avbryt endring
            </Button>
          ) : null}
        </>
      ) : null}

      {/* Outside the stepper block, so a failed «Fjern» after the last set is not silent. */}
      {active ? (
        <p role="alert" className="text-label text-error empty:hidden">
          {saveError}
        </p>
      ) : null}

      {exercise.logged.length > 0 ? (
        <section aria-label="Loggede sett" className="flex flex-col gap-2">
          <h2 className="text-label text-text">Loggede sett</h2>
          <ul className="flex flex-col gap-2">
            {exercise.logged.map((set) => {
              const text = `Sett ${set.setNumber}: ${set.loadKg === null ? "" : `${formatKg(set.loadKg)} kg × `}${set.reps} reps`;
              return (
                <li key={set.setNumber} className="flex items-center gap-2">
                  {active ? (
                    <>
                      <button
                        type="button"
                        onClick={() => edit(set.setNumber)}
                        aria-label={`Endre ${text.toLowerCase()}`}
                        className="min-h-tap-min min-w-0 flex-1 cursor-pointer rounded-md border border-text-muted px-3 text-left text-body text-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {text}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(set.setNumber)}
                        aria-label={`Fjern sett ${set.setNumber}`}
                        className="flex min-h-tap-min min-w-tap-min cursor-pointer items-center justify-center rounded-sm text-title text-text focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span aria-hidden="true">✕</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-body text-text">{text}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <Link
        href={overview}
        className="min-h-tap-min self-start rounded-sm px-2 text-label text-primary underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span aria-hidden="true">‹&nbsp;</span>Til øktoversikten
      </Link>
    </article>
  );
}
