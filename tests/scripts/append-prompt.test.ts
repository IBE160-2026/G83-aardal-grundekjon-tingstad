import { describe, expect, it } from "vitest";

import { formatEntry, shouldLog, slugify } from "../../scripts/append-prompt.mjs";

describe("slugify", () => {
  it("matches the existing .logs folder names", () => {
    expect(slugify("Knut Aardal")).toBe("knut-aardal");
    expect(slugify("Emilie Tingstad")).toBe("emilie-tingstad");
    expect(slugify("Caroline Grundekjøn")).toBe("caroline-grundekjon");
  });

  it("spells æ and å out and drops other accents", () => {
    expect(slugify("Ærlig Ås")).toBe("aerlig-as");
    expect(slugify("José Müller")).toBe("jose-muller");
  });
});

describe("shouldLog", () => {
  it("keeps ordinary prompts, skill commands and /clear", () => {
    expect(shouldLog("flett PR-en og git pull")).toBe(true);
    expect(shouldLog("/bmad-build story 1.5")).toBe(true);
    expect(shouldLog("/clear")).toBe(true);
  });

  it("skips empty prompts, contentless session commands and harness events", () => {
    expect(shouldLog("")).toBe(false);
    expect(shouldLog("/exit")).toBe(false);
    expect(shouldLog("/model opus")).toBe(false);
    expect(shouldLog("<task-notification>\n<task-id>x</task-id>\n</task-notification>")).toBe(
      false,
    );
  });
});

describe("formatEntry", () => {
  const now = new Date(2026, 11, 5, 9, 7);

  it("starts a section for a new session and quotes every line", () => {
    expect(formatEntry("første linje\n\nandre", "abc", "# Log\n", now)).toBe(
      "\n## 2026-12-05 09:07 — session `abc`\n\n> første linje\n>\n> andre\n\n",
    );
  });

  it("adds to the open section when the session is the same", () => {
    const existing = "# Log\n\n## 2026-12-05 09:00 — session `abc`\n\n> først\n\n";
    expect(formatEntry("neste", "abc", existing, now)).toBe("> neste\n\n");
  });

  it("adds a newline first when the file does not end with one", () => {
    expect(formatEntry("x", "abc", "# Log", now)).toMatch(/^\n\n## /);
  });
});
