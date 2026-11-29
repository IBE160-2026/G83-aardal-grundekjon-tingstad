import type { CoachProvider } from "./types";

// The Demo provider (AD-9): recorded replies, no key, no network. Recordings with plan changes
// arrive in Stories 4.2 and 4.5 (`data/coach-demo/`); until then every message gets this reply.

export const DEMO_REPLY =
  "I demomodus svarer coachen med innspilte svar, og denne meldingen har ikke noe innspilt svar. Planen din er uendret.";

export const demoProvider: CoachProvider = {
  kind: "demo",
  async reply() {
    return { ok: true, reply: DEMO_REPLY };
  },
};
