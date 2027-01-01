import type { Metadata } from "next";
import { companyNames } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { createAction } from "../actions";
import { ApplicationForm } from "../application-form";

export const metadata: Metadata = { title: "Add application" };

export default async function NewApplicationPage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Add application</h1>
      <ApplicationForm action={createAction} companies={await companyNames(user.id)} />
    </>
  );
}
