import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createApplication, deleteApplication, getApplication } from "./applications";
import { companyNames } from "./companies";
import {
  CONTACTS_PAGE_SIZE,
  contactsOfApplication,
  countContacts,
  createContact,
  deleteContact,
  getContact,
  linkContact,
  linkableContacts,
  listContacts,
  unlinkContact,
  updateContact,
} from "./contacts";
import { getDb } from "./db/client";
import { applicationContacts, companies, contacts, users } from "./db/schema";
import { applicationInput, contactInput, newUser } from "./testing";

let ada: string;
let grace: string;
let application: string;
beforeEach(async () => {
  [ada, grace] = [await newUser(), await newUser()];
  application = await createApplication(ada, applicationInput());
});

const names = (rows: { name: string }[]) => rows.map((r) => r.name);

describe("contacts", () => {
  it("keep every field and add their company when it is new", async () => {
    const full = contactInput({
      company: "Hire & Co",
      role: "Recruiter",
      email: "rita@example.com",
      phone: "+234 800 000 0000",
      url: "https://example.com/rita",
      notes: "Prefers email.",
    });
    const id = await createContact(ada, full);
    expect(await getContact(ada, id)).toMatchObject({ ...full, applications: [] });
    expect(await companyNames(ada)).toEqual(["Acme", "Hire & Co"]);
    const changed = contactInput({ name: "Rita M.", company: "ACME" });
    expect(await updateContact(ada, id, changed)).toBe(true);
    expect(await getContact(ada, id)).toMatchObject({ ...changed, company: "Acme" });
  });

  it("are listed by name, in pages", async () => {
    await createContact(ada, contactInput({ name: "zoe" }));
    await createContact(ada, contactInput({ name: "Ben" }));
    await createContact(ada, contactInput({ name: "ada" }));
    expect(names(await listContacts(ada))).toEqual(["ada", "Ben", "zoe"]);
    for (let i = 0; i < CONTACTS_PAGE_SIZE; i++) await createContact(ada, contactInput());
    const pages = [await listContacts(ada), await listContacts(ada, 2)];
    expect(new Set(pages.flat().map((c) => c.id)).size).toBe(await countContacts(ada));
  });
});

describe("links to applications", () => {
  it("are made with a new contact, or with one that exists", async () => {
    const rita = await createContact(ada, contactInput(), application);
    const ben = await createContact(ada, contactInput({ name: "Ben", company: "Agency" }));
    expect(names(await contactsOfApplication(ada, application))).toEqual(["Rita"]);
    expect(await linkContact(ada, application, ben)).toBe(true);
    expect(await linkContact(ada, application, ben)).toBe(true);
    expect(names(await contactsOfApplication(ada, application))).toEqual(["Ben", "Rita"]);
    expect((await getContact(ada, ben))?.applications).toMatchObject([{ id: application, company: "Acme" }]);
    await unlinkContact(ada, application, rita);
    expect(names(await contactsOfApplication(ada, application))).toEqual(["Ben"]);
    expect(await getContact(ada, rita)).not.toBeNull();
  });

  it("are offered for contacts that have none, the application's company first", async () => {
    await createContact(ada, contactInput({ name: "Linked" }), application);
    await createContact(ada, contactInput({ name: "Ann", company: "Agency" }));
    await createContact(ada, contactInput({ name: "Zoe" }));
    await createContact(grace, contactInput({ name: "Not Ada's" }));
    const { companyId } = (await getApplication(ada, application))!;
    expect(
      (await linkableContacts(ada, { id: application, companyId })).map((c) => [c.name, c.company, c.sameCompany]),
    ).toEqual([
      ["Zoe", "Acme", true],
      ["Ann", "Agency", false],
    ]);
  });

  it("go away with the application or the contact, and only the link does", async () => {
    const rita = await createContact(ada, contactInput(), application);
    const second = await createApplication(ada, applicationInput());
    await linkContact(ada, second, rita);
    await deleteApplication(ada, application);
    expect((await getContact(ada, rita))?.applications).toMatchObject([{ id: second }]);
    expect(await deleteContact(ada, rita)).toBe(true);
    expect(await contactsOfApplication(ada, second)).toEqual([]);
    expect(await getApplication(ada, second)).not.toBeNull();
  });

  it("are left out when the application is gone", async () => {
    await deleteApplication(ada, application);
    const id = await createContact(ada, contactInput(), application);
    expect(await getContact(ada, id)).toMatchObject({ name: "Rita", applications: [] });
    expect(await linkContact(ada, application, id)).toBe(false);
  });
});

describe("other accounts", () => {
  it("cannot see, change, link or delete a contact", async () => {
    const id = await createContact(ada, contactInput(), application);
    const own = await createApplication(grace, applicationInput());
    const { companyId } = (await getApplication(grace, own))!;
    expect(await getContact(grace, id)).toBeNull();
    expect(await listContacts(grace)).toEqual([]);
    expect(await countContacts(grace)).toBe(0);
    expect(await contactsOfApplication(grace, application)).toEqual([]);
    expect(await linkableContacts(grace, { id: own, companyId })).toEqual([]);
    expect(await updateContact(grace, id, contactInput({ name: "Taken over" }))).toBe(false);
    expect(await linkContact(grace, own, id)).toBe(false);
    expect(await linkContact(grace, application, await createContact(grace, contactInput()))).toBe(false);
    await createContact(grace, contactInput({ name: "Intruder" }), application);
    await unlinkContact(grace, application, id);
    expect(await deleteContact(grace, id)).toBe(false);
    expect(names(await contactsOfApplication(ada, application))).toEqual(["Rita"]);
  });

  it("cannot be linked to, even by a faulty query", async () => {
    const contactId = await createContact(ada, contactInput());
    const own = await createApplication(grace, applicationInput());
    const db = await getDb();
    const [company] = await db.select().from(companies).where(eq(companies.userId, ada));
    await expect(db.insert(contacts).values({ userId: grace, companyId: company.id, name: "Eve" })).rejects.toThrow();
    await expect(
      db.insert(applicationContacts).values({ userId: grace, applicationId: own, contactId }),
    ).rejects.toThrow();
  });

  it("are deleted with all their contacts and links", async () => {
    await createContact(ada, contactInput(), application);
    const db = await getDb();
    await db.delete(users).where(eq(users.id, ada));
    expect(await countContacts(ada)).toBe(0);
  });
});
