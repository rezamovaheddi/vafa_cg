import { test, expect } from "@playwright/test";
import en from "../src/messages/en.json";
import fa from "../src/messages/fa.json";

const errors = new WeakMap<object, string[]>();
test.beforeEach(({ page }) => {
  const issues: string[] = [];
  errors.set(page, issues);
  page.on("pageerror", (error) => issues.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") issues.push(message.text());
  });
  page.on("response", (resp) => {
    if (resp.status() >= 400) issues.push(resp.url());
  });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));
test("matching translations", () => {
  function keys(value: object): string[] {
    return Object.entries(value).flatMap(([k, v]) =>
      typeof v === "object" ? keys(v).map((key) => k + "." + key) : [k],
    );
  }
  expect(keys(en).sort()).toEqual(keys(fa).sort());
});
for (const lang of ["fa", "en"] as const) {
  const t = lang === "en" ? en : fa;
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
    [2560, 1080],
  ]) {
    test(`${lang} renders all pages at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const route of ["", "/about", "/collection"]) {
        const response = await page.goto("/" + lang + route);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          lang === "fa" ? "rtl" : "ltr",
        );
        await expect(page.locator("h1")).toBeInViewport();
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
        if (!route) {
          await expect(page.locator(".hero-frame img")).toHaveCSS(
            "animation-name",
            "none",
          );
          await expect(page.locator("h1")).toHaveCSS("opacity", "1");
          if (height < 576 && width >= 640 && width > height) {
            await expect(page.locator(".ornament")).toBeHidden();
          } else {
            await expect(page.locator(".ornament")).toBeVisible();
            await expect(page.locator(".ornament path").last()).not.toHaveCSS(
              "transform",
              "none",
            );
          }
          const rect = await page.locator("h1").boundingBox();
          expect(rect!.x).toBeGreaterThan(0);
          expect(rect!.x + rect!.width).toBeLessThan(width);
        }
        if (route !== "/about") {
          const products = page.locator(".product-photo img");
          await expect(products).toHaveCount(3);
          expect(
            await products.evaluateAll((images) =>
              images.every((image) => {
                const frame = image.parentElement!.getBoundingClientRect();
                const bounds = image.getBoundingClientRect();
                return bounds.top >= frame.top && bounds.bottom <= frame.bottom;
              }),
            ),
          ).toBe(true);
        }
        await page.locator("footer").scrollIntoViewIfNeeded();
        await expect(page.locator("footer")).toBeVisible();
        await expect
          .poll(() =>
            page
              .locator("main img")
              .evaluateAll((imgs) =>
                imgs.every((el) => (el as HTMLImageElement).naturalWidth > 0),
              ),
          )
          .toBe(true);
      }
    });
  }
  test(`${lang} carousel, scroll and details`, async ({ page }) => {
    await page.goto("/" + lang);
    await expect(page.locator(".hero-frame img")).toHaveCSS(
      "animation-name",
      "breathe",
    );
    await expect(page.locator("h1")).toHaveCSS("opacity", "1");
    await expect(page.locator(".ornament path").last()).not.toHaveCSS(
      "transform",
      "none",
    );
    const next = page.getByRole("button", { name: t.hero.next });
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.hero.collection);
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.hero.craft);
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.brand.latin);
    await page.getByRole("link", { name: t.hero.explore }).click();
    await expect(page.locator("#catalog")).toBeInViewport();
    await expect(page.locator("header")).toHaveAttribute("data-solid", "true");
    await expect(page.locator(".hero-background")).not.toHaveCSS(
      "transform",
      "none",
    );
    const details = page.locator("#catalog button").nth(1);
    await details.click();
    await expect(page.getByRole("dialog")).toContainText(
      t.catalog.onyx.wrapper,
    );
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(details).toBeFocused();
  });
  test(`${lang} desktop navigation and language change`, async ({ page }) => {
    await page.goto("/" + lang);
    const nav = page.locator("header nav");
    await nav.getByText(t.nav.about).click();
    await expect(page.locator("h1")).toHaveText(t.about.title);
    await expect(page.getByRole("link", { name: /@/ })).toHaveAttribute(
      "href",
      /^mailto:/,
    );
    await nav.getByText(t.nav.collection).click();
    await expect(page.locator("h1")).toHaveText(t.collection.title);
    await nav.getByText(t.nav.catalog).click();
    await expect(page.locator("#catalog")).toBeInViewport();
    await nav.getByText(t.nav.home).click();
    await expect(page.locator(".hero")).toBeInViewport();
    await nav.getByText(t.nav.about).click();
    const other = lang === "en" ? "fa" : "en";
    await page.getByRole("combobox").selectOption(other);
    await expect(page).toHaveURL("/" + other + "/about");
    await expect(page.locator("html")).toHaveAttribute("lang", other);
  });
  test(`${lang} mobile navigation and locale preference`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/" + lang);
    const menu = page.getByRole("button", { name: t.nav.menu });
    await menu.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await menu.press("Enter");
    await page.getByRole("dialog").getByText(t.nav.collection).click();
    await expect(page).toHaveURL("/" + lang + "/collection");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await menu.click();
    await page.getByRole("dialog").getByText(t.nav.catalog).click();
    await expect(page.locator("#catalog")).toBeInViewport();
    const other = lang === "fa" ? "en" : "fa";
    await page.getByRole("combobox").selectOption(other);
    await expect(page).toHaveURL("/" + other + "#catalog");
    await expect(page.locator("#catalog")).toBeInViewport();
    await page.goto("/");
    await expect(page).toHaveURL("/" + other);
  });
}
