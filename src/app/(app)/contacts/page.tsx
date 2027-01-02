import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/contact-details";
import { PageLinks, pageOf } from "@/components/pages";
import { buttonStyles, cardStyles } from "@/components/ui";
import { requireUser } from "@/server/auth";
import { CONTACTS_PAGE_SIZE, countContacts, listContacts } from "@/server/contacts";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({ searchParams }: PageProps<"/contacts">) {
  const user = await requireUser();
  const { page, pages } = pageOf((await searchParams).page, await countContacts(user.id), CONTACTS_PAGE_SIZE);
  const rows = await listContacts(user.id, page);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Contacts</h1>
        <Link href="/contacts/new" className={buttonStyles.primary}>
          Add contact
        </Link>
      </div>
      {rows.length === 0 ? (
        <div className={`${cardStyles} px-6 py-12 text-center`}>
          <h2 className="text-lg font-semibold">No contacts yet</h2>
          <p className="mt-2 text-muted">Keep the recruiters and hiring managers you talk to here.</p>
        </div>
      ) : (
        <ul aria-label="Contacts" className={`${cardStyles} divide-y divide-border`}>
          {rows.map((row) => (
            <li key={row.id} className="p-4">
              <Link href={`/contacts/${row.id}`} className="font-medium wrap-anywhere underline">
                {row.name}
              </Link>
              <ContactDetails contact={row} />
            </li>
          ))}
        </ul>
      )}
      <PageLinks page={page} pages={pages} url={(n) => `/contacts?page=${n}`} />
    </>
  );
}
