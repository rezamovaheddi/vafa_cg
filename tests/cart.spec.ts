import { test, expect } from "@playwright/test";
import { blank, postalDigits, validate } from "../src/features/cart/delivery";
import fa from "../src/messages/fa.json";
import en from "../src/messages/en.json";

test("Solar Hijri leap day, eighteenth birthday and postal digits", () => {
  const today = { year: 1404, month: 7, day: 12 };
  const data = { ...blank, year: "1386", month: "7", day: "12" };
  expect(validate(data, today).day).toBeNull();
  expect(validate({ ...data, day: "13" }, today).day).toBe("ageError");
  expect(validate({ ...data, day: "31" }, today).day).toBe("birthError");
  expect(
    validate({ ...data, year: "1379", month: "12", day: "30" }, today).day,
  ).toBeNull();
  expect(
    validate({ ...data, year: "1380", month: "12", day: "30" }, today).day,
  ).toBe("birthError");
  expect(postalDigits("۰۱۲۳۴-٥٦٧89")).toBe("0123456789");
});

for (const lang of ["fa", "en"] as const) {
  const faMode = lang === "fa";
  const { age, cart: t } = faMode ? fa : en;
  test(
    lang +
      " adds Siah, validates the address, reviews and completes demo checkout",
    async ({ page }) => {
      const issues: string[] = [];
      page.on("pageerror", (error) => issues.push(error.message));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: faMode ? 390 : 1280, height: 844 });
      await page.goto("/" + lang + "/products/onyx");
      await page.getByRole("button", { name: age.yes, exact: true }).click();
      await page.getByRole("button", { name: t.add }).click();
      await expect(page).toHaveURL("/" + lang + "/cart");
      await page.locator(".quantity button").first().click();
      await page.reload();
      await expect(page.locator("output")).toHaveText(faMode ? "۲" : "2");
      await page.locator(".quantity button").last().click();
      const next = page.locator(".pay-button");
      await next.click();
      await expect(next).toHaveText(t.toReview);
      await next.click();
      await expect(page.locator("#name")).toBeFocused();
      await page.fill("#name", faMode ? "مریم احمدی" : "Maryam Ahmadi");
      await page.selectOption("#year", "1400");
      await page.selectOption("#month", "7");
      await page.selectOption("#day", "31");
      await expect(page.getByText(t.birthError)).toBeVisible();
      await page.selectOption("#day", "14");
      await expect(page.getByText(t.ageError)).toBeVisible();
      await page.selectOption("#year", "1375");
      await page.selectOption("#province", faMode ? "تهران" : "Tehran");
      await page.fill("#city", faMode ? "تهران" : "Tehran");
      await page.fill(
        "#street",
        faMode ? "خیابان بهار، کوچه نسترن" : "Bahar Street, Nastaran Alley",
      );
      await page.fill("#building", "8");
      await page.fill("#code", "123456789");
      await next.click();
      await expect(page.getByText(t.codeError)).toBeVisible();
      await expect(page.locator("#code")).toBeFocused();
      await page.fill("#code", faMode ? "۰۱۲۳۴۵۶۷۸۹" : "0123456789");
      await page.getByRole("radio", { name: new RegExp(t.express) }).check();
      await expect(page.locator(".payable dd")).toContainText(
        faMode ? "۵۱۹٬۰۰۰" : "519,000",
      );
      await next.click();
      await expect(page.locator(".address-review")).toContainText(
        faMode ? "۰۱۲۳۴۵۶۷۸۹" : "0123456789",
      );
      await page.getByRole("button", { name: t.edit, exact: true }).click();
      await expect(page.locator("#building")).toHaveValue("8");
      await page.fill("#unit", "3");
      await next.click();
      await expect(page.locator(".address-review")).toContainText(
        t.unit + " 3",
      );
      await expect(next).toHaveText(t.submit);
      expect(await page.evaluate(() => localStorage.getItem("vafa.cart"))).toBe(
        '{"onyx":1}',
      );
      await next.click();
      await expect(
        page.getByRole("heading", { name: t.completed }),
      ).toBeVisible();
      await expect(page.locator(".end-panel")).toContainText(
        faMode ? "۵۱۹٬۰۰۰" : "519,000",
      );
      await page.reload();
      await expect(page.getByText(t.empty)).toBeVisible();
      expect(issues).toEqual([]);
    },
  );
}

test("cart from quick view, narrow layouts and removing the last product", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fa");
  await page.getByRole("button", { name: fa.age.yes }).click();
  await page.locator(".quick-view").first().click();
  await page.getByRole("button", { name: fa.cart.add }).click();
  await page.locator(".pay-button").click();
  await expect(page.locator("#street")).toBeVisible();
  for (const width of [320, 375, 768, 844, 1024, 1130, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.goBack();
  await page.locator(".quantity button").last().click();
  await expect(page.getByText(fa.cart.empty)).toBeVisible();
});
