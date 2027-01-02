import type { Metadata } from "next";
import { getApplication } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { companyNames, getCompany } from "@/server/companies";
import { createContactAction } from "../actions";
import { backUrl, originOf } from "../back";
import { ContactForm } from "../contact-form";

export const metadata: Metadata = { title: "Add contact" };

export default async function NewContactPage({ searchParams }: PageProps<"/contacts/new">) {
  const user = await requireUser();
  const origin = originOf(await searchParams);
  const application = origin.application ? await getApplication(user.id, origin.application) : null;
  const company = origin.company ? await getCompany(user.id, origin.company) : null;
  // A record that is gone, or never was this account's, is no place to return to.
  const from = application || company ? origin : {};
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">Add contact</h1>
      {application && (
        <p className="text-muted wrap-anywhere">
          For your application as {application.role} at {application.company}
        </p>
      )}
      <div className="mt-4">
        <ContactForm
          action={createContactAction.bind(null, from)}
          company={application?.company ?? company?.name}
          companies={await companyNames(user.id)}
          back={backUrl(from)}
        />
      </div>
    </div>
  );
}
