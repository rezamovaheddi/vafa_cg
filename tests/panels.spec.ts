import { expect, test } from "@playwright/test";

const panels = process.env.PANEL_TEST_URL;

test.describe("Vafa panels over the live API", () => {
  test.skip(!panels, "Run with PANEL_TEST_URL and the Compose services");

  test("customer signs up, sees real account data, and cannot access administration", async ({
    page,
  }) => {
    await page.goto(panels + "/account");
    await page
      .getByRole("button", { name: "حساب ندارید؟ ثبت‌نام کنید" })
      .click();
    await page.locator("input[name=birth_date]").fill("1990-01-01");
    await page.getByLabel("نام و نام خانوادگی").fill("کاربر تست");
    await page
      .getByLabel("ایمیل", { exact: true })
      .fill("browser-" + Date.now() + "@example.test");
    await page.locator("input[name=password]").fill("a-practice-password");
    await page.getByLabel("تکرار رمز عبور").fill("a-practice-password");
    await page.getByRole("button", { name: "ثبت‌نام", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "سلام، کاربر تست" }),
    ).toBeVisible();
    await page.goto(panels + "/admin");
    await expect(
      page.getByRole("heading", { name: "دسترسی مدیریت" }),
    ).toBeVisible();
  });

  test("staff dashboard fits mobile, tablet and desktop", async ({ page }) => {
    await page.goto(panels + "/admin");
    await page
      .getByLabel("ایمیل یا نام کاربری")
      .fill(process.env.ADMIN_USERNAME || "admin");
    await page
      .locator("input[name=password]")
      .fill(process.env.ADMIN_PASSWORD || "admin");
    await page.getByRole("button", { name: "ورود به پنل" }).click();
    await expect(
      page.getByRole("heading", { name: "داشبورد فروشگاه" }),
    ).toBeVisible();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(
        page.locator(width < 980 ? ".vp-bottom" : ".vp-sidebar"),
      ).toBeVisible();
      const overflowing = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      expect(overflowing, `horizontal overflow at ${width}px`).toBe(false);
    }
  });
});

test("the reset form opens from an email fragment", async ({ page }) => {
  await page.goto("/account#reset=invalid");
  await expect(
    page.getByRole("heading", { name: "انتخاب رمز عبور جدید" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "بازگشت به ورود" }).click();
  await expect(page.getByRole("heading", { name: "خوش آمدید" })).toBeVisible();
});
