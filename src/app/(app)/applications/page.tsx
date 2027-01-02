import type { Metadata } from "next";
import Link from "next/link";
import { PageLinks, pageOf } from "@/components/pages";
import { StageBadge, cardStyles } from "@/components/ui";
import { formatDay, formatSalary } from "@/lib/format";
import { STAGES, STAGE_LABELS, WORK_MODE_LABELS, isStage, type Stage } from "@/lib/stages";
import { PAGE_SIZE, countByStage, listApplications } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { ApplicationsHeader, NoApplications } from "./header";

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
  const { page, pages } = pageOf(params.page, total, PAGE_SIZE);
  const rows = await listApplications(user.id, { stage, page });

  const filters = [
    { label: "All", value: undefined, count: all },
    ...STAGES.map((s) => ({ label: STAGE_LABELS[s], value: s, count: counts[s] })),
  ];

  return (
    <>
      <ApplicationsHeader view="list" />

      {all === 0 ? (
        <NoApplications />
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

          <PageLinks page={page} pages={pages} url={(n) => listUrl(stage, n)} />
        </>
      )}
    </>
  );
}
