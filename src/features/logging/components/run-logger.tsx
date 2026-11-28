"use client";

import { useRouter } from "next/navigation";
import { startTransition, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Stepper } from "@/shared/ui/stepper";

import { saveRunAction } from "../actions";
import {
  DISTANCE_STEP_KM,
  DURATION_STEP_SECONDS,
  formatDuration,
  formatKm,
  parseDuration,
  type RunErrors,
  validateRun,
} from "../validation";

// Løpelogg (Story 3.2, UX-DR19): one screen with «Distanse (km)» and «Tid (min:sek)», and
// «Fullfør økt» as the only primary button. The run is saved on the server, and then the effort
// screen opens (Story 3.3).

const SAVE_FAILED = "Kunne ikke lagre økta. Prøv igjen.";
const SAVED = "Løpeturen er lagret.";
const FAST_SHORT_NOTE =
  "Denne økta skal kjennes tung. Distansen er fast, så prøv å løpe litt raskere enn sist.";

type Props = {
  slotId: string;
  runType: string;
  active: boolean;
  /** The saved values, or null: both fields then start empty (decision 2026-11-28). */
  saved: { distanceKm: number; durationSeconds: number } | null;
  /** The previous pace of this run type, «m:ss» per km (Story 3.5), or null the first time. */
  previousPace?: string | null;
};

export function RunLogger({ slotId, runType, active, saved, previousPace = null }: Props) {
  const router = useRouter();
  const [distance, setDistance] = useState(saved ? formatKm(saved.distanceKm) : "");
  const [duration, setDuration] = useState(saved ? formatDuration(saved.durationSeconds) : "");
  const [errors, setErrors] = useState<RunErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  function finish() {
    const checked = validateRun({ distance, duration });
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    // A second press while the first is saving does nothing (NFR9).
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setErrors({});
    setSaveError(null);
    startTransition(async () => {
      try {
        const result = await saveRunAction({ slotId, distance, duration });
        if (!result.ok) {
          // The values stay in the steppers.
          if (result.fieldErrors?.distance || result.fieldErrors?.duration) {
            setErrors({
              distance: result.fieldErrors.distance,
              duration: result.fieldErrors.duration,
            });
          } else {
            setSaveError(result.code === "unexpected" ? SAVE_FAILED : result.message);
          }
          return;
        }
        // The effort screen takes over after the save (Story 3.3).
        setStatus(SAVED);
        router.push(`/okt/${slotId}/fullfor`);
      } catch {
        setSaveError(SAVE_FAILED);
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  if (!active) {
    return (
      <p className="text-body text-text">
        <span aria-hidden="true">✓ </span>Økta er fullført.
        {saved
          ? ` Du løp ${formatKm(saved.distanceKm)} km på ${formatDuration(saved.durationSeconds)}.`
          : ""}
      </p>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-gap-card">
      {runType === "fast_short" ? (
        <p className="rounded-md border-2 border-accent bg-surface p-4 text-body text-text">
          {FAST_SHORT_NOTE}
        </p>
      ) : null}
      {runType === "fast_short" && previousPace ? (
        <p className="text-body text-text">
          Sist løp du denne på {previousPace} per km. Klarer du å slå det i dag?
        </p>
      ) : null}
      <Stepper
        label="Distanse (km)"
        name="distance"
        value={distance}
        onChange={(value) => {
          setDistance(value);
          setErrors((e) => ({ ...e, distance: undefined }));
          setStatus(null);
        }}
        step={DISTANCE_STEP_KM}
        noun="distanse"
        stepLabel="0,1 km"
        formatValue={formatKm}
        decimals
        error={errors.distance}
      />
      <Stepper
        label="Tid (min:sek)"
        name="duration"
        value={duration}
        onChange={(value) => {
          setDuration(value);
          setErrors((e) => ({ ...e, duration: undefined }));
          setStatus(null);
        }}
        step={DURATION_STEP_SECONDS}
        noun="tid"
        stepLabel="5 sekunder"
        parseValue={parseDuration}
        formatValue={formatDuration}
        inputMode="text"
        error={errors.duration}
      />
      <p role="status" className="text-label text-text empty:hidden">
        {status}
      </p>
      <p role="alert" className="text-label text-error empty:hidden">
        {saveError}
      </p>
      <div className="flex-1" />
      <Button variant="primary" pending={pending} onClick={finish}>
        Fullfør økt
      </Button>
    </div>
  );
}
