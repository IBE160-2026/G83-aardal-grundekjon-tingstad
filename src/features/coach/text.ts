// The chat's fixed texts and limits (Story 4.1), shared by the server code and the client
// components, so both always show the same words. Pure: no I/O, no `server-only`.

export const MAX_MESSAGE_LENGTH = 1000;

export const CHAT_MESSAGES = {
  empty: "Skriv en melding til coachen.",
  tooLong: `Meldingen kan ha maks ${MAX_MESSAGE_LENGTH} tegn.`,
  failed: "Noe gikk galt. Planen er uendret.",
  busy: "Coachen svarer allerede på denne meldingen.",
} as const;
