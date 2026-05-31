import { test, expect } from "@playwright/test";

test.describe("404 page", () => {
  test("renders custom not-found page", async ({ page }) => {
    await page.goto("/nonexistent-page", { waitUntil: "networkidle" });

    await expect(page.getByText("404")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Page not found/ })).toBeVisible();

    await expect(page.getByRole("link", { name: /Go home/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Open builder/ })).toBeVisible();
  });

  test("navigates to home from 404 page", async ({ page }) => {
    await page.goto("/nonexistent-page", { waitUntil: "networkidle" });

    await page.getByRole("link", { name: /Go home/ }).click();
    await page.waitForURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("navigates to builder from 404 page", async ({ page }) => {
    await page.route("**/v1/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "1", email: "test@example.com" } }),
      });
    });
    await page.route("**/v1/resumes", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      });
    });
    await page.goto("/nonexistent-page", { waitUntil: "networkidle" });

    await page.getByRole("link", { name: /Open builder/ }).click();
    await page.waitForURL("/builder");
  });
});
