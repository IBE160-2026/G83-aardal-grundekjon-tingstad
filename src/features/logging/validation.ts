// Validation of one logged set (Story 3.1, FR7, AD-4). Pure, so the exercise card shows the same
// messages as the server, which validates again. Values arrive as typed text (decimal comma or
// point) or numbers.

export const MAX_REPS = 100;
export const MAX_LOAD_KG = 500;
export const LOAD_STEP_KG = 0.5;

export const SET_MESSAGES = {
  number: "Skriv et tall.",
  loadRequired: "Skriv en vekt.",
  loadNegative: "Vekt kan ikke være negativt.",
  loadStep: "Vekten må gå opp i halve kilo.",
  loadMax: `Vekten kan være høyst ${MAX_LOAD_KG} kg.`,
  loadBodyweight: "Skriv ingen vekt for kroppsvektøvelser.",
  repsNegative: "Reps kan ikke være negativt.",
  repsInteger: "Reps må være et helt tall.",
  repsMax: `Reps kan være høyst ${MAX_REPS}.`,
} as const;

export type SetValues = { loadKg: number | null; reps: number };
export type SetErrors = { load?: string; reps?: string };

/** A number typed with a decimal comma or point, or a number; null when it is not one. */
export function parseNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

const isBlank = (value: unknown) =>
  value === null || value === undefined || (typeof value === "string" && value.trim() === "");

function checkReps(value: unknown): string | number {
  const reps = parseNumber(value);
  if (reps === null) return SET_MESSAGES.number;
  if (reps < 0) return SET_MESSAGES.repsNegative;
  if (!Number.isInteger(reps)) return SET_MESSAGES.repsInteger;
  if (reps > MAX_REPS) return SET_MESSAGES.repsMax;
  return reps;
}

function checkLoad(value: unknown, bodyweight: boolean): string | number | null {
  if (bodyweight) return isBlank(value) ? null : SET_MESSAGES.loadBodyweight;
  if (isBlank(value)) return SET_MESSAGES.loadRequired;
  const load = parseNumber(value);
  if (load === null) return SET_MESSAGES.number;
  if (load < 0) return SET_MESSAGES.loadNegative;
  if (load > MAX_LOAD_KG) return SET_MESSAGES.loadMax;
  if (Math.abs(load / LOAD_STEP_KG - Math.round(load / LOAD_STEP_KG)) > 1e-9) {
    return SET_MESSAGES.loadStep;
  }
  return load;
}

/** The set's values, or the message for each field that is wrong. 0 reps is allowed. */
export function validateSet(
  input: { load: unknown; reps: unknown },
  bodyweight: boolean,
): { ok: true; values: SetValues } | { ok: false; errors: SetErrors } {
  const reps = checkReps(input.reps);
  const load = checkLoad(input.load, bodyweight);
  const errors: SetErrors = {};
  if (typeof reps === "string") errors.reps = reps;
  if (typeof load === "string") errors.load = load;
  if (errors.reps || errors.load) return { ok: false, errors };
  return { ok: true, values: { loadKg: load as number | null, reps: reps as number } };
}

/** A load in kg for display and for the stepper: 22.5 → «22,5». */
export function formatKg(kg: number): string {
  return String(kg).replace(".", ",");
}

// Validation of a logged run (Story 3.2, FR7, NFR9): distance in km with at most one decimal,
// time as min:sec. Pure, so Løpelogg shows the same messages as the server.

export const MAX_DISTANCE_KM = 100;
export const MAX_DURATION_SECONDS = 600 * 60;
export const DISTANCE_STEP_KM = 0.1;
export const DURATION_STEP_SECONDS = 5;

export const RUN_MESSAGES = {
  number: "Skriv et tall.",
  distancePositive: "Distansen må være mer enn 0 km.",
  distanceMax: `Distansen kan være høyst ${MAX_DISTANCE_KM} km.`,
  distanceDecimals: "Skriv distansen med høyst én desimal.",
  durationFormat: "Skriv tiden som min:sek, for eksempel 25:30.",
  durationPositive: "Tiden må være mer enn 0.",
  durationMax: "Tiden kan være høyst 600 minutter.",
} as const;

export type RunValues = { distanceKm: number; durationSeconds: number };
export type RunErrors = { distance?: string; duration?: string };

/** «25:30» → 1530 seconds; null when it is not minutes and two-digit seconds below 60. */
export function parseDuration(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** 1530 seconds → «25:30». */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** A distance for display and for the stepper: 5.2 → «5,2». */
export function formatKm(km: number): string {
  return (Math.round(km * 10) / 10).toFixed(1).replace(".", ",");
}

function checkDistance(value: unknown): string | number {
  const km = parseNumber(value);
  if (km === null) return RUN_MESSAGES.number;
  if (km <= 0) return RUN_MESSAGES.distancePositive;
  if (km > MAX_DISTANCE_KM) return RUN_MESSAGES.distanceMax;
  if (Math.abs(km * 10 - Math.round(km * 10)) > 1e-9) return RUN_MESSAGES.distanceDecimals;
  return Math.round(km * 10) / 10;
}

function checkDuration(value: unknown): string | number {
  const seconds = parseDuration(value);
  if (seconds === null) return RUN_MESSAGES.durationFormat;
  if (seconds <= 0) return RUN_MESSAGES.durationPositive;
  if (seconds > MAX_DURATION_SECONDS) return RUN_MESSAGES.durationMax;
  return seconds;
}

/** The run's values, or the message for each field that is wrong. */
export function validateRun(input: {
  distance: unknown;
  duration: unknown;
}): { ok: true; values: RunValues } | { ok: false; errors: RunErrors } {
  const distance = checkDistance(input.distance);
  const duration = checkDuration(input.duration);
  const errors: RunErrors = {};
  if (typeof distance === "string") errors.distance = distance;
  if (typeof duration === "string") errors.duration = duration;
  if (errors.distance || errors.duration) return { ok: false, errors };
  return {
    ok: true,
    values: { distanceKm: distance as number, durationSeconds: duration as number },
  };
}
