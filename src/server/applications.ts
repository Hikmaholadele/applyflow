import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { STAGES, type Stage } from "@/lib/stages";
import type { ApplicationInput } from "@/lib/validation";
import { getDb, type Database } from "./db/client";
import { applications, companies, stageEvents } from "./db/schema";

/**
 * Applications and their stage history. Every function takes the owner's id
 * and never touches another account's records: someone else's id behaves like
 * one that does not exist.
 */

export const PAGE_SIZE = 50;

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const owned = (userId: string, id: string) => and(eq(applications.userId, userId), eq(applications.id, id));

/** Finds the company by name, ignoring case, or adds it. */
async function companyIdFor(tx: Transaction, userId: string, name: string): Promise<string> {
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
    .where(and(eq(companies.userId, userId), eq(sql`lower(${companies.name})`, sql`lower(${name})`)));
  return existing.id;
}

export async function createApplication(userId: string, input: ApplicationInput): Promise<string> {
  const { company, ...fields } = input;
  const db = await getDb();
  return db.transaction(async (tx) => {
    const companyId = await companyIdFor(tx, userId, company);
    const [{ id }] = await tx
      .insert(applications)
      .values({ ...fields, userId, companyId })
      .returning({ id: applications.id });
    await tx.insert(stageEvents).values({ userId, applicationId: id, toStage: fields.stage });
    return id;
  });
}

/** Saves the application and records a stage change, if there is one. False when it does not exist. */
export async function updateApplication(userId: string, id: string, input: ApplicationInput): Promise<boolean> {
  const { company, ...fields } = input;
  const db = await getDb();
  return db.transaction(async (tx) => {
    // Locked, so that two moves at once leave a history without gaps.
    const [before] = await tx.select({ stage: applications.stage }).from(applications).where(owned(userId, id)).for("update");
    if (!before) return false;
    const companyId = await companyIdFor(tx, userId, company);
    await tx
      .update(applications)
      .set({ ...fields, companyId, updatedAt: sql`now()` })
      .where(owned(userId, id));
    if (before.stage !== fields.stage) {
      await tx
        .insert(stageEvents)
        // clock_timestamp: now() is when the transaction began, which can be before a move it waited for.
        .values({ userId, applicationId: id, fromStage: before.stage, toStage: fields.stage, at: sql`clock_timestamp()` });
    }
    return true;
  });
}

export async function deleteApplication(userId: string, id: string): Promise<boolean> {
  const db = await getDb();
  const deleted = await db.delete(applications).where(owned(userId, id)).returning({ id: applications.id });
  return deleted.length > 0;
}

export async function getApplication(userId: string, id: string) {
  const db = await getDb();
  const [row] = await db
    .select({ application: applications, company: companies.name })
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .where(owned(userId, id));
  if (!row) return null;
  const history = await db
    .select({ id: stageEvents.id, from: stageEvents.fromStage, to: stageEvents.toStage, at: stageEvents.at })
    .from(stageEvents)
    .where(and(eq(stageEvents.userId, userId), eq(stageEvents.applicationId, id)))
    .orderBy(desc(stageEvents.at));
  return { ...row.application, company: row.company, history };
}

/** One page of applications, the most recently changed first. */
export async function listApplications(userId: string, options: { stage?: Stage; page?: number } = {}) {
  const { stage, page = 1 } = options;
  const db = await getDb();
  return db
    .select({
      id: applications.id,
      role: applications.role,
      company: companies.name,
      stage: applications.stage,
      location: applications.location,
      workMode: applications.workMode,
      salaryMin: applications.salaryMin,
      salaryMax: applications.salaryMax,
      salaryCurrency: applications.salaryCurrency,
      appliedOn: applications.appliedOn,
    })
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .where(and(eq(applications.userId, userId), stage && eq(applications.stage, stage)))
    .orderBy(desc(applications.updatedAt), desc(applications.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
}

export async function countByStage(userId: string): Promise<Record<Stage, number>> {
  const db = await getDb();
  const rows = await db
    .select({ stage: applications.stage, count: count() })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.stage);
  const counts = Object.fromEntries(STAGES.map((s) => [s, 0])) as Record<Stage, number>;
  for (const row of rows) counts[row.stage] = row.count;
  return counts;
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
