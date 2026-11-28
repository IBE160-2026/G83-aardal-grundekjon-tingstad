// Motivational quotes after a finished session (Story 3.6, FR17, NFR10). A fixed list of short,
// original English lines in a cheering, supportive tone (team decision 2026-11-22: English, marked
// lang="en"). One is picked at random; no language model is called.

export const QUOTES = [
  "Strong today, stronger tomorrow.",
  "Every rep is a step forward.",
  "You showed up. That is the win.",
  "Small steps still move you.",
  "Progress loves consistency.",
  "Your future self says thank you.",
  "One session closer to your goal.",
  "Effort today, results tomorrow.",
  "You did the work. Be proud.",
  "Keep going. It is working.",
  "Done is better than perfect.",
  "Steady wins the long run.",
  "Rest well. You earned it.",
  "Strength is built one day at a time.",
  "Your body thanks you for this.",
  "Another brick in a strong wall.",
  "Showing up is half the work.",
  "Good work deserves a good rest.",
  "Today counts. So did you.",
  "Push a little, grow a lot.",
  "You are tougher than yesterday.",
  "Breathe in. You did it.",
  "Momentum starts with one session.",
  "Keep the streak in your heart.",
] as const;

/** One quote at random. `random` is injectable so tests can pick a known line. */
export function pickQuote(random: () => number = Math.random): string {
  return QUOTES[Math.min(QUOTES.length - 1, Math.floor(random() * QUOTES.length))];
}
