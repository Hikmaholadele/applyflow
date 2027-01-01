import type { Page } from "@playwright/test";
import { addApplication, expect, expectAccessible, test } from "./helpers";

const column = (page: Page, stage: string) => page.getByRole("region", { name: new RegExp(`^${stage} \\d+$`) });

/** Drags with real mouse events, in steps, the way a hand does. */
async function drag(page: Page, role: string, stage: string) {
  const from = (await page.getByRole("link", { name: role }).boundingBox())!;
  const to = (await column(page, stage).boundingBox())!;
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 10 });
  await page.mouse.up();
}

test("moves a card by dragging it", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  await page.goto("/applications");
  await page.getByRole("link", { name: "Board" }).click();
  await expect(column(page, "Preparing").getByRole("listitem")).toHaveCount(1);

  await drag(page, "Engineer", "Applied");
  // The date is filled in, as in the form.
  await expect(column(page, "Applied").getByRole("listitem")).toContainText("Applied");
  await expect(page.getByText("Engineer moved to Applied.")).toBeAttached();
  // Letting go of a card does not open it.
  await expect(page).toHaveURL(/\/applications\/board$/);

  await page.reload();
  await expect(column(page, "Applied").getByRole("listitem")).toHaveCount(1);
  await page.getByRole("link", { name: "Engineer" }).click();
  await expect(page.getByText("Preparing to Applied")).toBeVisible();
  await expect(page.getByLabel("Applied on")).toHaveValue(/^\d{4}-\d\d-\d\d$/);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/applications\/board$/);
});

test("moves a card from the keyboard and keeps the focus on it", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  await page.goto("/applications/board");
  const button = page.getByRole("button", { name: "Move Engineer" });
  await button.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Move Engineer to" });
  await expect(dialog.getByRole("button", { name: "Preparing (current)" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await dialog.getByRole("button", { name: "Withdrawn" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Engineer moved to Withdrawn.")).toBeAttached();
  await expect(column(page, "Withdrawn").getByRole("button", { name: "Move Engineer" })).toBeFocused();
  // The last column is outside the screen until the focus brings it in.
  await expect(column(page, "Withdrawn")).toBeInViewport();
});

test("puts the card back when a move cannot be saved", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  await page.goto("/applications/board");
  await page.route("**/applications/board", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByRole("button", { name: "Move Engineer" }).click();
  await page.getByRole("button", { name: "Offer" }).click();
  await expect(page.getByText("The move could not be saved.")).toBeVisible();
  await expect(column(page, "Preparing").getByRole("button", { name: "Move Engineer" })).toBeFocused();
});

test("leaves the board for the sign-in page when the session has ended", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Engineer", "Acme");
  await page.goto("/applications/board");
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Move Engineer" }).click();
  await page.getByRole("button", { name: "Offer" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("says so when the application was deleted elsewhere", async ({ page, account }) => {
  expect(account.name).toBeTruthy();
  await addApplication(page, "Designer", "Acme");
  await addApplication(page, "Engineer", "Acme");
  const url = page.url();
  await page.goto("/applications/board");
  const other = await page.context().newPage();
  await other.goto(url);
  await other.getByRole("button", { name: "Delete application" }).click();
  await other.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(other.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();

  await page.getByRole("button", { name: "Move Engineer" }).click();
  await page.getByRole("button", { name: "Offer" }).click();
  await expect(page.getByText("This application no longer exists.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Move Engineer" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Move Designer" })).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`is accessible and fits a phone (${colorScheme})`, async ({ page, account }) => {
    expect(account.name).toBeTruthy();
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 640 });
    await addApplication(page, "Engineer ".repeat(8).trim(), "AnUnusuallyLongCompanyNameWithoutAnySpaces");
    await page.goto("/applications/board");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByRole("button", { name: /^Move/ }).click();
    await expectAccessible(page);
  });
}
