import type { Metadata } from "next";
import { isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { companyNames, getCompany } from "@/server/companies";
import { createAction } from "../actions";
import { ApplicationForm } from "../application-form";

export const metadata: Metadata = { title: "Add application" };

export default async function NewApplicationPage({ searchParams }: PageProps<"/applications/new">) {
  const user = await requireUser();
  const { company: id } = await searchParams;
  const company = isUuid(id) ? await getCompany(user.id, id) : null;
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Add application</h1>
      <ApplicationForm
        action={createAction}
        company={company?.name}
        companies={await companyNames(user.id)}
        back={company ? `/companies/${company.id}` : undefined}
      />
    </>
  );
}
