"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/use-form-action";
import { CHECK_FIELDS, companySchema, fieldErrors, isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { createCompany, deleteCompany, updateCompany } from "@/server/companies";

const NAME_TAKEN: FormState = { errors: { name: "You already have a company with this name." }, message: CHECK_FIELDS };

export async function createCompanyAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = companySchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  const id = await createCompany(user.id, parsed.data);
  if (!id) return NAME_TAKEN;
  revalidatePath("/", "layout");
  redirect(`/companies/${id}`);
}

export async function updateCompanyAction(id: string, _: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = companySchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: CHECK_FIELDS };
  const result = isUuid(id) ? await updateCompany(user.id, id, parsed.data) : "gone";
  if (result === "name taken") return NAME_TAKEN;
  if (result === "gone") {
    return { message: "This company no longer exists. It may have been deleted in another tab." };
  }
  revalidatePath("/", "layout");
  redirect("/companies");
}

export async function deleteCompanyAction(id: string): Promise<FormState> {
  const user = await requireUser();
  // Already gone is as good as deleted.
  if (isUuid(id) && !(await deleteCompany(user.id, id))) {
    return { message: "This company has applications. Delete them or change their company first." };
  }
  revalidatePath("/", "layout");
  redirect("/companies");
}
