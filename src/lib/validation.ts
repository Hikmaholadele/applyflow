import { z } from "zod";
import { STAGES, WORK_MODES } from "./stages";

/** bcrypt ignores everything after 72 bytes, so longer passwords are refused instead of cut. */
const PASSWORD_MAX_BYTES = 72;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address."));

/** Postgres cannot store the character with code 0, which copied text sometimes contains. It is invisible, so it is left out. */
const withoutNull = (v: string) => v.replaceAll("\0", "");

const text = (max: number) =>
  z
    .string()
    .overwrite(withoutNull)
    .trim()
    .max(max, `Use at most ${max.toLocaleString("en")} characters.`);

export const signUpSchema = z.object({
  name: text(100).min(1, "Enter your name."),
  email,
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .refine((v) => new TextEncoder().encode(v).length <= PASSWORD_MAX_BYTES, "That password is too long."),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(1000, "That password is too long."),
});

/** An empty field means "not known" and is stored as null. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === undefined || (typeof v === "string" && withoutNull(v).trim() === "") ? null : v), schema.nullable());

/** Accepts what people type or paste: "55000", "55,000", "55 000". */
const salary = z
  .string()
  .transform((v) => v.replace(/[,\s]/g, ""))
  .pipe(z.string().regex(/^\d{1,9}$/, "Enter a whole number, such as 55000."))
  .transform(Number);

const currencies = new Set(Intl.supportedValuesOf("currency"));

const currency = z
  .string()
  .trim()
  .toUpperCase()
  .refine((v) => currencies.has(v), "Enter a currency code, such as USD.");

/** Typing "27" into a date field gives the year 0027. */
const calendarDay = z.iso
  .date("Enter a valid date.")
  .refine((v) => v >= "1900-01-01", "Enter the year with four digits, such as 2027.");

/** Only web addresses: this value ends up in a link. */
const webUrl = text(2000).pipe(
  z.url({ protocol: /^https?$/, error: "Enter a web address that starts with http:// or https://." }),
);

// Runs of spaces would make two companies out of one.
const companyName = (missing: string) =>
  z
    .string()
    .transform((v) => v.replace(/\s+/g, " "))
    .pipe(text(200).min(1, missing));

export const applicationSchema = z
  .object({
    role: text(200).min(1, "Enter the role."),
    company: companyName("Enter the company."),
    stage: z.enum(STAGES, "Choose a stage."),
    source: optional(text(100)),
    url: optional(webUrl),
    location: optional(text(200)),
    workMode: optional(z.enum(WORK_MODES, "Choose one of the options.")),
    salaryMin: optional(salary),
    salaryMax: optional(salary),
    salaryCurrency: optional(currency),
    appliedOn: optional(calendarDay),
    notes: text(20_000),
  })
  .superRefine((v, ctx) => {
    if (v.salaryMin !== null && v.salaryMax !== null && v.salaryMax < v.salaryMin) {
      ctx.addIssue({ code: "custom", path: ["salaryMax"], message: "The maximum is lower than the minimum." });
    }
    if ((v.salaryMin !== null || v.salaryMax !== null) && v.salaryCurrency === null) {
      ctx.addIssue({ code: "custom", path: ["salaryCurrency"], message: "Enter the currency of the salary." });
    }
  });

export type ApplicationInput = z.output<typeof applicationSchema>;

export const companySchema = z.object({
  name: companyName("Enter the name."),
  website: optional(webUrl),
  location: optional(text(200)),
  notes: text(20_000),
});

export type CompanyInput = z.output<typeof companySchema>;

export const contactSchema = z.object({
  name: text(200).min(1, "Enter the name."),
  company: companyName("Enter the company. An agency counts as one."),
  role: optional(text(200)),
  email: optional(text(254).pipe(z.email("Enter a valid email address."))),
  phone: optional(text(50).pipe(z.string().regex(/\d/, "Enter a phone number."))),
  url: optional(webUrl),
  notes: text(20_000),
});

export type ContactInput = z.output<typeof contactSchema>;

/** Shown above a form with problems. */
export const CHECK_FIELDS = "Some fields need a correction.";

export type FieldErrors = Record<string, string>;

/** The first problem of each field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

export const isUuid = (value: unknown): value is string => z.uuid().safeParse(value).success;

export const isCalendarDay = (value: unknown): value is string => z.iso.date().safeParse(value).success;
