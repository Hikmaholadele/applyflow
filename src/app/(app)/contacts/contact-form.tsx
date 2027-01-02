"use client";

import Link from "next/link";
import { FormMessage, TextAreaField, TextField, buttonStyles, cardStyles } from "@/components/ui";
import { useFormAction, type FormState } from "@/components/use-form-action";
import type { ContactInput } from "@/lib/validation";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  contact?: ContactInput;
  /** Filled in for a new contact. */
  company?: string;
  companies: string[];
  /** Where "Cancel" leads. */
  back: string;
}

export function ContactForm({ action, contact, company, companies, back }: Props) {
  const { state, pending, form } = useFormAction(action);
  const errors = state.errors ?? {};
  // These are someone else's details, so the browser should not offer the reader's own.
  const other = { autoComplete: "off" };
  return (
    <form {...form} className={`${cardStyles} space-y-5 p-4 sm:p-6`}>
      <FormMessage>{state.message}</FormMessage>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" name="name" required {...other} defaultValue={contact?.name} error={errors.name} />
        <TextField
          label="Company"
          name="company"
          required
          list="companies"
          {...other}
          defaultValue={contact?.company ?? company}
          error={errors.company}
        />
        <datalist id="companies">
          {companies.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <TextField
          label="Role"
          name="role"
          hint="Such as recruiter or hiring manager."
          {...other}
          defaultValue={contact?.role ?? ""}
          error={errors.role}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          {...other}
          defaultValue={contact?.email ?? ""}
          error={errors.email}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          {...other}
          defaultValue={contact?.phone ?? ""}
          error={errors.phone}
        />
        <TextField
          label="Link to a profile"
          name="url"
          type="url"
          placeholder="https://"
          {...other}
          defaultValue={contact?.url ?? ""}
          error={errors.url}
        />
      </div>
      <TextAreaField label="Notes" name="notes" rows={5} defaultValue={contact?.notes} error={errors.notes} />
      <div className="flex flex-wrap gap-3">
        <button className={buttonStyles.primary} aria-disabled={pending}>
          {pending ? "Saving…" : contact ? "Save changes" : "Add contact"}
        </button>
        <Link href={back} className={buttonStyles.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
