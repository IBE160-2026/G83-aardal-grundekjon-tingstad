// Medical statements are caught in code (Story 4.4, AD-11, FR13, R11, NFR4). Before a chat message
// reaches any provider, `classifyMedical` matches it against two Norwegian word lists. On a match
// the app shows the fixed R11 reply and sends nothing anywhere. Only for pain or injury in a body
// part it recognises, never for an acute symptom, code may offer to swap the affected exercise.
// The lists below were written for this story and are reviewed in its pull request; the Epic 4
// code review added the training words, plain negations and more body parts. When in doubt a
// message is caught: acute symptoms are matched before anything is removed. Pure: no I/O.

/** The fixed R11 reply, verbatim. */
export const R11_REPLY =
  "Vi kan beklageligvis ikke bistå med medisinsk rådgivning. Anbefaler deg å ta kontakt med legen eller annen hjelp for videre oppfølging. Ved akutte symptomer, ring 113.";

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
  "lam i arm",
  "lam i bein",
  "lam i ben",
  "lam i ansikt",
  "lam i hånd",
  "lam i fot",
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

/**
 * Ordinary training words that contain a pain or body-part stem. They are removed before pain
 * and body parts are matched, so «strekkøvelser» and «skadefri» are not pain, and «knebøy» is
 * an exercise, not the knee.
 */
export const TRAINING_WORDS = [
  "strekkøvelse",
  "strekke ut",
  "tøy og strekk",
  "skadefri",
  "uskadd",
  "skadeforebygg",
  "knebøy",
  "fotball",
  "legge ",
  "legger ",
] as const;

/**
 * Plain negations of pain: «ikke vondt», «ingen smerter», «ikke noe vondt», «ikke lenger vondt».
 * Anything vaguer, such as «ikke så vondt», is still pain.
 */
const NEGATED_PAIN = /(?:ikke|ingen) (?:noe |lenger )?(?:vondt|smerter?|skader?|skadet)/g;

export type BodyPart =
  "knee" | "back" | "shoulder" | "calf" | "hip" | "thigh" | "neck" | "elbow" | "wrist";

/** Body-part stems, matched at the start of a word, and the library's primary muscles each covers. */
export const BODY_PARTS: Record<
  BodyPart,
  { stems: readonly string[]; muscles: readonly string[] }
> = {
  knee: { stems: ["kne", "knær"], muscles: ["quadriceps", "hamstrings"] },
  back: { stems: ["rygg"], muscles: ["lower back"] },
  shoulder: { stems: ["skuld"], muscles: ["shoulders"] },
  calf: { stems: ["legg", "ankel", "akilles", "fot", "føtt"], muscles: ["calves"] },
  hip: { stems: ["hofte", "sete", "rumpe"], muscles: ["glutes"] },
  thigh: { stems: ["lår"], muscles: ["quadriceps", "hamstrings"] },
  neck: { stems: ["nakke"], muscles: ["shoulders"] },
  elbow: { stems: ["albue"], muscles: ["biceps", "triceps"] },
  wrist: { stems: ["håndledd"], muscles: ["chest", "triceps", "biceps"] },
};

export type MedicalClass =
  { kind: "none" } | { kind: "acute" } | { kind: "pain"; bodyPart: BodyPart | null };

const normalise = (text: string) => ` ${text.toLocaleLowerCase("nb").replace(/\s+/g, " ")} `;

const LETTER = /[a-zæøå]/;

/** Where a stem starts a word in the text, or -1, so «trygg» does not mention the back. */
function wordStart(text: string, stem: string): number {
  for (let at = text.indexOf(stem); at >= 0; at = text.indexOf(stem, at + 1)) {
    if (!LETTER.test(text[at - 1] ?? " ")) return at;
  }
  return -1;
}

/**
 * Classifies a chat message: an acute symptom wins over pain. Pain returns the body part nearest
 * the first pain word, so «vondt i ryggen etter mye gåing på kneet» is the back, or null.
 */
export function classifyMedical(message: string): MedicalClass {
  const original = normalise(message);
  if (ACUTE_WORDS.some((word) => original.includes(word))) return { kind: "acute" };

  let text = original.replace(NEGATED_PAIN, " ");
  for (const word of TRAINING_WORDS) text = text.replaceAll(word, " ");
  const painAt = PAIN_WORDS.map((word) => text.indexOf(word)).filter((at) => at >= 0);
  if (painAt.length === 0) return { kind: "none" };
  const first = Math.min(...painAt);

  let nearest: { part: BodyPart; distance: number } | null = null;
  for (const [part, { stems }] of Object.entries(BODY_PARTS) as [
    BodyPart,
    { stems: readonly string[] },
  ][]) {
    for (const stem of stems) {
      const at = wordStart(text, stem);
      const distance = Math.abs(at - first);
      if (at >= 0 && (!nearest || distance < nearest.distance)) nearest = { part, distance };
    }
  }
  return { kind: "pain", bodyPart: nearest?.part ?? null };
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
