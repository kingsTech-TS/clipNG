import { expect, test } from "@playwright/test";
import { login, register, trackErrors } from "./helpers";

test("creator: log in, survive a reload, reach every creator screen, log out", async ({ page }) => {
  const noErrors = trackErrors(page);
  const creator = await register("creator");
  await login(page, creator.email);
  await expect(page).toHaveURL(/\/creator$/);
  await expect(page.getByRole("heading", { name: "Your earnings" })).toBeVisible();

  // The access token lives in memory only: a reload must restore the session through the BFF cookie.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your earnings" })).toBeVisible();

  for (const [path, heading] of [
    ["/creator/campaigns", "My campaigns"],
    ["/creator/submissions", "Submissions"],
    ["/creator/analytics", "Analytics"],
    ["/creator/earnings", "Earnings"],
    ["/creator/social", "Social accounts"],
    ["/wallet", "Wallet"],
    ["/wallet/bank-account", "Payout account"],
    ["/settings", "Settings"],
    ["/notifications", "Notifications"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }

  // Wrong area → own home.
  await page.goto("/advertiser");
  await expect(page).toHaveURL(/\/creator$/);

  await page.goto("/settings");
  await page.getByRole("tab", { name: "Security" }).click();
  await page.locator("#main").getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/creator");
  await expect(page).toHaveURL(/\/login\?next=%2Fcreator/);
  noErrors();
});

test("advertiser: dashboard, wizard validation, draft saved", async ({ page }) => {
  const noErrors = trackErrors(page);
  const brand = await register("advertiser");
  await login(page, brand.email);
  await expect(page).toHaveURL(/\/advertiser$/);

  await page.goto("/advertiser/campaigns/new");
  await page.locator("#main").getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("At least 5 characters")).toBeVisible();

  await page.getByLabel("Campaign title").fill("E2E Jollof Challenge");
  await page.getByLabel("Category").selectOption("Food");
  await page.getByLabel("Brief for creators").fill("Cook your best jollof on camera and tag us. Keep it fun and under a minute.");
  await page.locator("#main").getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: /TikTok/ }).click();
  await page.locator("#main").getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Estimated reach")).toBeVisible();
  await page.locator("#main").getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Save draft" }).click();

  await expect(page).toHaveURL(/\/advertiser\/campaigns\/[a-f0-9]{24}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "E2E Jollof Challenge" })).toBeVisible();
  await expect(page.getByText("Still to fund")).toBeVisible();
  noErrors();
});

test("anonymous visitors are sent to log in, with a safe return path", async ({ page }) => {
  await page.goto("/wallet");
  await expect(page).toHaveURL(/\/login\?next=%2Fwallet/);
  await page.goto("/login?next=//evil.example");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});
