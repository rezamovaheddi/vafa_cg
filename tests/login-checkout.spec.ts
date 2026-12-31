import { expect, test } from "@playwright/test";

test("home login uses the login endpoint and redirects to home", async ({
  page,
}) => {
  let loginPath = "";
  await page.route("**/api/v1/auth/login", async (route) => {
    loginPath = new URL(route.request().url()).pathname;
    await route.fulfill({
      json: { id: 4, name: "QA", email: "qa@example.invalid", phone: "", role: "customer" },
    });
  });
  await page.goto("/fa?next=%2Ffa%2Fcart%3Fstep%3Ddelivery");
  await page.locator("#login input[name=email]").fill("qa@example.invalid");
  await page.locator("#login input[name=password]").fill("practice-password");
  await page.getByRole("button", { name: "ورود", exact: true }).click();
  await expect(page).toHaveURL(/\/fa\/cart\?step=delivery$/);
  expect(loginPath).toBe("/api/v1/auth/login");
});

test("checkout sends guests to account login", async ({ page }) => {
  await page.route("**/api/v1/me", (route) =>
    route.fulfill({ status: 401, json: { error: "unauthorized" } }),
  );
  await page.goto("/fa/products/onyx");
  await page.getByRole("button", { name: /add|افزودن/ }).first().click().catch(()=>{});
  await page.goto("/fa/cart");
  await page.getByRole("button", { name: /ورود برای ادامه خرید/ }).click();
  await expect(page).toHaveURL(/\/account\?next=/);
});
