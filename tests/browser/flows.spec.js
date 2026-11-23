import { test, expect } from "@playwright/test";
async function english(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "English", exact: true }).click();
}
async function profile(page, name) {
  await page.locator(".profile").click();
  await page.locator(".profiles button").filter({ hasText: name }).click();
}
async function scan(page, code) {
  const field = page.locator(".scanbox input");
  await field.fill(code);
  await field.press("Enter");
}
test("restricted scans, persisted drafts, checkout, language and thermal receipt", async ({
  page,
}) => {
  await english(page);
  await profile(page, "Adam Ali");
  await expect(page.locator(".tile")).toHaveCount(6);
  for (let i = 1; i <= 3; i++) {
    await scan(page, "0621000001");
    await expect(page.locator(".step input")).toHaveValue(String(i));
  }
  await scan(page, "0621000025");
  await expect(page.getByRole("alert")).toContainText("assigned categories");
  await expect(page.locator(".step input")).toHaveValue("3");
  await page.reload();
  await expect(page.locator(".step input")).toHaveValue("3");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page).toHaveURL(/\/pos$/);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.locator(".linediscount input").fill("50");
  await page.locator(".linediscount input").press("Tab");
  await expect(page.locator(".cartline")).toContainText("150 EGP");
  await page.getByRole("button", { name: "Payment & checkout" }).click();
  await page.getByRole("button", { name: "Complete sale" }).click();
  await expect(page.locator(".receipt")).toContainText("750 EGP");
  await expect(page.locator(".receipt")).not.toContainText(/profit|cost/i);
  await page.getByRole("button", { name: "طباعة بالعربية" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".receipt")).toBeVisible();
  await expect(page.locator(".sidebar")).toBeHidden();

  const pdf = await page.pdf({
    path: test.info().outputPath("receipt.pdf"),
    width: "80mm",
    height: "180mm",
  });
  expect(pdf.byteLength).toBeGreaterThan(3000);
  await page.emulateMedia({ media: "screen" });
  await page.goto("/reports");
  await expect(page.getByText("Access denied for this profile")).toBeVisible();
});
test("manager issues partial approval and employee executes it once", async ({
  page,
}) => {
  await english(page);
  await profile(page, "Omar Hassan");
  await page.goto("/returns");
  await page.getByPlaceholder("EL-001000").fill("EL-001000");
  await page.getByRole("button", { name: "Find invoice" }).click();
  await page.getByLabel("Scope", { exact: true }).selectOption("selected");
  await page.locator(".listbutton input").first().fill("1");
  await page.getByLabel("Reason", { exact: true }).fill("Physical return");
  await page.getByRole("button", { name: "Issue codes" }).click();
  await expect(page.locator("tbody code")).toBeVisible();
  const code = await page.locator("tbody code").innerText(),
    line = (await page.locator("tbody small[dir=ltr]").innerText())
      .split(" ")
      .at(-1);
  await profile(page, "Adam Ali");
  await page.goto("/returns");
  await expect(page.locator("body")).not.toContainText(code);
  await page.getByPlaceholder("Invoice approval code").fill(code);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await page.getByLabel(/Line code/).fill(line);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm refund" }).click();
  await expect(page.locator(".receipt")).toContainText("300 EGP");
  await page.getByLabel("Close / إغلاق").click();
  await page.getByPlaceholder("Invoice approval code").fill(code);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("used or revoked");
});
test("Arabic dashboard, tablet navigation, owner report export and print", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".todaywelcome")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.setViewportSize({ width: 820, height: 900 });
  await page.locator(".mobilemenu").click();
  await page.locator('.sidebar a[href="/reports"]').click();
  await expect(page.locator(".metrics.four").first()).toBeVisible();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Year", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV", exact: true }).click();
  expect((await download).suggestedFilename()).toContain("Elbhery-orders");
  await page
    .getByRole("button", { name: "Export PDF report", exact: true })
    .click();
  await expect(page.locator(".financialdocument tbody tr")).not.toHaveCount(25);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".financialdocument")).toBeVisible();
  expect(
    (
      await page.pdf({
        path: test.info().outputPath("report.pdf"),
        format: "A4",
      })
    ).byteLength,
  ).toBeGreaterThan(10000);
});
test("each owner route renders; manager restricted routes remain denied", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await english(page);
  for (const path of [
    "pos",
    "catalog",
    "stock",
    "orders",
    "staff",
    "expenses",
    "audit",
    "customers",
    "shifts",
    "invoices",
    "settings",
    "returns",
    "reports",
  ]) {
    await page.goto("/" + path);
    await expect(page.locator(".pagehead")).toBeVisible();
    await expect(page.locator(".denied")).toHaveCount(0);
  }
  await profile(page, "Omar Hassan");
  for (const path of ["reports", "settings", "audit"]) {
    await page.goto("/" + path);
    await expect(page.locator(".denied")).toBeVisible();
  }
  expect(errors).toEqual([]);
});
