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

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100, "Use at most 100 characters."),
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

const text = (max: number) => z.string().trim().max(max, `Use at most ${max.toLocaleString("en")} characters.`);

/** An empty field means "not known" and is stored as null. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v), schema.nullable());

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

/** Only web addresses: this value ends up in a link. */
const webUrl = text(2000).pipe(
  z.url({ protocol: /^https?$/, error: "Enter a web address that starts with http:// or https://." }),
);

export const applicationSchema = z
  .object({
    role: text(200).min(1, "Enter the role."),
    // Runs of spaces would make two companies out of one.
    company: z
      .string()
      .transform((v) => v.replace(/\s+/g, " "))
      .pipe(text(200).min(1, "Enter the company.")),
    stage: z.enum(STAGES, "Choose a stage."),
    source: optional(text(100)),
    url: optional(webUrl),
    location: optional(text(200)),
    workMode: optional(z.enum(WORK_MODES, "Choose one of the options.")),
    salaryMin: optional(salary),
    salaryMax: optional(salary),
    salaryCurrency: optional(currency),
    appliedOn: optional(z.iso.date("Enter a valid date.")),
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

export type FieldErrors = Record<string, string>;

/** The first problem of each field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

export const isUuid = (value: unknown): value is string => z.uuid().safeParse(value).success;

export const isCalendarDay = (value: unknown): value is string => z.iso.date().safeParse(value).success;
