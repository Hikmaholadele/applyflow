import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/delete-button";
import { StageBadge, cardStyles } from "@/components/ui";
import { isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { companyNames } from "@/server/companies";
import { getContact } from "@/server/contacts";
import { deleteContactAction, updateContactAction } from "../actions";
import { backUrl, originOf } from "../back";
import { ContactForm } from "../contact-form";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const origin = originOf(await searchParams);
  const contact = isUuid(id) ? await getContact(user.id, id) : null;
  if (!contact) notFound();

  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold wrap-anywhere">{contact.name}</h1>
        <p className="text-muted wrap-anywhere">
          {contact.role && `${contact.role}, `}
          <Link href={`/companies/${contact.companyId}`} className="text-accent underline">
            {contact.company}
          </Link>
          {contact.url && (
            <>
              {" · "}
              <a href={contact.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                Open profile
              </a>
            </>
          )}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <ContactForm
          action={updateContactAction.bind(null, id, origin)}
          contact={contact}
          companies={await companyNames(user.id)}
          back={backUrl(origin)}
        />
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="applications" className={`${cardStyles} p-4`}>
            <h2 id="applications" className="mb-2 font-semibold">
              Applications
            </h2>
            {contact.applications.length === 0 ? (
              <p className="text-sm text-muted">None yet. Open an application to link this contact to it.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {contact.applications.map((application) => (
                  <li key={application.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0 wrap-anywhere">
                      <Link href={`/applications/${application.id}`} className="underline">
                        {application.role}
                      </Link>
                      <p className="text-muted">{application.company}</p>
                    </div>
                    <StageBadge stage={application.stage} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <DeleteButton
            noun="contact"
            warning="The applications stay, without this contact."
            action={deleteContactAction.bind(null, id, origin)}
          />
        </div>
      </div>
    </>
  );
}
