// Medical statements are caught in code (Story 4.4, AD-11, FR13, R11, NFR4). Before a chat message
// reaches any provider, `classifyMedical` matches it against two Norwegian word lists. On a match
// the app shows the fixed R11 reply and sends nothing anywhere. Only for pain or injury in a body
// part it recognises, never for an acute symptom, code may offer to swap the affected exercise.
// The lists below were written for this story and are reviewed in its pull request. Pure: no I/O.

/** The fixed R11 reply, verbatim. */
export const R11_REPLY =
  "Vi kan beklageligvis ikke bistå med medisinsk rådgivning. Anbefaler deg å ta kontakt med legen eller annen hjelp for videre oppfølging.";

/** The swap question after the R11 reply, in the same muted style. */
export const SWAP_QUESTION = "Vil du bytte øvelse?";

/**
 * Acute symptoms: never a swap offer, only the fixed reply. Stems, matched anywhere in the
 * lower-cased message, so «besvimte» and «besvimelse» both match «besvim».
 */
export const ACUTE_WORDS = [
  "brystsmert",
  "smerter i brystet",
  "smerte i brystet",
  "vondt i brystet",
  "trykk i brystet",
  "besvim",
  "svimmel",
  "tung pust",
  "tungpust",
  "pustebesvær",
  "får ikke puste",
  "klarer ikke å puste",
  "lammelse",
  "lam i",
  "nummen",
  "hjertebank",
  "uregelmessig hjerte",
  "bevisstløs",
  "kramper",
  "kaster opp blod",
] as const;

/** Pain or injury. */
export const PAIN_WORDS = [
  "vondt",
  "smerte",
  "skade",
  "forstu",
  "forstrekk",
  "strekk",
  "betent",
  "betennelse",
  "hoven",
  "brudd",
  "verker",
  "prolaps",
  "vrikket",
  "overtråkk",
] as const;

export type BodyPart = "knee" | "back" | "shoulder" | "calf" | "hip" | "thigh";

/** Body-part stems and the library's primary muscles each one covers. */
export const BODY_PARTS: Record<
  BodyPart,
  { stems: readonly string[]; muscles: readonly string[] }
> = {
  knee: { stems: ["kne"], muscles: ["quadriceps", "hamstrings"] },
  back: { stems: ["rygg"], muscles: ["lower back"] },
  shoulder: { stems: ["skuld"], muscles: ["shoulders"] },
  calf: { stems: ["legg", "ankel", "akilles"], muscles: ["calves"] },
  hip: { stems: ["hofte", "sete", "rumpe"], muscles: ["glutes"] },
  thigh: { stems: ["lår"], muscles: ["quadriceps", "hamstrings"] },
};

export type MedicalClass =
  { kind: "none" } | { kind: "acute" } | { kind: "pain"; bodyPart: BodyPart | null };

const normalise = (text: string) => text.toLocaleLowerCase("nb").replace(/\s+/g, " ");

/**
 * Classifies a chat message: an acute symptom wins over pain; pain returns the first body part it
 * recognises, or null.
 */
export function classifyMedical(message: string): MedicalClass {
  const text = normalise(message);
  if (ACUTE_WORDS.some((word) => text.includes(word))) return { kind: "acute" };
  if (!PAIN_WORDS.some((word) => text.includes(word))) return { kind: "none" };
  const entry = (Object.entries(BODY_PARTS) as [BodyPart, (typeof BODY_PARTS)[BodyPart]][]).find(
    ([, part]) => part.stems.some((stem) => text.includes(stem)),
  );
  return { kind: "pain", bodyPart: entry?.[0] ?? null };
}

/** An exercise in the sessions still to come, as plain data. */
export type UpcomingExercise = { name: string; primaryMuscles: readonly string[] };

/**
 * The exercise to offer to swap: the first upcoming exercise whose primary muscles match the body
 * part. Null for an acute symptom, pain without a body part, or no matching exercise.
 */
export function offeredExercise(
  classification: MedicalClass,
  upcoming: readonly UpcomingExercise[],
): string | null {
  if (classification.kind !== "pain" || classification.bodyPart === null) return null;
  const muscles = BODY_PARTS[classification.bodyPart].muscles;
  return upcoming.find((e) => e.primaryMuscles.some((m) => muscles.includes(m)))?.name ?? null;
}
