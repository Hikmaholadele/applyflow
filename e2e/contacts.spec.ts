import type { Page } from "@playwright/test";
import { addApplication, expect, expectAccessible, test } from "./helpers";

const contactsOf = (page: Page) => page.getByRole("region", { name: "Contacts" });
const nav = (page: Page, name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });

test("keeps people with the application they belong to", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  const application = page.url();
  await contactsOf(page).getByRole("link", { name: "Add contact" }).click();
  await expect(page.getByText("For your application as Engineer at Acme")).toBeVisible();
  await expect(page.getByLabel("Company")).toHaveValue("Acme");
  await page.getByLabel("Name").fill("Rita");
  await page.getByLabel("Email").fill("rita");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Rita");
  await page.getByLabel("Email").fill("rita@example.com");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page).toHaveURL(application);
  await expect(contactsOf(page).getByRole("listitem")).toContainText("Rita");
  await expect(page.getByRole("link", { name: "rita@example.com" })).toHaveAttribute("href", "mailto:rita@example.com");

  // Linking and unlinking leave alone what is being typed in the form beside them.
  await page.getByLabel("Notes").fill("Not saved yet");
  await page.getByRole("button", { name: "Unlink Rita" }).click();
  await expect(contactsOf(page).getByRole("listitem")).toHaveCount(0);
  await expect(contactsOf(page).getByRole("heading")).toBeFocused();
  await contactsOf(page).getByRole("button", { name: "Link" }).click();
  await expect(page.getByText("Choose a contact.")).toBeVisible();
  await page.getByLabel("Link a contact").selectOption("Rita");
  await contactsOf(page).getByRole("button", { name: "Link" }).click();
  await expect(contactsOf(page).getByRole("listitem")).toContainText("Rita");
  await expect(page.getByLabel("Link a contact")).toBeHidden();
  await expect(page.getByLabel("Notes")).toHaveValue("Not saved yet");

  await contactsOf(page).getByRole("link", { name: "Rita", exact: true }).click();
  await expect(page.getByRole("region", { name: "Applications" })).toContainText("Engineer");
  await page.getByRole("button", { name: "Delete contact" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(application);
  await expect(contactsOf(page).getByRole("listitem")).toHaveCount(0);
});

test("renames a company everywhere and deletes it once it is empty", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  await nav(page, "Companies").click();
  await expect(page.getByRole("list", { name: "Companies" })).toContainText("1 application · 0 contacts");

  await page.getByRole("link", { name: "Add company" }).click();
  await page.getByLabel("Name").fill("ACME");
  await page.getByRole("button", { name: "Add company" }).click();
  await expect(page.getByText("You already have a company with this name.")).toBeVisible();
  await page.getByRole("link", { name: "Cancel" }).click();

  await page.getByRole("link", { name: "Acme" }).click();
  await expect(page.getByText("A company can be deleted once it has no applications.")).toBeVisible();
  await page.getByRole("link", { name: "Add contact" }).click();
  // The company's own form has a name too.
  await expect(page.getByRole("heading", { level: 1, name: "Add contact" })).toBeVisible();
  await page.getByLabel("Name").fill("Rita");
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(contactsOf(page).getByRole("listitem")).toContainText("Rita");
  await page.getByLabel("Name").fill("Acme Labs");
  await page.getByLabel("Website").fill("https://acme.example");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("list", { name: "Companies" })).toContainText("1 application · 1 contact");

  await nav(page, "Applications").click();
  await expect(page.getByRole("list", { name: "Applications" })).toContainText("Acme Labs");
  await page.getByRole("link", { name: "Engineer" }).click();
  await page.getByRole("button", { name: "Delete application" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No applications yet")).toBeVisible();

  await nav(page, "Companies").click();
  await page.getByRole("link", { name: "Acme Labs" }).click();
  await expect(page.getByRole("link", { name: "Open website" })).toHaveAttribute("href", "https://acme.example");
  // An application added in another tab after this page was opened.
  const other = await page.context().newPage();
  await addApplication(other, "Designer", "Acme Labs");
  await page.getByRole("button", { name: "Delete company" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("This company has applications.")).toBeVisible();
  await other.getByRole("button", { name: "Delete application" }).click();
  await other.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(other.getByText("No applications yet")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No companies yet")).toBeVisible();
  await nav(page, "Contacts").click();
  await expect(page.getByText("No contacts yet")).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`companies and contacts are accessible and fit a phone (${colorScheme})`, async ({ page, account }) => {
    expect(account.name).toBeTruthy();
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 640 });
    const check = async (heading: string) => {
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expectAccessible(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    };
    const company = "AnUnusuallyLongCompanyNameWithoutAnySpaces";
    await addApplication(page, "Engineer", company);
    const application = page.url();
    for (const name of ["Rita", "Ben"]) {
      await page.goto(application);
      await contactsOf(page).getByRole("link", { name: "Add contact" }).click();
      await check("Add contact");
      await page.getByLabel("Name").fill(name);
      await page.getByLabel("Role").fill("Recruiter");
      await page.getByLabel("Email").fill(`${name}.with.a.very.long.address.for.a.phone@example.com`);
      await page.getByLabel("Phone").fill("+234 800 000 0000");
      await page.getByRole("button", { name: "Add contact" }).click();
      await expect(contactsOf(page)).toContainText(name);
    }
    await page.getByRole("button", { name: "Unlink Ben" }).click();
    await expect(page.getByLabel("Link a contact")).toBeVisible();
    await check("Engineer");
    await nav(page, "Companies").click();
    await check("Companies");
    await page.getByRole("link", { name: company }).click();
    await check(company);
    await nav(page, "Contacts").click();
    await check("Contacts");
    await page.getByRole("link", { name: "Rita", exact: true }).click();
    await check("Rita");
    await page.goto("/companies/new");
    await check("Add company");
  });
}
