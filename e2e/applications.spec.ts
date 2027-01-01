import { addApplication, expect, expectAccessible, test } from "./helpers";

test("follows an application from adding to deleting", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await expect(page.getByText("No applications yet")).toBeVisible();
  await addApplication(page, "Platform engineer", "Acme");
  await expect(page.getByText("Added as Preparing")).toBeVisible();

  // Moving to "Applied" fills in today.
  await page.getByLabel("Stage", { exact: true }).selectOption("Applied");
  await expect(page.getByLabel("Applied on")).toHaveValue(/^\d{4}-\d\d-\d\d$/);
  await page.getByLabel("Applied on").fill("2027-01-04");
  await page.getByLabel("From").fill("55,000");
  await page.getByLabel("Currency").fill("eur");
  await page.getByRole("button", { name: "Save changes" }).click();

  const row = page.getByRole("list", { name: "Applications" }).getByRole("listitem");
  await expect(row).toContainText("From EUR 55,000 · Applied 4 Jan 2027");
  await page.getByRole("link", { name: "Offer 0" }).click();
  await expect(page.getByText("No applications in this stage.")).toBeVisible();
  await page.getByRole("link", { name: "Applied 1" }).click();
  await row.click();
  await expect(page.getByText("Preparing to Applied")).toBeVisible();

  await page.getByRole("button", { name: "Delete application" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.getByRole("button", { name: "Delete application" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No applications yet")).toBeVisible();
});

test("keeps what was typed when a field needs a correction", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await page.goto("/applications/new");
  await page.getByLabel("Role").fill("Designer");
  await page.getByLabel("Stage", { exact: true }).selectOption("Offer");
  await page.getByLabel("Link to the listing").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByText("Enter the company.")).toBeVisible();
  await expect(page.getByText("Enter a web address that starts with")).toBeVisible();
  await expect(page.getByLabel("Company")).toBeFocused();
  await expect(page.getByLabel("Role")).toHaveValue("Designer");
  await expect(page.getByLabel("Stage", { exact: true })).toHaveValue("offer");
});

test("keeps what was typed when the server cannot be reached", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await page.setViewportSize({ width: 320, height: 640 });
  let offline = true;
  await page.route("**/applications/**", (route) =>
    offline && route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  const noAnswer = page.getByText("There was no answer from the server.");

  await page.goto("/applications/new");
  await page.getByLabel("Role").fill("Designer");
  await page.getByLabel("Company").fill("Acme");
  await page.getByLabel("Stage", { exact: true }).selectOption("Offer");
  await page.getByLabel("Notes").fill("Ask about the team.");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(noAnswer).toBeInViewport();
  await expect(page.getByLabel("Notes")).toHaveValue("Ask about the team.");
  await expect(page.getByLabel("Stage", { exact: true })).toHaveValue("offer");

  offline = false;
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByText("Added as Offer")).toBeVisible();
  await expect(page.getByLabel("Notes")).toHaveValue("Ask about the team.");

  offline = true;
  await page.getByRole("button", { name: "Delete application" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete this application?" });
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog.getByText("There was no answer from the server.")).toBeVisible();
  await expectAccessible(page);
  offline = false;
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No applications yet")).toBeVisible();
});

test("shows nothing of another account", async ({ page, account, browser }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Secret role", "Acme");
  const url = page.url();

  const stranger = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": "192.0.2.7" } });
  await stranger.goto(url);
  await expect(stranger).toHaveURL(/\/sign-in$/);
  await stranger.goto("/sign-up");
  await stranger.getByLabel("Name").fill("Eve");
  await stranger.getByLabel("Email").fill(`eve-${Date.now()}@example.com`);
  await stranger.getByLabel("Password").fill("correct horse battery");
  await stranger.getByRole("button", { name: "Create account" }).click();
  await expect(stranger.getByText("No applications yet")).toBeVisible();
  await stranger.goto(url);
  await expect(stranger.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await stranger.close();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no detectable accessibility problems (${colorScheme})`, async ({ page, account }) => {
    await page.emulateMedia({ colorScheme });
    await addApplication(page, "Engineer", "Acme");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Delete application" }).click();
    await expectAccessible(page);
    await page.goto("/applications");
    await expectAccessible(page);
    await page.goto("/applications/new");
    await page.getByRole("button", { name: "Add application" }).click();
    await expect(page.getByText("Enter the role.")).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expectAccessible(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
    expect(account.name).toBeTruthy();
  });
}

test("fits a phone", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await page.setViewportSize({ width: 320, height: 640 });
  await addApplication(page, "Engineer ".repeat(8).trim(), "AnUnusuallyLongCompanyNameWithoutAnySpaces".repeat(2));
  for (const path of [page.url(), "/applications"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
