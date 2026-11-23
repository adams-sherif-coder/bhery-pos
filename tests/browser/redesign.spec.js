import { test, expect } from "@playwright/test";
async function open(page, route) {
  await page.goto("/");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.goto(route);
}
test("searchable report filters, monthly chart and invoice details stay in sync", async ({
  page,
}) => {
  await open(page, "/reports");
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page.getByLabel("Search all report records").fill("EL-001000");
  await expect(
    page.getByRole("button", { name: "EL-001000", exact: true }),
  ).toBeVisible();
  const category = page.getByRole("combobox", {
    name: "Category",
    exact: true,
  });
  await category.fill("perf");
  await page.getByRole("option", { name: "Perfumes", exact: true }).click();
  await expect(page.locator(".metrics.four").first()).toContainText("900 EGP");
  await category.click();
  await category.fill("wall");
  await page.getByRole("option", { name: "Wallets", exact: true }).click();
  await expect(page.locator(".metrics.four").first()).toContainText("400 EGP");
  await page.getByRole("button", { name: "EL-001000", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Invoice items");
  await expect(page.getByRole("dialog")).toContainText("1,300 EGP");
  await page.getByLabel("Close / إغلاق").click();
  await page
    .getByRole("button", { name: "Export PDF report", exact: true })
    .click();
  await expect(page.locator(".financialdocument")).toContainText(
    "Category · Wallets",
  );
  await expect(page.locator(".financialdocument .appendix")).toHaveCount(9);
});
test("website transfer review and fulfillment update the detail workspace", async ({
  page,
}) => {
  await open(page, "/orders");
  await page.getByLabel("Search website orders").fill("WEB-2401");
  await expect(page.locator(".orderdetail")).toContainText("WEB-2401");
  await page
    .getByRole("button", { name: "Approve proof", exact: true })
    .click();
  await page.locator(".fulfillmentbar .primary").click();
  await page.locator(".fulfillmentbar .primary").click();
  await page.locator(".fulfillmentbar .primary").click();
  await expect(page.locator(".fulfillmentbar")).toHaveCount(0);
  await page.getByRole("button", { name: "Receipt", exact: true }).click();
  await expect(page.locator(".receipt")).toContainText("WEB-2401");
  await expect(page.locator(".receipt")).toContainText("300 EGP");
});
test("mobile RTL and LTR pages contain tables within the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  for (const language of ["ar", "en"]) {
    if (language === "en")
      await page.getByRole("button", { name: "English", exact: true }).click();
    for (const path of [
      "/pos",
      "/reports",
      "/orders",
      "/returns",
      "/catalog",
      "/invoices",
    ]) {
      await page.goto(path);
      await expect(page.locator(".pagehead")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
    }
  }
});
