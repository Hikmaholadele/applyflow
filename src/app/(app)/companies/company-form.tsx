"use client";

import Link from "next/link";
import { FormMessage, TextAreaField, TextField, buttonStyles, cardStyles } from "@/components/ui";
import { useFormAction, type FormState } from "@/components/use-form-action";
import type { CompanyInput } from "@/lib/validation";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  company?: CompanyInput;
}

export function CompanyForm({ action, company }: Props) {
  const { state, pending, form } = useFormAction(action);
  const errors = state.errors ?? {};
  return (
    <form {...form} className={`${cardStyles} space-y-5 p-4 sm:p-6`}>
      <FormMessage>{state.message}</FormMessage>
      <TextField label="Name" name="name" required autoComplete="off" defaultValue={company?.name} error={errors.name} />
      <TextField
        label="Website"
        name="website"
        type="url"
        placeholder="https://"
        autoComplete="off"
        defaultValue={company?.website ?? ""}
        error={errors.website}
      />
      <TextField label="Location" name="location" defaultValue={company?.location ?? ""} error={errors.location} />
      <TextAreaField label="Notes" name="notes" rows={5} defaultValue={company?.notes} error={errors.notes} />
      <div className="flex flex-wrap gap-3">
        <button className={buttonStyles.primary} aria-disabled={pending}>
          {pending ? "Saving…" : company ? "Save changes" : "Add company"}
        </button>
        <Link href="/companies" className={buttonStyles.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
