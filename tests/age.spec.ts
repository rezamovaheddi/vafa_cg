import { test, expect } from "@playwright/test";
test("age refusal persists across routes, tabs and either storage copy", async ({
  page,
  context,
}) => {
  await page.goto("/fa/products/onyx");
  const other = await context.newPage();
  await other.goto("/en/products");
  await expect(page.getByRole("dialog")).toContainText(
    "آیا شما بالای ۱۸ سال هستید؟",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "خیر" }).click();
  await expect(page.getByRole("dialog")).toContainText("با عرض پوزش");
  await expect(other.getByRole("dialog")).toContainText("Sorry");
  await page.evaluate(() => localStorage.removeItem("vafa_age"));
  await page.reload();
  await expect(page.getByRole("dialog")).toContainText("با عرض پوزش");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("vafa_age")))
    .toBe("no");
  await context.clearCookies();
  await page.goto("/en/about");
  await expect(page.getByRole("dialog")).toContainText("Sorry");
  await expect(page.locator("main")).toHaveCount(0);
});
test("age confirmation opens the requested page and persists", async ({
  page,
}) => {
  await page.goto("/fa/products/onyx");
  await page.getByRole("button", { name: "بله" }).click();
  await expect(page.locator(".product-detail")).toBeVisible();
  await page.reload();
  await expect(page.locator(".product-detail")).toBeVisible();
});
