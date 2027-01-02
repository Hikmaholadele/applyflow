import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactDetails } from "@/components/contact-details";
import { DeleteButton } from "@/components/delete-button";
import { StageBadge, buttonStyles, cardStyles } from "@/components/ui";
import { isUuid } from "@/lib/validation";
import { PAGE_SIZE, listApplications } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { getCompany } from "@/server/companies";
import { contactsOfCompany } from "@/server/contacts";
import { deleteCompanyAction, updateCompanyAction } from "../actions";
import { CompanyForm } from "../company-form";

export const metadata: Metadata = { title: "Company" };

export default async function CompanyPage({ params }: PageProps<"/companies/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const company = isUuid(id) ? await getCompany(user.id, id) : null;
  if (!company) notFound();
  const [applications, contacts] = await Promise.all([
    listApplications(user.id, { companyId: id }),
    contactsOfCompany(user.id, id),
  ]);

  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold wrap-anywhere">{company.name}</h1>
        {company.website && (
          <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            Open website
          </a>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="applications" className={`${cardStyles} p-4`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 id="applications" className="font-semibold">
                Applications
              </h2>
              <Link href={`/applications/new?company=${id}`} className={buttonStyles.secondary}>
                Add application
              </Link>
            </div>
            {applications.length === 0 ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {applications.map((application) => (
                  <li key={application.id} className="flex items-start justify-between gap-4 py-3">
                    <Link href={`/applications/${application.id}`} className="min-w-0 wrap-anywhere underline">
                      {application.role}
                    </Link>
                    <StageBadge stage={application.stage} />
                  </li>
                ))}
              </ul>
            )}
            {applications.length === PAGE_SIZE && (
              <p className="mt-2 text-sm text-muted">Only the {PAGE_SIZE} that changed last are shown.</p>
            )}
          </section>
          <section aria-labelledby="contacts" className={`${cardStyles} p-4`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 id="contacts" className="font-semibold">
                Contacts
              </h2>
              <Link href={`/contacts/new?company=${id}`} className={buttonStyles.secondary}>
                Add contact
              </Link>
            </div>
            {contacts.length === 0 ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {contacts.map((contact) => (
                  <li key={contact.id} className="py-3">
                    <Link href={`/contacts/${contact.id}?company=${id}`} className="wrap-anywhere underline">
                      {contact.name}
                    </Link>
                    <ContactDetails contact={{ ...contact, company: undefined }} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <CompanyForm action={updateCompanyAction.bind(null, id)} company={company} />
          {applications.length > 0 ? (
            <p className="text-sm text-muted">A company can be deleted once it has no applications.</p>
          ) : (
            <DeleteButton
              noun="company"
              warning="Its notes and contacts are deleted too."
              action={deleteCompanyAction.bind(null, id)}
            />
          )}
        </div>
      </div>
    </>
  );
}
