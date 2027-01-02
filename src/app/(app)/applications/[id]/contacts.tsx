"use client";

import Link from "next/link";
import { useRef } from "react";
import { ContactDetails } from "@/components/contact-details";
import { FormMessage, SelectField, buttonStyles, cardStyles } from "@/components/ui";
import { useFormAction, type FormState } from "@/components/use-form-action";

interface Linked {
  id: string;
  name: string;
  role: string | null;
  company: string;
  email: string | null;
  phone: string | null;
}

interface Linkable {
  id: string;
  name: string;
  company: string;
  sameCompany: boolean;
}

interface Props {
  applicationId: string;
  company: string;
  contacts: Linked[];
  linkable: Linkable[];
  link: (state: FormState, data: FormData) => Promise<FormState>;
  unlink: (state: FormState, data: FormData) => Promise<FormState>;
}

export function ApplicationContacts({ applicationId, company, contacts, linkable, link, unlink }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const linking = useFormAction(link);
  const unlinking = useFormAction(async (state, data) => {
    const next = await unlink(state, data);
    // The button that had the focus goes away with its contact.
    if (!next.message) heading.current?.focus();
    return next;
  });
  const colleagues = linkable.filter((c) => c.sameCompany);
  const others = linkable.filter((c) => !c.sameCompany);

  return (
    <section aria-labelledby="contacts" className={`${cardStyles} p-4`}>
      <h2 id="contacts" ref={heading} tabIndex={-1} className="mb-2 font-semibold">
        Contacts
      </h2>
      {contacts.length > 0 && (
        <form {...unlinking.form}>
          <FormMessage>{unlinking.state.message}</FormMessage>
          <ul className="mb-4 divide-y divide-border">
            {contacts.map((contact) => (
              <li key={contact.id} className="flex items-start justify-between gap-2 py-2">
                <div className="min-w-0">
                  <Link href={`/contacts/${contact.id}?application=${applicationId}`} className="wrap-anywhere underline">
                    {contact.name}
                  </Link>
                  <ContactDetails contact={contact} />
                </div>
                <button
                  name="contact"
                  value={contact.id}
                  aria-label={`Unlink ${contact.name}`}
                  aria-disabled={unlinking.pending}
                  className="min-h-6 shrink-0 text-sm underline"
                >
                  Unlink
                </button>
              </li>
            ))}
          </ul>
        </form>
      )}
      {linkable.length > 0 && (
        <form {...linking.form} className="mb-4 space-y-3">
          <FormMessage>{linking.state.message}</FormMessage>
          <SelectField
            // Starts again at "Choose" after the contact has been linked.
            key={linkable.length}
            label="Link a contact"
            name="contact"
            defaultValue=""
            error={linking.state.errors?.contact}
          >
            <option value="">Choose…</option>
            {colleagues.length > 0 && (
              <optgroup label={company}>
                {colleagues.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
            {others.length > 0 && (
              <optgroup label="Other companies">
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.company}
                  </option>
                ))}
              </optgroup>
            )}
          </SelectField>
          <button className={`${buttonStyles.secondary} w-full`} aria-disabled={linking.pending}>
            Link
          </button>
        </form>
      )}
      <Link href={`/contacts/new?application=${applicationId}`} className={`${buttonStyles.secondary} w-full`}>
        Add contact
      </Link>
    </section>
  );
}
