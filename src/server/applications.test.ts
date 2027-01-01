import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { ApplicationInput } from "@/lib/validation";
import {
  PAGE_SIZE,
  companyNames,
  countByStage,
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  listBoard,
  moveApplication,
  updateApplication,
} from "./applications";
import { getDb } from "./db/client";
import { applications, companies, stageEvents, users } from "./db/schema";

const input = (changes: Partial<ApplicationInput> = {}): ApplicationInput => ({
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

async function newUser(): Promise<string> {
  const db = await getDb();
  const [user] = await db
    .insert(users)
    .values({ email: `${crypto.randomUUID()}@example.com`, name: "Ada", passwordHash: "-" })
    .returning();
  return user.id;
}

let ada: string;
let grace: string;
beforeEach(async () => {
  [ada, grace] = [await newUser(), await newUser()];
});

describe("creating and editing", () => {
  it("keeps every field", async () => {
    const full = input({
      stage: "applied",
      source: "Referral",
      url: "https://example.com/job",
      location: "Lagos",
      workMode: "hybrid",
      salaryMin: 50000,
      salaryMax: 60000,
      salaryCurrency: "USD",
      appliedOn: "2027-01-31",
      notes: "Ask about the team.",
    });
    const id = await createApplication(ada, full);
    expect(await getApplication(ada, id)).toMatchObject(full);
  });

  it("records a stage change, and only a change", async () => {
    const id = await createApplication(ada, input());
    await updateApplication(ada, id, input({ stage: "applied" }));
    await updateApplication(ada, id, input({ stage: "applied", role: "Senior engineer" }));
    await updateApplication(ada, id, input({ stage: "rejected" }));
    const application = await getApplication(ada, id);
    expect(application?.history.map((e) => [e.from, e.to])).toEqual([
      ["applied", "rejected"],
      ["preparing", "applied"],
      [null, "preparing"],
    ]);
  });

  it("uses one company for the same name in any case", async () => {
    const a = await createApplication(ada, input({ company: "Acme" }));
    const b = await createApplication(ada, input({ company: "ACME" }));
    expect((await getApplication(ada, a))?.companyId).toBe((await getApplication(ada, b))?.companyId);
    await updateApplication(ada, b, input({ company: "Globex" }));
    expect(await companyNames(ada)).toEqual(["Acme", "Globex"]);
    expect((await getApplication(ada, a))?.company).toBe("Acme");
  });

  it("deletes the history with the application", async () => {
    const id = await createApplication(ada, input());
    expect(await deleteApplication(ada, id)).toBe(true);
    expect(await getApplication(ada, id)).toBeNull();
    const db = await getDb();
    expect(await db.select().from(stageEvents).where(eq(stageEvents.applicationId, id))).toEqual([]);
    expect(await updateApplication(ada, id, input())).toBe(false);
  });
});

describe("listing", () => {
  it("shows the latest change first and filters by stage", async () => {
    const first = await createApplication(ada, input({ role: "First" }));
    await createApplication(ada, input({ role: "Second", stage: "offer" }));
    await updateApplication(ada, first, input({ role: "First, edited" }));
    expect((await listApplications(ada)).map((a) => a.role)).toEqual(["First, edited", "Second"]);
    expect((await listApplications(ada, { stage: "offer" })).map((a) => a.role)).toEqual(["Second"]);
    expect(await countByStage(ada)).toMatchObject({ preparing: 1, offer: 1, applied: 0 });
  });

  it("splits long lists into pages without losing or repeating any", async () => {
    for (let i = 0; i < PAGE_SIZE + 3; i++) await createApplication(ada, input({ role: `Role ${i}` }));
    const pages = [await listApplications(ada), await listApplications(ada, { page: 2 })];
    expect(pages.map((p) => p.length)).toEqual([PAGE_SIZE, 3]);
    expect(new Set(pages.flat().map((a) => a.id)).size).toBe(PAGE_SIZE + 3);
  });
});

describe("board", () => {
  const today = "2027-01-31";

  it("moves a card, records it and puts it first", async () => {
    const first = await createApplication(ada, input({ role: "First", notes: "Kept" }));
    await createApplication(ada, input({ role: "Second", stage: "offer" }));
    expect(await moveApplication(ada, first, "offer", today)).toBe(true);
    expect((await listBoard(ada)).map((c) => [c.role, c.stage])).toEqual([
      ["First", "offer"],
      ["Second", "offer"],
    ]);
    const application = await getApplication(ada, first);
    expect(application).toMatchObject({ notes: "Kept", appliedOn: null });
    expect(application?.history.map((e) => [e.from, e.to])).toEqual([
      ["preparing", "offer"],
      [null, "preparing"],
    ]);
  });

  it("fills in the date applied, but never replaces one", async () => {
    const without = await createApplication(ada, input());
    const withDate = await createApplication(ada, input({ appliedOn: "2027-01-02" }));
    await moveApplication(ada, without, "applied", today);
    await moveApplication(ada, withDate, "applied", today);
    expect((await getApplication(ada, without))?.appliedOn).toBe(today);
    expect((await getApplication(ada, withDate))?.appliedOn).toBe("2027-01-02");
  });

  it("changes nothing when the stage is the same", async () => {
    const id = await createApplication(ada, input());
    const before = await getApplication(ada, id);
    expect(await moveApplication(ada, id, "preparing", today)).toBe(true);
    expect(await getApplication(ada, id)).toEqual(before);
  });

  it("limits each stage on its own", async () => {
    for (const role of ["a", "b", "c"]) await createApplication(ada, input({ role }));
    await createApplication(ada, input({ role: "d", stage: "offer" }));
    expect((await listBoard(ada, 2)).map((c) => c.role)).toEqual(["d", "c", "b"]);
  });
});

describe("other accounts", () => {
  it("cannot see, change or delete an application", async () => {
    const id = await createApplication(ada, input());
    expect(await getApplication(grace, id)).toBeNull();
    expect(await listApplications(grace)).toEqual([]);
    expect(await companyNames(grace)).toEqual([]);
    expect((await countByStage(grace)).preparing).toBe(0);
    expect(await updateApplication(grace, id, input({ role: "Taken over" }))).toBe(false);
    expect(await moveApplication(grace, id, "offer", "2027-01-31")).toBe(false);
    expect(await listBoard(grace)).toEqual([]);
    expect(await deleteApplication(grace, id)).toBe(false);
    expect((await getApplication(ada, id))?.role).toBe("Engineer");
    expect(await countByStage(ada)).toMatchObject({ preparing: 1, offer: 0 });
  });

  it("cannot be linked to, even by a faulty query", async () => {
    await createApplication(ada, input());
    const db = await getDb();
    const [company] = await db.select().from(companies).where(eq(companies.userId, ada));
    await expect(
      db.insert(applications).values({ userId: grace, companyId: company.id, role: "Engineer", stage: "applied" }),
    ).rejects.toThrow();
  });

  it("are untouched when an account and everything in it is deleted", async () => {
    await createApplication(ada, input());
    const kept = await createApplication(grace, input());
    const db = await getDb();
    await db.delete(users).where(eq(users.id, ada));
    expect(await listApplications(ada)).toEqual([]);
    expect(await getApplication(grace, kept)).not.toBeNull();
  });
});
