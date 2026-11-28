"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getUserId, UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";
import { type ActionResult, fail, ok } from "@/shared/lib/result";

import { EDIT_MESSAGES, type EditPreview, previewProfileEdit, saveProfileEdit } from "./edit";
import { type Theme, THEME_COOKIE, THEME_COOKIE_MAX_AGE, themeSchema } from "./theme";

const INVALID_THEME_MESSAGE = "Vi kunne ikke lagre valget. Prøv igjen.";

/**
 * Stores the theme choice in a device cookie (AD-14). No session is needed: the theme is a
 * setting of this device, not user data, and it survives logout. «Følg system» deletes the
 * cookie, so the server sets no `data-theme` and the CSS follows the operating system.
 */
export async function setThemeAction(input: unknown): Promise<ActionResult<Theme>> {
  const parsed = themeSchema.safeParse(input);
  if (!parsed.success) return fail("invalid", INVALID_THEME_MESSAGE);

  const theme = parsed.data;
  const jar = await cookies();
  if (theme === "system") {
    jar.delete(THEME_COOKIE);
  } else {
    // Only the server reads it; the picker sets data-theme on the page itself.
    jar.set(THEME_COOKIE, theme, {
      path: "/",
      maxAge: THEME_COOKIE_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
    });
  }
  return ok(theme);
}

/** «Lagre endringer» in «Rediger profil»: what the change does to this week. Saves nothing. */
export async function previewProfileEditAction(
  answers: unknown,
): Promise<ActionResult<EditPreview>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  try {
    // The clock is read here and passed down, so the plan code stays testable (AD-13).
    return await previewProfileEdit(userId, answers, new Date());
  } catch (error) {
    console.error("Profile edit preview failed", error);
    return fail("unexpected", EDIT_MESSAGES.unexpected);
  }
}

/** «Bekreft» in the dialog: replans and saves, then goes to Uke. Never returns on success. */
export async function saveProfileEditAction(
  answers: unknown,
  base: unknown,
): Promise<ActionResult<null>> {
  const userId = await getUserId();
  if (!userId) return fail("unauthorized", UNAUTHORIZED_MESSAGE);
  let result: ActionResult<null>;
  try {
    result = await saveProfileEdit(userId, answers, base, new Date());
  } catch (error) {
    console.error("Profile edit failed", error);
    return fail("unexpected", EDIT_MESSAGES.unexpected);
  }
  if (!result.ok) return result;
  revalidatePath("/", "layout");
  redirect("/uke");
}
