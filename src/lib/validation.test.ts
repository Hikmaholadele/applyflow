import { describe, expect, it } from "vitest";
import { applicationSchema, companySchema, contactSchema, fieldErrors, signInSchema, signUpSchema } from "./validation";

/** What the form sends when only the required fields are filled in. */
const form = {
  role: "Engineer",
  company: "Acme",
  stage: "preparing",
  source: "",
  url: "",
  location: "",
  workMode: "",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "",
  appliedOn: "",
  notes: "",
};

const errorsOf = (changes: Partial<Record<keyof typeof form, string>>) => {
  const result = applicationSchema.safeParse({ ...form, ...changes });
  return result.success ? {} : fieldErrors(result.error);
};

describe("applicationSchema", () => {
  it("stores empty fields as not known", () => {
    expect(applicationSchema.parse({ ...form, location: "   " })).toEqual({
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
    });
  });

  it("tidies what was typed", () => {
    const parsed = applicationSchema.parse({
      ...form,
      company: "  Acme \t Labs ",
      salaryMin: "55,000",
      salaryMax: "60 000",
      salaryCurrency: "eur",
    });
    expect(parsed).toMatchObject({ company: "Acme Labs", salaryMin: 55000, salaryMax: 60000, salaryCurrency: "EUR" });
  });

  it("leaves out the invisible character that the database cannot store", () => {
    const parsed = applicationSchema.parse({ ...form, role: "Engi\0neer", company: "\0Acme", notes: "a\0b", source: "\0" });
    expect(parsed).toMatchObject({ role: "Engineer", company: "Acme", notes: "ab", source: null });
    expect(errorsOf({ role: "\0" })).toEqual({ role: "Enter the role." });
  });

  it("asks for a role and a company", () => {
    expect(errorsOf({ role: " ", company: " " })).toEqual({ role: "Enter the role.", company: "Enter the company." });
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "example.com/job", "ftp://example.com"])(
    "refuses %s as a link",
    (url) => expect(errorsOf({ url })).toHaveProperty("url"),
  );

  it.each(["-5", "12.5", "50k", "1e5", "9999999999"])("refuses %s as a salary", (salaryMin) =>
    expect(errorsOf({ salaryMin, salaryCurrency: "USD" })).toHaveProperty("salaryMin"),
  );

  it("checks the salary fields against each other", () => {
    expect(errorsOf({ salaryMin: "60000", salaryMax: "50000", salaryCurrency: "USD" })).toHaveProperty("salaryMax");
    expect(errorsOf({ salaryMax: "50000" })).toHaveProperty("salaryCurrency");
    expect(errorsOf({ salaryMax: "50000", salaryCurrency: "ZZZ" })).toHaveProperty("salaryCurrency");
  });

  it("refuses impossible dates, unknown stages and unknown arrangements", () => {
    const errors = errorsOf({ appliedOn: "2027-02-30", stage: "hired", workMode: "moon" });
    expect(Object.keys(errors).sort()).toEqual(["appliedOn", "stage", "workMode"]);
  });
});

it.each(["0027-01-04", "0000-01-01"])("asks for the whole year instead of taking %s", (appliedOn) =>
  expect(errorsOf({ appliedOn }).appliedOn).toMatch(/four digits/),
);

describe("account schemas", () => {
  it("treats an email address the same however it is typed", () => {
    expect(signInSchema.parse({ email: " Ada@Example.COM ", password: "x" }).email).toBe("ada@example.com");
  });

  it("refuses a password that bcrypt would cut off", () => {
    const account = { name: "Ada", email: "ada@example.com" };
    expect(signUpSchema.safeParse({ ...account, password: "a".repeat(72) }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...account, password: "é".repeat(37) }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...account, password: "short" }).success).toBe(false);
  });
});

describe("companySchema and contactSchema", () => {
  const contact = { name: "Rita", company: "Acme", role: "", email: "", phone: "", url: "", notes: "" };

  it("store empty fields as not known and tidy the company's name", () => {
    expect(companySchema.parse({ name: " Acme  Labs ", website: "", location: " ", notes: "" })).toEqual({
      name: "Acme Labs",
      website: null,
      location: null,
      notes: "",
    });
    expect(contactSchema.parse({ ...contact, company: "Acme  Labs" })).toEqual({
      name: "Rita",
      company: "Acme Labs",
      role: null,
      email: null,
      phone: null,
      url: null,
      notes: "",
    });
  });

  it("refuse what would make a broken or dangerous link", () => {
    const result = contactSchema.safeParse({
      ...contact,
      email: "rita@example.com?bcc=eve@example.com",
      phone: "later",
      url: "javascript:alert(1)",
    });
    expect(Object.keys(fieldErrors(result.error!)).sort()).toEqual(["email", "phone", "url"]);
    expect(companySchema.safeParse({ name: "Acme", website: "javascript:alert(1)", location: "", notes: "" }).success).toBe(
      false,
    );
  });
});
