import type { Metadata } from "next";
import { requireUser } from "@/server/auth";
import { createCompanyAction } from "../actions";
import { CompanyForm } from "../company-form";

export const metadata: Metadata = { title: "Add company" };

export default async function NewCompanyPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-semibold">Add company</h1>
      <CompanyForm action={createCompanyAction} />
    </div>
  );
}
