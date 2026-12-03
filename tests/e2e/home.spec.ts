import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Fails on any WCAG 2.1 A or AA violation on the current page. */
const expectAccessible = async (page: Page) => {
    const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
    expect(violations).toEqual([]);
};

test.describe("the home page", () => {
    test("renders the site's name and description", async ({ page }) => {
        const response = await page.goto("/");
        expect(response?.status()).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page).toHaveTitle(/\S/);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S/);
    });

    test("has no accessibility violations", async ({ page }) => {
        await page.goto("/");
        await expectAccessible(page);
    });

    test("is served with the security headers", async ({ page }) => {
        const response = await page.goto("/");
        const headers = response!.headers();
        expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
        expect(headers["x-content-type-options"]).toBe("nosniff");
        expect(headers["x-frame-options"]).toBe("DENY");
    });
});

test.describe("an unknown page", () => {
    test("answers 404 with the not-found page", async ({ page }) => {
        const response = await page.goto("/this-page-does-not-exist");
        expect(response?.status()).toBe(404);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
        await page.getByRole("link", { name: "Go home" }).click();
        await expect(page).toHaveURL(/\/$/);
    });

    test("has no accessibility violations", async ({ page }) => {
        await page.goto("/this-page-does-not-exist");
        await expectAccessible(page);
    });
});
