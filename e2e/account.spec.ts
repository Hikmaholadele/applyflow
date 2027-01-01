import { expect, test } from "./helpers";

test("signs out and back in", async ({ page, account }) => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/applications");
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByLabel("Email").fill(account.email.toUpperCase());
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password do not match an account.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(account.email.toUpperCase());

  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
  // Signed-in people have no use for these pages.
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/applications$/);
});

test("says so when the email already has an account", async ({ page, account }) => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill("Someone else");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill("another password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("An account with this email already exists.")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeFocused();
});

test("stops password guessing", async ({ page, account }) => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill("wrong");
  const button = page.getByRole("button", { name: "Sign in" });
  for (let i = 0; i < 11; i++) {
    const answer = page.waitForResponse((r) => r.request().method() === "POST");
    await button.click();
    await answer;
    await expect(button).toBeVisible();
  }
  await expect(page.getByText("Too many attempts.")).toBeVisible();
});

test("keeps the session cookie away from scripts", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  const session = (await page.context().cookies()).find((c) => c.name.includes("session-token"));
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax" });
});

test("signs in before the scripts of the page have loaded", async ({ account, browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/sign-in");
  await plain.getByLabel("Email").fill(account.email);
  await plain.getByLabel("Password").fill("wrong");
  await plain.getByRole("button", { name: "Sign in" }).click();
  await expect(plain.getByText("That email and password do not match an account.")).toBeVisible();
  await plain.getByLabel("Email").fill(account.email);
  await plain.getByLabel("Password").fill(account.password);
  await plain.getByRole("button", { name: "Sign in" }).click();
  await expect(plain.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
  await context.close();
});
