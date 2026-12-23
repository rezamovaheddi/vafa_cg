import { test, expect } from "@playwright/test";
import en from "../src/messages/en.json";
import fa from "../src/messages/fa.json";

const errors = new WeakMap<object, string[]>();
test.beforeEach(async ({ page }) => {
  await page.context().addInitScript(() => {
    localStorage.setItem("vafa_age", "yes");
  });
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
        if (route === "/products") {
          await expect(
            page.getByRole("heading", { name: t.shop.selection, level: 1 }),
          ).toHaveCount(1);
          await expect(page.locator(".category-chips")).toBeInViewport();
        } else {
          await expect(page.locator("h1")).toBeInViewport();
        }
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
        if (route === "/products") {
          const cards = page.locator(".catalog-grid article");
          const [first, second] = await cards.evaluateAll((items) =>
            items.slice(0, 2).map((card) => {
              const { x, y } = card.getBoundingClientRect();
              return { x, y };
            }),
          );
          expect(first.y).toBe(second.y);
          expect(first.x).not.toBe(second.x);

          const dock = page.getByRole("navigation", {
            name: t.store.shortcuts,
          });
          await expect(dock).toHaveCSS("position", "fixed");
          await expect(page.locator(".site-header")).toHaveCount(0);
          await expect(dock.locator(":scope > .icon-button")).toHaveCount(4);
          await expect(
            dock.getByRole("link", { name: t.nav.home }),
          ).toHaveAttribute("href", "/" + lang);
          await expect(
            dock.getByRole("link", { name: t.cart.bag }),
          ).toHaveAttribute("href", "/" + lang + "/cart");
          const chips = await page
            .locator(".category-chips label")
            .evaluateAll((labels) =>
              labels.map((label) => {
                const { top, width, height } = label.getBoundingClientRect();
                return [
                  top,
                  Math.round(width),
                  height,
                  getComputedStyle(label).borderWidth,
                  label.scrollWidth - label.clientWidth,
                ];
              }),
            );
          expect(chips).toHaveLength(5);
          for (const [top, chipWidth, chipHeight, border, overflow] of chips) {
            expect([top, chipWidth, chipHeight]).toEqual(chips[0].slice(0, 3));
            expect(border).toBe("0px");
            expect(overflow).toBe(0);
          }
          const bounds = await dock.evaluate((nav) => {
            const { left, right, bottom } = nav.getBoundingClientRect();
            return { left, right, bottom };
          });
          expect(bounds.left).toBeGreaterThan(0);
          expect(bounds.right).toBeLessThan(width);
          expect(bounds.bottom).toBeLessThan(height);
        }
        if (!route) {
          await expect(page.locator(".hero-banner img")).toBeVisible();
          await expect(page.locator(".hero-banner h1")).toHaveText(
            t.brand.name,
          );
          await expect(page.locator(".hero-banner a[dir]")).toHaveAttribute(
            "href",
            "tel:09305485308",
          );
          await expect(page.locator(".farm-cta a").last()).toHaveAttribute(
            "href",
            "https://wa.me/989305485308",
          );
          await expect(page.locator(".product-photo img")).toHaveCount(11);
          await expect(page.locator(".card-bottom .trial").first()).toHaveText(
            t.cart.sample,
          );
        }
        for (const img of await page.locator("main img").all()) {
          await img.scrollIntoViewIfNeeded();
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
  test(`${lang} catalog menu, search, personal drawer and basket`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/" + lang + "/products");
    const dock = page.getByRole("navigation", { name: t.store.shortcuts });
    const dialog = page.getByRole("dialog");
    await page.getByRole("button", { name: t.nav.menu }).click();
    await expect(
      dialog.getByRole("link", { name: t.shop.shop }),
    ).toHaveAttribute("aria-current", "location");
    await page.keyboard.press("Escape");
    await page.locator(".listing .save-product").first().click();
    await dock.getByRole("button", { name: t.store.personal }).click();
    await expect(dialog).toContainText(t.catalog.ivory.name);
    await expect(dialog.getByRole("combobox")).toHaveValue(lang);
    await page.keyboard.press("Escape");
    await dock.getByRole("button", { name: t.nav.search }).click();
    await dialog.getByRole("searchbox").fill(t.catalog.onyx.name);
    await dialog.getByRole("link").click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await page.getByRole("button", { name: t.cart.add }).click();
    await expect(page).toHaveURL("/" + lang + "/cart");
    await page.goto("/" + lang + "/products");
    await dock.getByRole("button", { name: t.store.personal }).click();
    await expect(dialog.locator(".recent")).toContainText(t.catalog.onyx.name);
    await page.keyboard.press("Escape");
    await expect(dock.locator(".cart-link span")).toHaveText(
      lang === "fa" ? "۱" : "1",
    );
    await dock.locator(".cart-link").click();
    await expect(page).toHaveURL("/" + lang + "/cart");
    await expect(page.locator(".bag-lines")).toContainText(t.catalog.onyx.name);
  });
  test(`${lang} recent products and favourites`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/" + lang + "#guide");
    await expect(
      page.locator('.field-guide, .catalog-switch, a[href*="#guide"]'),
    ).toHaveCount(0);
    await expect(page.locator("#catalog article")).toHaveCount(3);
    await page.locator("#catalog .product-link").nth(1).click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await page.locator(".product-detail .save-product").click();
    await page.locator("header .brand").click();
    await expect(page.locator(".recent a")).toHaveCount(1);
    await expect(page.locator(".recent a")).toContainText(t.catalog.onyx.name);
    await page.getByRole("button", { name: t.store.clear }).click();
    await expect(page.locator(".recent")).toHaveCount(0);
    await page
      .getByRole("button", { name: t.saved.title, exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText(t.catalog.onyx.name);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: t.saved.title, exact: true }),
    ).toBeFocused();
  });
  test(`${lang} category links, sorting and gallery`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/" + lang);
    await page.locator(".browse-link").click();
    const cards = page.locator(".catalog-grid article");
    await expect(cards).toHaveCount(11);
    await page.locator(".result-bar select").selectOption("cheap");
    await expect(cards.first()).toContainText(t.catalog.classic.name);
    await page
      .getByRole("radio", { name: t.catalog.categories.filters, exact: true })
      .check();
    await expect(cards).toHaveCount(2);
    await page.reload();
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText(t.catalog.regular.name);
    await page.getByRole("button", { name: t.shop.clear }).click();
    await expect(page).toHaveURL("/" + lang + "/products");
    await expect(cards).toHaveCount(11);
    await cards.first().locator(".product-link").click();
    await expect(page).toHaveURL("/" + lang + "/products/ivory");
    await page.locator(".thumbnails button").nth(1).click();
    await page.getByRole("button", { name: t.shop.zoom }).click();
    await expect(page.getByRole("dialog").locator("img")).toHaveAttribute(
      "src",
      /sepid-angle/,
    );
    await page.keyboard.press("Escape");
    await expect(page.locator(".zoom-trigger")).toBeFocused();
  });
  test(`${lang} product card opens a borderless gallery and adds the selected quantity`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/" + lang + "/products");
    const card = page.locator(".product-card").nth(1);
    await expect(card).toHaveCSS("border-width", "0px");
    await card.locator(".money").click({ force: true });
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await expect(page.locator(".zoom-trigger")).toHaveCSS(
      "border-width",
      "0px",
    );
    const quantity = page.locator(".product-detail .quantity");
    await expect(quantity.getByRole("button").first()).toBeDisabled();
    await quantity.getByRole("button").last().click();
    await expect(page.locator(".buy-row .money bdi")).toHaveText(
      lang === "fa" ? "۸۴۰٬۰۰۰" : "840,000",
    );
    const add = page.getByRole("button", { name: t.cart.add });
    await expect(add).toHaveCSS("background-color", "rgb(0, 0, 0)");
    const icon = add.locator(".basket-icon");
    await expect(icon).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(icon.locator("svg")).toHaveCSS("color", "rgb(0, 0, 0)");
    expect((await icon.boundingBox())!.x).toBeGreaterThan(
      (await add.getByText(t.cart.add).boundingBox())!.x,
    );
    await add.click();
    await expect(page).toHaveURL("/" + lang + "/cart");
    await expect(page.locator(".bag-lines output")).toHaveText(
      lang === "fa" ? "۲" : "2",
    );
  });
  test(`${lang} quick view and favourites`, async ({ page }) => {
    await page.goto("/" + lang);
    const dialog = page.getByRole("dialog");
    const cards = page.locator("#catalog article");
    await cards.last().locator(".quick-view").click();
    await expect(dialog).toContainText(t.catalog.garnet.name);
    await dialog.locator(".save-product").click();
    await page.keyboard.press("Escape");
    await expect(cards.last().locator(".quick-view")).toBeFocused();
    await expect(cards.last().locator(".save-product")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await cards.first().locator(".quick-view").click();
    await dialog.getByRole("link", { name: t.catalog.details }).click();
    await expect(page).toHaveURL("/" + lang + "/products/ivory");
  });
  test(`${lang} search by category and name on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/" + lang + "/about");
    await page.getByRole("button", { name: t.nav.search }).click();
    const search = page.getByRole("searchbox");
    const dialog = page.getByRole("dialog");
    const results = dialog.getByRole("link");
    await expect(search).toBeFocused();
    await search.fill("xyz");
    await expect(dialog).toContainText(t.nav.noResults);
    await search.fill(t.catalog.categories.papers);
    await expect(results).toHaveCount(4);
    await search.fill(lang === "fa" ? "سياه" : " SIAH ");
    await results.click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await expect(dialog).toHaveCount(0);
  });
  test(`${lang} product links and saved items across reload`, async ({
    page,
  }) => {
    await page.goto("/" + lang);
    await page.locator("#catalog .product-link").nth(1).click();
    await expect(page).toHaveURL("/" + lang + "/products/onyx");
    await expect(page.locator("article dl")).toContainText(t.catalog.onyx.pack);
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
        t.catalog[id].pack,
      );
      await expect(page.locator(".product-detail")).toContainText(
        t.catalog.sampleNote,
      );
      await expect(page.locator(".catalog-grid article")).toHaveCount(3);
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
