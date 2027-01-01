"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/use-form-action";
import { applicationSchema, fieldErrors, isUuid } from "@/lib/validation";
import { createApplication, deleteApplication, updateApplication } from "@/server/applications";
import { requireUser } from "@/server/auth";

const CHECK_FIELDS = "Some fields need a correction.";
const GONE = "This application no longer exists. It may have been deleted in another tab.";

export async function createAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  const id = await createApplication(user.id, parsed.data);
  revalidatePath("/applications", "layout");
  redirect(`/applications/${id}`);
}

export async function updateAction(id: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = applicationSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  if (!isUuid(id) || !(await updateApplication(user.id, id, parsed.data))) return { message: GONE };
  revalidatePath("/applications", "layout");
  redirect("/applications");
}

export async function deleteAction(id: string): Promise<void> {
  const user = await requireUser();
  // Already gone is as good as deleted.
  if (isUuid(id)) await deleteApplication(user.id, id);
  revalidatePath("/applications", "layout");
  redirect("/applications");
}
