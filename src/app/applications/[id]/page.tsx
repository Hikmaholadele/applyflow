import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { StageBadge, cardStyles } from "@/components/ui";
import { STAGE_LABELS } from "@/lib/stages";
import { isUuid } from "@/lib/validation";
import { companyNames, getApplication } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { deleteAction, updateAction } from "../actions";
import { ApplicationForm } from "../application-form";
import { viewUrl } from "../view-url";
import { DeleteButton } from "./delete-button";

export const metadata: Metadata = { title: "Application" };

export default async function ApplicationPage({ params, searchParams }: PageProps<"/applications/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const back = viewUrl((await searchParams).from);
  const from = back === "/applications/board" ? "board" : undefined;
  const application = isUuid(id) ? await getApplication(user.id, id) : null;
  if (!application) notFound();
  const { history } = application;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere">{application.role}</h1>
          <p className="text-muted wrap-anywhere">
            {application.company}
            {application.url && (
              <>
                {" · "}
                <a href={application.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">
                  Open listing
                </a>
              </>
            )}
          </p>
        </div>
        <StageBadge stage={application.stage} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_16rem]">
        <ApplicationForm
          action={updateAction.bind(null, id, from)}
          application={application}
          companies={await companyNames(user.id)}
          back={back}
        />
        <div className="space-y-6">
          <section aria-labelledby="history" className={`${cardStyles} p-4`}>
            <h2 id="history" className="mb-3 font-semibold">
              Stage history
            </h2>
            <ol className="space-y-3 text-sm">
              {history.map((event) => (
                <li key={event.id}>
                  {event.from
                    ? `${STAGE_LABELS[event.from]} to ${STAGE_LABELS[event.to]}`
                    : `Added as ${STAGE_LABELS[event.to]}`}
                  <LocalTime iso={event.at.toISOString()} className="block text-muted" />
                </li>
              ))}
            </ol>
          </section>
          <DeleteButton action={deleteAction.bind(null, id, from)} />
        </div>
      </div>
    </>
  );
}
