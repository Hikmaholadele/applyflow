import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/delete-button";
import { LocalTime } from "@/components/local-time";
import { StageBadge, cardStyles } from "@/components/ui";
import { STAGE_LABELS } from "@/lib/stages";
import { isUuid } from "@/lib/validation";
import { getApplication } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { companyNames } from "@/server/companies";
import { contactsOfApplication, linkableContacts } from "@/server/contacts";
import { deleteAction, linkContactAction, unlinkContactAction, updateAction } from "../actions";
import { ApplicationForm } from "../application-form";
import { viewUrl } from "../view-url";
import { ApplicationContacts } from "./contacts";

export const metadata: Metadata = { title: "Application" };

export default async function ApplicationPage({ params, searchParams }: PageProps<"/applications/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const back = viewUrl((await searchParams).from);
  const from = back === "/applications/board" ? "board" : undefined;
  const application = isUuid(id) ? await getApplication(user.id, id) : null;
  if (!application) notFound();
  const { history } = application;
  const [companies, contacts, linkable] = await Promise.all([
    companyNames(user.id),
    contactsOfApplication(user.id, id),
    linkableContacts(user.id, application),
  ]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere">{application.role}</h1>
          <p className="text-muted wrap-anywhere">
            <Link href={`/companies/${application.companyId}`} className="text-accent underline">
              {application.company}
            </Link>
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
          companies={companies}
          back={back}
        />
        <div className="min-w-0 space-y-6">
          <ApplicationContacts
            applicationId={id}
            company={application.company}
            contacts={contacts}
            linkable={linkable}
            link={linkContactAction.bind(null, id)}
            unlink={unlinkContactAction.bind(null, id)}
          />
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
          <DeleteButton
            noun="application"
            warning="Its notes and stage history are deleted too."
            action={deleteAction.bind(null, id, from)}
          />
        </div>
      </div>
    </>
  );
}
