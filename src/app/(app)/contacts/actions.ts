"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/use-form-action";
import { CHECK_FIELDS, contactSchema, fieldErrors, isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { createContact, deleteContact, updateContact } from "@/server/contacts";
import { backUrl, type Origin } from "./back";

/** Adds a contact. One that was started from an application is linked to it. */
export async function createContactAction(origin: Origin, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  await createContact(user.id, parsed.data, isUuid(origin.application) ? origin.application : undefined);
  revalidatePath("/", "layout");
  redirect(backUrl(origin));
}

export async function updateContactAction(
  id: string,
  origin: Origin,
  _: FormState,
  data: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  if (!isUuid(id) || !(await updateContact(user.id, id, parsed.data))) {
    return { message: "This contact no longer exists. It may have been deleted in another tab." };
  }
  revalidatePath("/", "layout");
  redirect(backUrl(origin));
}

export async function deleteContactAction(id: string, origin: Origin): Promise<void> {
  const user = await requireUser();
  // Already gone is as good as deleted.
  if (isUuid(id)) await deleteContact(user.id, id);
  revalidatePath("/", "layout");
  redirect(backUrl(origin));
}
