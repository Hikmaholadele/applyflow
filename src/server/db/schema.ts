import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { STAGES, WORK_MODES } from "../../lib/stages";

/**
 * Every record belongs to one account. Tables that point at each other do so
 * with (user_id, id), so the database itself refuses a link between the
 * records of two accounts.
 */

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

const oneOf = (values: readonly string[]) => sql.raw(values.map((v) => `'${v}'`).join(", "));

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Always trimmed and lower case. */
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/**
 * Fixed-window counters for authentication attempts (see
 * `src/server/auth/rate-limit.ts`). Kept in Postgres rather than memory so the
 * limit holds across serverless instances.
 */
export const authRateLimits = pgTable("auth_rate_limits", {
  key: text("key").primaryKey(),
  windowStart: bigint("window_start", { mode: "number" }).notNull(),
  count: integer("count").notNull(),
});

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    website: text("website"),
    location: text("location"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("companies_user_id_id_key").on(t.userId, t.id),
    uniqueIndex("companies_user_name_key").on(t.userId, sql`lower(${t.name})`),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    companyId: uuid("company_id").notNull(),
    role: text("role").notNull(),
    stage: text("stage", { enum: STAGES }).notNull(),
    /** Where the opening was found, such as a job board or a referral. */
    source: text("source"),
    url: text("url"),
    location: text("location"),
    workMode: text("work_mode", { enum: WORK_MODES }),
    /** Yearly, in whole units of `salaryCurrency`. */
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: text("salary_currency"),
    /** A calendar day as the person entered it, without a time zone. */
    appliedOn: date("applied_on", { mode: "string" }),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("applications_user_id_id_key").on(t.userId, t.id),
    foreignKey({
      name: "applications_company_fk",
      columns: [t.userId, t.companyId],
      foreignColumns: [companies.userId, companies.id],
    }),
    index("applications_user_stage_idx").on(t.userId, t.stage),
    index("applications_user_updated_idx").on(t.userId, t.updatedAt),
    index("applications_company_idx").on(t.userId, t.companyId),
    check("applications_stage_check", sql`${t.stage} in (${oneOf(STAGES)})`),
    check("applications_work_mode_check", sql`${t.workMode} in (${oneOf(WORK_MODES)})`),
    check("applications_salary_check", sql`${t.salaryMin} >= 0 and ${t.salaryMax} >= ${t.salaryMin}`),
  ],
);

/** One row for every time an application entered a stage. The first one has no `from`. */
export const stageEvents = pgTable(
  "stage_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    applicationId: uuid("application_id").notNull(),
    fromStage: text("from_stage", { enum: STAGES }),
    toStage: text("to_stage", { enum: STAGES }).notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: "stage_events_application_fk",
      columns: [t.userId, t.applicationId],
      foreignColumns: [applications.userId, applications.id],
    }).onDelete("cascade"),
    index("stage_events_application_idx").on(t.userId, t.applicationId, t.at),
  ],
);

/** People at a company: recruiters, hiring managers, referrals. An agency is a company too. */
export const contacts = pgTable(
  "contacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    companyId: uuid("company_id").notNull(),
    name: text("name").notNull(),
    /** What the person does there, such as "Recruiter". */
    role: text("role"),
    email: text("email"),
    phone: text("phone"),
    url: text("url"),
    notes: text("notes").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("contacts_user_id_id_key").on(t.userId, t.id),
    foreignKey({
      name: "contacts_company_fk",
      columns: [t.userId, t.companyId],
      foreignColumns: [companies.userId, companies.id],
    }).onDelete("cascade"),
    index("contacts_company_idx").on(t.userId, t.companyId),
  ],
);

/** The people involved in an application. They can be from another company, such as an agency. */
export const applicationContacts = pgTable(
  "application_contacts",
  {
    userId: userId(),
    applicationId: uuid("application_id").notNull(),
    contactId: uuid("contact_id").notNull(),
  },
  (t) => [
    primaryKey({ name: "application_contacts_pkey", columns: [t.userId, t.applicationId, t.contactId] }),
    foreignKey({
      name: "application_contacts_application_fk",
      columns: [t.userId, t.applicationId],
      foreignColumns: [applications.userId, applications.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "application_contacts_contact_fk",
      columns: [t.userId, t.contactId],
      foreignColumns: [contacts.userId, contacts.id],
    }).onDelete("cascade"),
    index("application_contacts_contact_idx").on(t.userId, t.contactId),
  ],
);
