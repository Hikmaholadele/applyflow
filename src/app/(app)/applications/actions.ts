"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/use-form-action";
import { isStage } from "@/lib/stages";
import { CHECK_FIELDS, applicationSchema, fieldErrors, isCalendarDay, isUuid } from "@/lib/validation";
import { createApplication, deleteApplication, moveApplication, updateApplication } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { linkContact, unlinkContact } from "@/server/contacts";
import { viewUrl } from "./view-url";

const GONE = "This application no longer exists. It may have been deleted in another tab.";

export async function createAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  const id = await createApplication(user.id, parsed.data);
  revalidatePath("/", "layout");
  redirect(`/applications/${id}`);
}

export async function updateAction(id: string, from: string | undefined, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  if (!isUuid(id) || !(await updateApplication(user.id, id, parsed.data))) return { message: GONE };
  revalidatePath("/", "layout");
  redirect(viewUrl(from));
}

/** Moves a card of the board. Returns what went wrong, if anything did. */
export async function moveAction(id: string, stage: string, today: string): Promise<string | undefined> {
  const user = await requireUser();
  if (!isStage(stage) || !isCalendarDay(today)) return "That move is not possible.";
  const moved = isUuid(id) && (await moveApplication(user.id, id, stage, today));
  // Also when it is gone, so that the board stops showing it.
  revalidatePath("/", "layout");
  return moved ? undefined : GONE;
}

export async function deleteAction(id: string, from: string | undefined): Promise<void> {
  const user = await requireUser();
  // Already gone is as good as deleted.
  if (isUuid(id)) await deleteApplication(user.id, id);
  revalidatePath("/", "layout");
  redirect(viewUrl(from));
}

export async function linkContactAction(id: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const contact = data.get("contact");
  if (!contact) return { errors: { contact: "Choose a contact." } };
  const linked = isUuid(id) && isUuid(contact) && (await linkContact(user.id, id, contact));
  // Also when it is gone, so that the page stops offering it.
  revalidatePath("/", "layout");
  return linked ? {} : { message: "This contact or application no longer exists." };
}

export async function unlinkContactAction(id: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const contact = data.get("contact");
  if (isUuid(id) && isUuid(contact)) await unlinkContact(user.id, id, contact);
  revalidatePath("/", "layout");
  return {};
}
