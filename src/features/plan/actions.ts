"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getUserId, UNAUTHORIZED_MESSAGE } from "@/shared/auth/session";

import { dismissHint, WELCOME_HINT } from "./hints";
import { chooseRenewal, RENEWAL_MESSAGES, renewalAnswerSchema } from "./renewal";

/**
 * Closes the welcome hint on Uke for the signed-in user. The user id comes only from the session;
 * without one nothing happens. A plain form action, so it also works without JavaScript.
 */
export async function dismissWelcomeHintAction(): Promise<void> {
  const userId = await getUserId();
  if (!userId) return;
  await dismissHint(userId, WELCOME_HINT);
  revalidatePath("/uke");
}

/**
 * The program card's two buttons (Story 2.7, R13): `answer` is `new` or `continue`. Used with
 * `useActionState`, and also works as a plain form post. An invalid answer comes back as a
 * plain-text message and stores nothing; a second press finds the first answer and changes
 * nothing (NFR9). A stored or ignored answer ends on Uke.
 */
export async function chooseProgramAction(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  const userId = await getUserId();
  if (!userId) return UNAUTHORIZED_MESSAGE;
  const parsed = renewalAnswerSchema.safeParse(formData.get("answer"));
  if (!parsed.success) return RENEWAL_MESSAGES.invalid;
  try {
    // The clock is read here and passed down, so the plan code stays testable (AD-13).
    await chooseRenewal(userId, parsed.data, new Date());
  } catch (error) {
    console.error("Program choice failed", error);
    return RENEWAL_MESSAGES.unexpected;
  }
  revalidatePath("/uke");
  redirect("/uke");
}
