import { expect, test } from "@playwright/test";

test("shop cart, sample receipt and favourites are shared across locales", async ({
  page,
}) => {
  await page.goto("/en/products/onyx");
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.locator(".detail-actions .save-product").click();
  await page.getByRole("link", { name: "View cart" }).click();
  await page.getByRole("button", { name: "Increase Onyx quantity" }).click();
  await page.getByRole("button", { name: "Review order" }).click();
  const review = page.getByRole("dialog", { name: "Review order" });
  await expect(review).toContainText("760,000");
  await review.getByLabel("Recipient name").fill("Test recipient");
  await review.getByLabel("Delivery address").fill("Sample delivery address");
  await review.getByRole("button", { name: "Place sample order" }).click();
  await expect(page).toHaveURL(/view=orders/);
  await page.reload();
  await page.locator(".order-row summary").click();
  await expect(page.locator(".order-detail")).toContainText("Test recipient");
  await page.goto("/fa/account?view=saved");
  await expect(page.locator(".account-product")).toHaveCount(1);
  await expect(page.locator(".account-product")).toContainText("اونیکس");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "فهرست" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "سبد خرید" })
    .click();
  await expect(page.locator("main")).toContainText("سبد خرید شما خالی است");
  await page.goto("/fa/account");
  await expect(page.locator(".account-product")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
