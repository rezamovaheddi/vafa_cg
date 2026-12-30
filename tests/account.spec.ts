import { expect, test } from "@playwright/test";

test("the localized demo dashboard has a separate practice cart", async ({
  page,
}) => {
  await page.goto("/en/account");
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await page.getByRole("button", { name: /add onyx to cart/i }).click();
  await page.goto("/en/account?view=cart");
  await expect(page.getByRole("button", { name: "Increase Onyx quantity" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Increase Onyx quantity" })).toBeVisible();
});
