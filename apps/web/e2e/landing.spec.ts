import { test, expect } from "@playwright/test";

test.describe("Landing page", () => {
  test("renders hero section with title and subtitle", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Paste a job description/)).toBeVisible();
    await expect(page.getByText(/Land more interviews/)).toBeVisible();
  });

  test("shows feature cards", async ({ page }) => {
    await page.goto("/");

    const features = [
      "Keyword-aligned bullets",
      "ATS score + fixes",
      "Tone-matched cover letter",
      "Versions per job",
    ];
    for (const title of features) {
      await expect(page.getByText(title)).toBeVisible();
    }
  });

  test("'Try the builder' CTA links to the builder page", async ({ page }) => {
    await page.goto("/");

    const link = page.getByRole("link", { name: /Try the builder/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/builder");
  });

  test("navigates to sign-up via 'Get started' CTA", async ({ page }) => {
    await page.goto("/");

    const link = page.getByRole("link", { name: /Get started/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/sign-up");
    await link.click();
    await page.waitForURL("**/sign-up", { timeout: 10000 });
    await expect(page.getByRole("heading", { name: /Create your account/ })).toBeVisible({ timeout: 10000 });
  });

  test("navigates to sign-in page", async ({ page }) => {
    await page.goto("/");

    const link = page.getByRole("link", { name: /Sign in/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/sign-in");
    await link.click();
    await page.waitForURL("**/sign-in", { timeout: 10000 });
    await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible({ timeout: 10000 });
  });

  test("has a working ThemeToggle button", async ({ page }) => {
    await page.goto("/");

    const themeToggle = page.locator('button[aria-label*="theme" i], button:has(svg)').last();
    await expect(themeToggle).toBeVisible();
  });

  test("footer has current year", async ({ page }) => {
    await page.goto("/");

    const year = new Date().getFullYear();
    await expect(page.getByText(String(year))).toBeVisible();
  });
});
