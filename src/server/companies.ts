import "server-only";
import { and, asc, count, eq, sql } from "drizzle-orm";
import type { CompanyInput } from "@/lib/validation";
import { getDb, type Transaction } from "./db/client";
import { FOREIGN_KEY_VIOLATION, UNIQUE_VIOLATION, sqlState } from "./db/errors";
import { applications, companies, contacts } from "./db/schema";

/** Companies. Like all data access, every function takes the owner's id and only sees that account's records. */

export const COMPANIES_PAGE_SIZE = 50;

const owned = (userId: string, id: string) => and(eq(companies.userId, userId), eq(companies.id, id));

/** Finds the company by name, ignoring case, or adds it. It cannot be deleted before the transaction ends. */
export async function companyIdFor(tx: Transaction, userId: string, name: string): Promise<string> {
  for (;;) {
    // Insert first: two requests for the same new company then end up with one row.
    const [added] = await tx
      .insert(companies)
      .values({ userId, name })
      .onConflictDoNothing()
      .returning({ id: companies.id });
    if (added) return added.id;
    const [existing] = await tx
      .select({ id: companies.id })
      .from(companies)
      .where(and(eq(companies.userId, userId), eq(sql`lower(${companies.name})`, sql`lower(${name})`)))
      .for("key share");
    if (existing) return existing.id;
    // Deleted or renamed between the two queries, so the name is free now.
  }
}

/** The new company's id, or null when the name is taken. */
export async function createCompany(userId: string, input: CompanyInput): Promise<string | null> {
  const db = await getDb();
  const [added] = await db
    .insert(companies)
    .values({ ...input, userId })
    .onConflictDoNothing()
    .returning({ id: companies.id });
  return added?.id ?? null;
}

export async function updateCompany(
  userId: string,
  id: string,
  input: CompanyInput,
): Promise<"saved" | "name taken" | "gone"> {
  const db = await getDb();
  try {
    const saved = await db
      .update(companies)
      .set({ ...input, updatedAt: sql`now()` })
      .where(owned(userId, id))
      .returning({ id: companies.id });
    return saved.length > 0 ? "saved" : "gone";
  } catch (error) {
    if (sqlState(error) === UNIQUE_VIOLATION) return "name taken";
    throw error;
  }
}

/** Deletes the company and its contacts. False, and nothing is deleted, while it has applications. */
export async function deleteCompany(userId: string, id: string): Promise<boolean> {
  const db = await getDb();
  try {
    await db.delete(companies).where(owned(userId, id));
    return true;
  } catch (error) {
    // The database refuses this itself, which also covers an application that is being added right now.
    if (sqlState(error) === FOREIGN_KEY_VIOLATION) return false;
    throw error;
  }
}

export async function getCompany(userId: string, id: string) {
  const db = await getDb();
  const [company] = await db.select().from(companies).where(owned(userId, id));
  return company ?? null;
}

export async function countCompanies(userId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db.select({ count: count() }).from(companies).where(eq(companies.userId, userId));
  return row.count;
}

/** One page of companies by name, with the number of applications and contacts of each. */
export async function listCompanies(userId: string, page = 1) {
  const db = await getDb();
  const applicationCounts = db
    .select({ companyId: applications.companyId, count: count().as("application_count") })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.companyId)
    .as("application_counts");
  const contactCounts = db
    .select({ companyId: contacts.companyId, count: count().as("contact_count") })
    .from(contacts)
    .where(eq(contacts.userId, userId))
    .groupBy(contacts.companyId)
    .as("contact_counts");
  return db
    .select({
      id: companies.id,
      name: companies.name,
      location: companies.location,
      applications: sql<number>`coalesce(${applicationCounts.count}, 0)`.mapWith(Number),
      contacts: sql<number>`coalesce(${contactCounts.count}, 0)`.mapWith(Number),
    })
    .from(companies)
    .leftJoin(applicationCounts, eq(applicationCounts.companyId, companies.id))
    .leftJoin(contactCounts, eq(contactCounts.companyId, companies.id))
    .where(eq(companies.userId, userId))
    .orderBy(asc(sql`lower(${companies.name})`))
    .limit(COMPANIES_PAGE_SIZE)
    .offset((page - 1) * COMPANIES_PAGE_SIZE);
}

/** Names to suggest while typing a company. */
export async function companyNames(userId: string): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .select({ name: companies.name })
    .from(companies)
    .where(eq(companies.userId, userId))
    .orderBy(asc(sql`lower(${companies.name})`))
    .limit(500);
  return rows.map((r) => r.name);
}
