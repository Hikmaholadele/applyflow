import "server-only";
import { and, asc, count, desc, eq, notExists, sql } from "drizzle-orm";
import type { ContactInput } from "@/lib/validation";
import { companyIdFor } from "./companies";
import { getDb } from "./db/client";
import { applicationContacts, applications, companies, contacts } from "./db/schema";

/** Contacts and their links to applications. Every function only sees the records of the account it is given. */

export const CONTACTS_PAGE_SIZE = 50;

const owned = (userId: string, id: string) => and(eq(contacts.userId, userId), eq(contacts.id, id));
const byName = [asc(sql`lower(${contacts.name})`), asc(contacts.id)];

const summary = {
  id: contacts.id,
  name: contacts.name,
  role: contacts.role,
  email: contacts.email,
  phone: contacts.phone,
  company: companies.name,
};

/** Adds a contact, and links it to an application unless that is gone by now. */
export async function createContact(userId: string, input: ContactInput, applicationId?: string): Promise<string> {
  const { company, ...fields } = input;
  const db = await getDb();
  return db.transaction(async (tx) => {
    // The application before the company, in the same order as when an application is saved.
    const [application] = applicationId
      ? await tx
          .select({ id: applications.id })
          .from(applications)
          .where(and(eq(applications.userId, userId), eq(applications.id, applicationId)))
          .for("key share")
      : [];
    const companyId = await companyIdFor(tx, userId, company);
    const [{ id }] = await tx
      .insert(contacts)
      .values({ ...fields, userId, companyId })
      .returning({ id: contacts.id });
    if (application) {
      await tx.insert(applicationContacts).values({ userId, applicationId: application.id, contactId: id });
    }
    return id;
  });
}

export async function updateContact(userId: string, id: string, input: ContactInput): Promise<boolean> {
  const { company, ...fields } = input;
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [before] = await tx.select({ id: contacts.id }).from(contacts).where(owned(userId, id)).for("update");
    if (!before) return false;
    const companyId = await companyIdFor(tx, userId, company);
    await tx
      .update(contacts)
      .set({ ...fields, companyId, updatedAt: sql`now()` })
      .where(owned(userId, id));
    return true;
  });
}

export async function deleteContact(userId: string, id: string): Promise<boolean> {
  const db = await getDb();
  const deleted = await db.delete(contacts).where(owned(userId, id)).returning({ id: contacts.id });
  return deleted.length > 0;
}

export async function getContact(userId: string, id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ contact: contacts, company: companies.name })
    .from(contacts)
    .innerJoin(companies, eq(companies.id, contacts.companyId))
    .where(owned(userId, id));
  if (!row) return null;
  const linked = await db
    .select({ id: applications.id, role: applications.role, company: companies.name, stage: applications.stage })
    .from(applicationContacts)
    .innerJoin(applications, eq(applications.id, applicationContacts.applicationId))
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .where(and(eq(applicationContacts.userId, userId), eq(applicationContacts.contactId, id)))
    .orderBy(desc(applications.updatedAt), desc(applications.id));
  return { ...row.contact, company: row.company, applications: linked };
}

export async function countContacts(userId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db.select({ count: count() }).from(contacts).where(eq(contacts.userId, userId));
  return row.count;
}

/** One page of contacts by name. */
export async function listContacts(userId: string, page = 1) {
  const db = await getDb();
  return db
    .select(summary)
    .from(contacts)
    .innerJoin(companies, eq(companies.id, contacts.companyId))
    .where(eq(contacts.userId, userId))
    .orderBy(...byName)
    .limit(CONTACTS_PAGE_SIZE)
    .offset((page - 1) * CONTACTS_PAGE_SIZE);
}

export async function contactsOfCompany(userId: string, companyId: string) {
  const db = await getDb();
  return db
    .select(summary)
    .from(contacts)
    .innerJoin(companies, eq(companies.id, contacts.companyId))
    .where(and(eq(contacts.userId, userId), eq(contacts.companyId, companyId)))
    .orderBy(...byName);
}

export async function contactsOfApplication(userId: string, applicationId: string) {
  const db = await getDb();
  return db
    .select(summary)
    .from(applicationContacts)
    .innerJoin(contacts, eq(contacts.id, applicationContacts.contactId))
    .innerJoin(companies, eq(companies.id, contacts.companyId))
    .where(and(eq(applicationContacts.userId, userId), eq(applicationContacts.applicationId, applicationId)))
    .orderBy(...byName);
}

/** The contacts that can still be linked to an application, those at its own company first. */
export async function linkableContacts(userId: string, application: { id: string; companyId: string }) {
  const db = await getDb();
  const sameCompany = sql<boolean>`${contacts.companyId} = ${application.companyId}`;
  const links = db
    .select({ one: sql`1` })
    .from(applicationContacts)
    .where(
      and(
        eq(applicationContacts.userId, userId),
        eq(applicationContacts.applicationId, application.id),
        eq(applicationContacts.contactId, contacts.id),
      ),
    );
  return db
    .select({ id: contacts.id, name: contacts.name, company: companies.name, sameCompany })
    .from(contacts)
    .innerJoin(companies, eq(companies.id, contacts.companyId))
    .where(and(eq(contacts.userId, userId), notExists(links)))
    .orderBy(desc(sameCompany), ...byName)
    .limit(500);
}

/** Links a contact to an application. Linking twice is fine. False when either does not exist. */
export async function linkContact(userId: string, applicationId: string, contactId: string): Promise<boolean> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const both = await tx
      .select({ id: contacts.id })
      .from(contacts)
      .innerJoin(applications, and(eq(applications.userId, userId), eq(applications.id, applicationId)))
      .where(owned(userId, contactId))
      .for("key share");
    if (both.length === 0) return false;
    await tx.insert(applicationContacts).values({ userId, applicationId, contactId }).onConflictDoNothing();
    return true;
  });
}

export async function unlinkContact(userId: string, applicationId: string, contactId: string): Promise<void> {
  const db = await getDb();
  await db
    .delete(applicationContacts)
    .where(
      and(
        eq(applicationContacts.userId, userId),
        eq(applicationContacts.applicationId, applicationId),
        eq(applicationContacts.contactId, contactId),
      ),
    );
}
