import type { Metadata } from "next";
import Link from "next/link";
import { PageLinks, pageOf } from "@/components/pages";
import { buttonStyles, cardStyles } from "@/components/ui";
import { plural } from "@/lib/format";
import { requireUser } from "@/server/auth";
import { COMPANIES_PAGE_SIZE, countCompanies, listCompanies } from "@/server/companies";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: PageProps<"/companies">) {
  const user = await requireUser();
  const { page, pages } = pageOf((await searchParams).page, await countCompanies(user.id), COMPANIES_PAGE_SIZE);
  const rows = await listCompanies(user.id, page);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Companies</h1>
        <Link href="/companies/new" className={buttonStyles.primary}>
          Add company
        </Link>
      </div>
      {rows.length === 0 ? (
        <div className={`${cardStyles} px-6 py-12 text-center`}>
          <h2 className="text-lg font-semibold">No companies yet</h2>
          <p className="mt-2 text-muted">The company of every application you add appears here.</p>
        </div>
      ) : (
        <ul aria-label="Companies" className={`${cardStyles} divide-y divide-border`}>
          {rows.map((row) => (
            <li key={row.id} className="relative p-4 hover:bg-surface-2/50">
              {/* The link covers the whole row. */}
              <Link href={`/companies/${row.id}`} className="font-medium wrap-anywhere after:absolute after:inset-0">
                {row.name}
              </Link>
              <p className="mt-1 text-sm text-muted wrap-anywhere">
                {[row.location, plural(row.applications, "application"), plural(row.contacts, "contact")]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}
      <PageLinks page={page} pages={pages} url={(n) => `/companies?page=${n}`} />
    </>
  );
}
