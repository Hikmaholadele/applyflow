import type { ApplicationInput, CompanyInput, ContactInput } from "@/lib/validation";
import { getDb } from "./db/client";
import { users } from "./db/schema";

/** Test helpers: valid input with only the required fields, and accounts to own it. */

export const applicationInput = (changes: Partial<ApplicationInput> = {}): ApplicationInput => ({
  role: "Engineer",
  company: "Acme",
  stage: "preparing",
  source: null,
  url: null,
  location: null,
  workMode: null,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  appliedOn: null,
  notes: "",
  ...changes,
});

/** The id of a new, empty account. */
export async function newUser(): Promise<string> {
  const db = await getDb();
  const [user] = await db
    .insert(users)
    .values({ email: `${crypto.randomUUID()}@example.com`, name: "Ada", passwordHash: "-" })
    .returning();
  return user.id;
}

export const companyInput = (changes: Partial<CompanyInput> = {}): CompanyInput => ({
  name: "Acme",
  website: null,
  location: null,
  notes: "",
  ...changes,
});

export const contactInput = (changes: Partial<ContactInput> = {}): ContactInput => ({
  name: "Rita",
  company: "Acme",
  role: null,
  email: null,
  phone: null,
  url: null,
  notes: "",
  ...changes,
});
