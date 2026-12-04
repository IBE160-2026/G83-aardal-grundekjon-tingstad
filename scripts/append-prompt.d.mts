// Types for the pure helpers in append-prompt.mjs, so the unit tests can import them.
export function slugify(name: string): string;
export function shouldLog(prompt: string): boolean;
export function formatEntry(
  prompt: string,
  sessionId: string,
  existing: string,
  now?: Date,
): string;
