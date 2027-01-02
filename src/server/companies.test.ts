import { beforeEach, describe, expect, it } from "vitest";
import { createApplication, deleteApplication, getApplication, listApplications } from "./applications";
import {
  COMPANIES_PAGE_SIZE,
  companyNames,
  countCompanies,
  createCompany,
  deleteCompany,
  getCompany,
  listCompanies,
  updateCompany,
} from "./companies";
import { contactsOfCompany, countContacts, createContact } from "./contacts";
import { applicationInput, companyInput, contactInput, newUser } from "./testing";

let ada: string;
let grace: string;
beforeEach(async () => {
  [ada, grace] = [await newUser(), await newUser()];
});

/** Adds an application and returns its id and its company's. */
async function apply(company = "Acme") {
  const id = await createApplication(ada, applicationInput({ company }));
  return { id, companyId: (await getApplication(ada, id))!.companyId };
}

describe("companies", () => {
  it("keep every field", async () => {
    const full = companyInput({ website: "https://acme.example", location: "Lagos", notes: "Founded in 1950." });
    const id = (await createCompany(ada, full))!;
    expect(await getCompany(ada, id)).toMatchObject(full);
    const changed = companyInput({ name: "Acme Labs", location: "Abuja" });
    expect(await updateCompany(ada, id, changed)).toBe("saved");
    expect(await getCompany(ada, id)).toMatchObject(changed);
  });

  it("have one name each, ignoring case", async () => {
    const { companyId } = await apply("Acme");
    expect(await createCompany(ada, companyInput({ name: "ACME" }))).toBeNull();
    const other = (await createCompany(ada, companyInput({ name: "Globex" })))!;
    expect(await updateCompany(ada, other, companyInput({ name: "acme", notes: "Lost" }))).toBe("name taken");
    expect(await getCompany(ada, other)).toMatchObject({ name: "Globex", notes: "" });
    expect(await updateCompany(ada, companyId, companyInput({ name: "ACME" }))).toBe("saved");
    // Another account is free to use the same name.
    expect(await createCompany(grace, companyInput())).not.toBeNull();
  });

  it("show a new name on their applications", async () => {
    const { id, companyId } = await apply();
    await updateCompany(ada, companyId, companyInput({ name: "Acme Labs" }));
    expect((await getApplication(ada, id))?.company).toBe("Acme Labs");
  });

  it("cannot be deleted while they have applications", async () => {
    const { id, companyId } = await apply();
    await createContact(ada, contactInput());
    expect(await deleteCompany(ada, companyId)).toBe(false);
    expect(await countContacts(ada)).toBe(1);
    await deleteApplication(ada, id);
    expect(await deleteCompany(ada, companyId)).toBe(true);
    expect(await getCompany(ada, companyId)).toBeNull();
    expect(await countContacts(ada)).toBe(0);
    expect(await updateCompany(ada, companyId, companyInput())).toBe("gone");
  });

  it("are listed by name with what belongs to them", async () => {
    await apply("globex");
    await apply("Acme");
    await apply("Acme");
    await createCompany(ada, companyInput({ name: "Initech" }));
    await createContact(ada, contactInput({ company: "Acme" }));
    expect((await listCompanies(ada)).map((c) => [c.name, c.applications, c.contacts])).toEqual([
      ["Acme", 2, 1],
      ["globex", 1, 0],
      ["Initech", 0, 0],
    ]);
    const [acme] = await listCompanies(ada);
    expect(await listApplications(ada, { companyId: acme.id })).toHaveLength(2);
  });

  it("are split into pages", async () => {
    for (let i = 0; i < COMPANIES_PAGE_SIZE + 2; i++) await createCompany(ada, companyInput({ name: `Company ${i}` }));
    const pages = [await listCompanies(ada), await listCompanies(ada, 2)];
    expect(pages.map((p) => p.length)).toEqual([COMPANIES_PAGE_SIZE, 2]);
    expect(new Set(pages.flat().map((c) => c.id)).size).toBe(await countCompanies(ada));
  });

  it("are out of reach for other accounts", async () => {
    const id = (await createCompany(ada, companyInput()))!;
    await createContact(ada, contactInput());
    expect(await getCompany(grace, id)).toBeNull();
    expect(await updateCompany(grace, id, companyInput({ name: "Taken over" }))).toBe("gone");
    await deleteCompany(grace, id);
    expect(await getCompany(ada, id)).toMatchObject({ name: "Acme" });
    expect(await listCompanies(grace)).toEqual([]);
    expect(await countCompanies(grace)).toBe(0);
    expect(await companyNames(grace)).toEqual([]);
    expect(await contactsOfCompany(grace, id)).toEqual([]);
    expect(await listApplications(grace, { companyId: id })).toEqual([]);
  });
});
