import type { Metadata } from "next";
import Link from "next/link";
import { StageBadge, buttonStyles, cardStyles } from "@/components/ui";
import { formatDay, formatSalary } from "@/lib/format";
import { STAGES, STAGE_LABELS, WORK_MODE_LABELS, isStage, type Stage } from "@/lib/stages";
import { PAGE_SIZE, countByStage, listApplications } from "@/server/applications";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Applications" };

function listUrl(stage: Stage | undefined, page = 1): string {
  const query = new URLSearchParams();
  if (stage) query.set("stage", stage);
  if (page > 1) query.set("page", String(page));
  return query.size ? `/applications?${query}` : "/applications";
}

export default async function ApplicationsPage({ searchParams }: PageProps<"/applications">) {
  const user = await requireUser();
  const params = await searchParams;
  const stage = isStage(params.stage) ? params.stage : undefined;

  const counts = await countByStage(user.id);
  const all = STAGES.reduce((sum, s) => sum + counts[s], 0);
  const total = stage ? counts[stage] : all;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Anything that is not a page of this list shows the nearest one that is.
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(params.page)) || 1));
  const rows = await listApplications(user.id, { stage, page });

  const filters = [
    { label: "All", value: undefined, count: all },
    ...STAGES.map((s) => ({ label: STAGE_LABELS[s], value: s, count: counts[s] })),
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Applications</h1>
        <Link href="/applications/new" className={buttonStyles.primary}>
          Add application
        </Link>
      </div>

      {all === 0 ? (
        <div className={`${cardStyles} px-6 py-12 text-center`}>
          <h2 className="text-lg font-semibold">No applications yet</h2>
          <p className="mt-2 text-muted">Add the first one, even if you are still preparing it.</p>
        </div>
      ) : (
        <>
          <nav aria-label="Filter by stage" className="mb-4">
            <ul className="flex flex-wrap gap-2 text-sm">
              {filters.map(({ label, value, count }) => (
                <li key={label}>
                  <Link
                    href={listUrl(value)}
                    aria-current={value === stage ? "page" : undefined}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 hover:bg-surface-2 aria-[current=page]:border-accent aria-[current=page]:bg-accent aria-[current=page]:text-accent-fg"
                  >
                    {label} <span>{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {rows.length === 0 ? (
            <p className={`${cardStyles} px-6 py-10 text-center text-muted`}>No applications in this stage.</p>
          ) : (
            <ul aria-label="Applications" className={`${cardStyles} divide-y divide-border`}>
              {rows.map((row) => {
                const details = [
                  row.location,
                  row.workMode && WORK_MODE_LABELS[row.workMode],
                  formatSalary(row),
                  row.appliedOn && `Applied ${formatDay(row.appliedOn)}`,
                ].filter(Boolean);
                return (
                  <li key={row.id} className="relative flex items-start justify-between gap-4 p-4 hover:bg-surface-2/50">
                    <div className="min-w-0">
                      {/* The link covers the whole row. */}
                      <Link href={`/applications/${row.id}`} className="font-medium wrap-anywhere after:absolute after:inset-0">
                        {row.role}
                      </Link>
                      <p className="wrap-anywhere">{row.company}</p>
                      {details.length > 0 && (
                        <p className="mt-1 text-sm text-muted wrap-anywhere">{details.join(" · ")}</p>
                      )}
                    </div>
                    <StageBadge stage={row.stage} />
                  </li>
                );
              })}
            </ul>
          )}

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-center gap-4 text-sm">
              {page > 1 && (
                <Link href={listUrl(stage, page - 1)} className={buttonStyles.secondary}>
                  Previous
                </Link>
              )}
              <span>
                Page {page} of {pages}
              </span>
              {page < pages && (
                <Link href={listUrl(stage, page + 1)} className={buttonStyles.secondary}>
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
