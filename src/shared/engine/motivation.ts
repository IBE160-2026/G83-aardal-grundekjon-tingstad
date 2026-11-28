// The motivational message after a finished session (Story 3.6, FR17). Pure: the caller passes this
// session's values and the previous ones of the same exercise or run type. Wording follows the
// tone in EXPERIENCE.md: cheering and supportive, short sentences, no guilt.

export type MotivationInput =
  | {
      kind: "strength";
      /** Per exercise: its Norwegian name, this session's load and the previous session's load. */
      exercises: { name: string; loadKg: number | null; previousLoadKg: number | null }[];
      /** True when any exercise of this session was logged in an earlier session. */
      loggedBefore: boolean;
    }
  | { kind: "run"; distanceKm: number; previousDistanceKm: number | null };

export const MOTIVATION = {
  first: "Bra jobba! Du er i gang.",
  lighter: "Bra jobba! Hver økt teller.",
  sameStrength: "Like sterkt som sist. Stabilt og bra!",
  sameRun: "Like langt som sist. Bra jobba!",
} as const;

const decimal = (value: number) => String(Math.round(value * 10) / 10).replace(".", ",");
const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase("nb") + text.slice(1);

/** The message that compares this session with the previous one of the same type. */
export function motivationMessage(input: MotivationInput): string {
  if (input.kind === "run") {
    if (input.previousDistanceKm === null) return MOTIVATION.first;
    const more = Math.round((input.distanceKm - input.previousDistanceKm) * 10) / 10;
    if (more > 0) return `Du løp ${decimal(more)} km lenger enn sist. Sterk økt!`;
    return more === 0 ? MOTIVATION.sameRun : MOTIVATION.lighter;
  }

  const compared = input.exercises.flatMap((e) =>
    e.loadKg !== null && e.previousLoadKg !== null
      ? [{ name: e.name, more: Math.round((e.loadKg - e.previousLoadKg) * 10) / 10 }]
      : [],
  );
  if (compared.length === 0) return input.loggedBefore ? MOTIVATION.lighter : MOTIVATION.first;
  const best = compared.reduce((a, b) => (b.more > a.more ? b : a));
  if (best.more > 0) {
    return `Du løftet ${decimal(best.more)} kg mer i ${lowerFirst(best.name)} enn sist. Sterk økt!`;
  }
  return best.more === 0 ? MOTIVATION.sameStrength : MOTIVATION.lighter;
}
