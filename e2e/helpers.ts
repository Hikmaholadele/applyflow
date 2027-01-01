import { randomInt, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

export { expect };

export interface Account {
  name: string;
  email: string;
  password: string;
}

/**
 * Every test comes from its own client address. New accounts are limited per
 * address, and tests should not use up each other's allowance.
 */
const clientAddress = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export const test = base.extend<{ account: Account }>({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": clientAddress() }),
  /** A new account, already signed in on `page`. */
  account: async ({ page }, provide) => {
    const account = {
      name: "Ada Lovelace",
      email: `ada-${randomUUID()}@example.com`,
      password: "correct horse battery",
    };
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill(account.name);
    await page.getByLabel("Email").fill(account.email);
    await page.getByLabel("Password").fill(account.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
    await provide(account);
  },
});

export async function addApplication(page: Page, role: string, company: string) {
  await page.goto("/applications/new");
  await page.getByLabel("Role").fill(role);
  await page.getByLabel("Company").fill(company);
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByRole("heading", { level: 1, name: role })).toBeVisible();
}

export async function expectAccessible(page: Page) {
  // After moving within the app, Next.js puts the new title in place a moment after the page itself.
  await expect(page).toHaveTitle(/ApplyFlow/);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}
