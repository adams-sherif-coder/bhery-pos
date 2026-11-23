import { test, expect } from "@playwright/test";
test("owner edits Adam’s assignments, held draft is revalidated on resume", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English", exact: true }).click();
  async function person(name) {
    await page.locator(".profile").click();
    await page.locator(".profiles button").filter({ hasText: name }).click();
  }
  async function walletAssignment(grant) {
    await page.goto("/staff");
    await page
      .locator("tbody tr")
      .filter({ hasText: "Adam Ali" })
      .getByRole("button", { name: "Edit" })
      .click();
    const box = page.getByLabel("Wallets", { exact: true });
    await box.setChecked(grant);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.locator("dialog")).toHaveCount(0);
  }
  async function scan(code) {
    const box = page.locator(".scanbox input");
    await box.fill(code);
    await box.press("Enter");
  }
  await walletAssignment(true);
  await person("Adam Ali");
  await scan("0621000025");
  await expect(page.locator(".cartline")).toContainText("The Fold");
  await scan("0621000013");
  await expect(page.getByRole("alert")).toContainText("assigned categories");
  await page.getByRole("button", { name: "Hold invoice", exact: true }).click();
  await page.getByLabel("Draft name").fill("Wallet draft");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await person("Mariam Elbhery");
  await walletAssignment(false);
  await person("Adam Ali");
  await page.reload();
  await page.locator(".cart .sectiontitle button").click();
  await page.getByRole("button", { name: /Wallet draft/ }).click();
  await expect(page.locator(".cartline .error")).toContainText(
    "assigned categories",
  );
  await page.getByRole("button", { name: "Payment & checkout" }).click();
  await page.getByRole("button", { name: "Complete sale" }).click();
  await expect(page.locator("dialog .dialogmsg")).toContainText(
    "assigned categories",
  );
  await expect(page.locator(".receipt")).toHaveCount(0);
  await page.getByLabel("Close / إغلاق").click();
  await page.locator(".cartline .icon").click();
  await expect(page.locator(".cartline")).toHaveCount(0);
});
