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
    [1920, 830],
    [2560, 1080],
  ]) {
    test(`${lang} renders all pages at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const route of ["", "/products", "/about", "/collection"]) {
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
          await expect(page.locator(".hero-smoke")).toBeHidden();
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
          const action = await page.locator(".hero-action").boundingBox();
          const controls = await page.locator(".hero-controls").boundingBox();
          expect(action!.y + action!.height).toBeLessThan(controls!.y);
          await expect(page.locator(".catalog-switch a")).toHaveCount(2);
          await expect(page.locator(".shelf-links a")).toHaveCount(4);
          const products = page.locator(".product-photo img");
          await expect(products).toHaveCount(3);
          // Visit the shelves in order so lazy images load even on tall pages.
          await page.locator(".catalog-grid").scrollIntoViewIfNeeded();
          await page.locator(".shelf-banner").scrollIntoViewIfNeeded();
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
  test(`${lang} illustrated catalogue, product history and shelf`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/" + lang);
    const book = page.locator(".field-guide");
    await expect(book).toBeHidden();
    await expect(book.locator("h3")).toHaveText(t.catalog.ivory.name);
    await page.locator(".catalog-grid").scrollIntoViewIfNeeded();
    await page
      .locator(".store-dock")
      .getByRole("link", { name: t.store.book })
      .click();
    await expect(book).toBeInViewport();
    await page.locator(".catalog-switch a").first().click();
    await expect(book).toBeHidden();
    await page
      .locator("footer nav")
      .getByRole("link", { name: t.store.book })
      .click();
    await expect(book).toBeInViewport();
    await book.getByRole("button", { name: t.store.next }).click();
    await expect(book.locator("h3")).toHaveText(t.catalog.onyx.name);
    await page.keyboard.press(lang === "fa" ? "ArrowLeft" : "ArrowRight");
    await expect(book.locator("h3")).toHaveText(t.catalog.garnet.name);
    await book.getByRole("button", { name: t.store.next }).click();
    await expect(book.locator("h3")).toHaveText(t.catalog.ivory.name);
    await book.getByRole("button", { name: t.catalog.onyx.name }).click();
    await book.getByRole("link").click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await page.locator(".product-detail .save-product").click();
    await page.locator("header .brand").click();
    await expect(page.locator(".recent a")).toHaveCount(1);
    await expect(page.locator(".recent a")).toContainText(t.catalog.onyx.name);
    await page.getByRole("button", { name: t.store.clear }).click();
    await expect(page.locator(".recent")).toHaveCount(0);
    await page.getByRole("button", { name: t.store.openSaved }).click();
    await expect(page.getByRole("dialog")).toContainText(t.catalog.onyx.name);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: t.store.openSaved }),
    ).toBeFocused();
  });
  test(`${lang} shop filters, sorting, zoom and product sections`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/" + lang);
    await page.locator(".browse-link").click();
    await expect(page).toHaveURL("/" + lang + "/products");
    const cards = page.locator(".catalog-grid article");
    await expect(cards).toHaveCount(3);
    await page.locator(".result-bar select").selectOption("coarse");
    await expect(cards.first()).toContainText(t.catalog.garnet.name);
    await page
      .getByRole("radio", { name: t.catalog.ivory.leaf, exact: true })
      .check();
    await expect(cards).toHaveCount(2);
    await page.getByRole("radio", { name: t.catalog.garnet.cut }).check();
    await expect(page.locator(".empty-list")).toHaveText(t.shop.empty);
    await page.goBack();
    await expect(cards).toHaveCount(2);
    await page.reload();
    await expect(cards.first()).toContainText(t.catalog.onyx.name);
    await expect(cards).toHaveCount(2);
    await page.getByRole("button", { name: t.shop.clear }).click();
    await expect(page).toHaveURL("/" + lang + "/products");
    await expect(cards).toHaveCount(3);
    await cards.first().locator(".details-link").click();
    await expect(page).toHaveURL("/" + lang + "/products/ivory");
    await page.getByRole("button", { name: t.shop.zoom }).click();
    await expect(page.getByRole("dialog").locator("img")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".zoom-trigger")).toBeFocused();
    await page.locator(".detail-sections nav a").nth(1).click();
    await expect(page.locator("details#design p")).toBeVisible();
    await page.locator("details#design summary").click();
    await expect(page.locator("details#design p")).toBeHidden();
  });
  test(`${lang} filter, preview and save from the storefront`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/" + lang);
    const dialog = page.getByRole("dialog");
    await page.locator(".hotspot").click();
    await expect(dialog).toContainText(t.catalog.onyx.name);
    await page.keyboard.press("Escape");
    const filters = page.getByRole("group", { name: t.catalog.cut });
    const cards = page.locator("#catalog article");
    for (const id of ["ivory", "onyx", "garnet"] as const) {
      const filter = filters.getByRole("button", { name: t.catalog[id].cut });
      await filter.click();
      await expect(filter).toHaveAttribute("aria-pressed", "true");
      await expect(cards).toHaveCount(1);
      await expect(cards).toContainText(t.catalog[id].name);
    }
    await cards.locator(".quick-view").click();
    await expect(dialog).toContainText(t.catalog.garnet.leaf);
    await dialog.locator(".save-product").click();
    await page.keyboard.press("Escape");
    await expect(cards.locator(".quick-view")).toBeFocused();
    await filters.getByRole("button", { name: t.catalog.all }).click();
    await expect(cards).toHaveCount(3);
    await expect(cards.last().locator(".save-product")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await cards.first().locator(".quick-view").click();
    await dialog.getByRole("link", { name: t.catalog.details }).click();
    await expect(page).toHaveURL("/" + lang + "/products/ivory");
  });

  test(`${lang} search by leaf, cut and name on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/" + lang + "/about");
    await page.getByRole("button", { name: t.nav.search }).click();
    const search = page.getByRole("searchbox");
    const dialog = page.getByRole("dialog");
    const results = dialog.getByRole("link");
    await expect(search).toBeFocused();
    await search.fill("xyz");
    await expect(dialog).toContainText(t.nav.noResults);
    await search.fill(t.catalog.ivory.leaf);
    await expect(results).toHaveCount(2);
    await search.fill(t.catalog.garnet.cut);
    await expect(results).toHaveCount(1);
    await expect(results).toContainText(t.catalog.garnet.name);
    await search.fill(lang === "fa" ? "اونيكس" : " ONYX ");
    await results.click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await expect(dialog).toHaveCount(0);
  });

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
    const smoke = page.locator(".hero-smoke");
    const frame = () =>
      smoke.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
    const first = await frame();
    await expect.poll(async () => (await frame()) !== first).toBe(true);
    const next = page.getByRole("button", { name: t.hero.next });
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.hero.collection);
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.hero.craft);
    await next.click();
    await expect(page.locator("h1")).toHaveText(t.brand.name);
    await page.getByRole("link", { name: t.hero.explore }).click();
    await expect(page.locator("#catalog")).toBeInViewport();
    await expect(page.locator("header")).toHaveAttribute(
      "data-scrolled",
      "true",
    );
    await expect(page.locator(".hero-background")).not.toHaveCSS(
      "transform",
      "none",
    );
    await expect(page.locator(".glass-bar")).toHaveCSS("box-shadow", "none");
    await expect(page.locator(".glass-bar")).not.toHaveCSS(
      "backdrop-filter",
      "none",
    );
    const details = page.locator("#catalog .product-link").nth(1);
    await details.click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await expect(page.locator("article dl")).toContainText(t.catalog.onyx.leaf);
    await page.locator(".product-detail .save-product").click();
    await page.reload();
    await expect(page.locator(".product-detail .save-product")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page
      .getByRole("button", { name: t.saved.title, exact: true })
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText(t.catalog.onyx.name);
    await drawer.locator(".save-product").click();
    await expect(drawer).toContainText(t.saved.empty);
    await page.keyboard.press("Escape");
    await expect(page.locator(".saved-toggle")).toBeFocused();
  });
  test(`${lang} product pages, comparison and alternate language`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const id of ["ivory", "onyx", "garnet"] as const) {
      await page.goto("/" + lang + "/collection");
      await page
        .getByRole("link", { name: t.catalog[id].name, exact: true })
        .click();
      await expect(page).toHaveURL("/" + lang + "/products/" + id);
      await expect(page.locator("h1")).toContainText(t.catalog[id].name);
      await expect(page.locator(".product-detail")).toContainText(
        t.catalog[id].cut,
      );
      await expect(page.locator(".product-detail")).toContainText(
        t.catalog.sampleNote,
      );
      await expect(page.locator(".catalog-grid article")).toHaveCount(2);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(375);
      const other = lang === "fa" ? "en" : "fa";
      await page.getByRole("combobox").selectOption(other);
      await expect(page).toHaveURL("/" + other + "/products/" + id);
      await expect(page.locator("html")).toHaveAttribute("lang", other);
    }
  });
  test(`${lang} desktop navigation and language change`, async ({ page }) => {
    await page.goto("/" + lang);
    const nav = page.locator("header nav");
    await nav.getByText(t.nav.about).click();
    await expect(page).toHaveURL("/" + lang + "/about");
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
    await expect(page).toHaveURL("/" + lang + "/about");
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
