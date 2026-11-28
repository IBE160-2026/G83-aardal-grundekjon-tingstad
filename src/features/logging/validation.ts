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
