import { test, expect } from "@playwright/test";

test.describe("Sign-in page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
  });

  test("renders the form with email and password fields", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
    await expect(page.getByPlaceholder(/you@company.com/)).toBeVisible();
    await expect(page.getByPlaceholder(/Your password/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Sign in/ })).toBeVisible();
  });

  test("shows validation errors when submitted empty", async ({ page }) => {
    await page.getByRole("button", { name: /Sign in/ }).click();

    await expect(page.getByText(/Enter a valid email/)).toBeVisible();
    await expect(page.getByText(/Password is required/)).toBeVisible();
  });

  test("shows email validation error for invalid email", async ({ page }) => {
    const emailInput = page.getByPlaceholder(/you@company.com/);
    await emailInput.click();
    await emailInput.fill("not-an-email");
    await page.getByPlaceholder(/Your password/).click();
    await page.getByPlaceholder(/Your password/).blur();

    await expect(page.getByText(/Enter a valid email/)).toBeVisible();
  });

  test("shows error alert on failed API call", async ({ page }) => {
    await page.route("**/v1/auth/signin", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Invalid email or password" }),
      });
    });

    await page.getByPlaceholder(/you@company.com/).fill("test@example.com");
    await page.getByPlaceholder(/Your password/).fill("wrongpassword");
    await page.getByRole("button", { name: /Sign in/ }).click();

    await expect(page.getByText(/Invalid email or password/)).toBeVisible();
  });

  test("navigates to sign-up page", async ({ page }) => {
    await page.getByRole("link", { name: /Create an account/ }).click();
    await page.waitForURL("/sign-up");
    await expect(page.getByRole("heading", { name: /Create your account/ })).toBeVisible();
  });

  test("trims whitespace from email before submission", async ({ page }) => {
    await page.route("**/v1/auth/signin", async (route) => {
      const body = route.request().postDataJSON();
      expect(body.email).toBe("test@example.com");

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "1", email: "test@example.com" } }),
        headers: { "set-cookie": "session=abc123; Path=/; HttpOnly" },
      });
    });
    await page.route("**/v1/resumes", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      });
    });

    await page.getByPlaceholder(/you@company.com/).fill("  test@example.com  ");
    await page.getByPlaceholder(/Your password/).fill("password123");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await page.waitForURL("/builder");
  });

  test("redirects to builder on successful sign-in", async ({ page }) => {
    await page.route("**/v1/auth/signin", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "1", email: "test@example.com" } }),
        headers: { "set-cookie": "session=abc123; Path=/; HttpOnly" },
      });
    });
    await page.route("**/v1/resumes", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [] }),
      });
    });

    await page.getByPlaceholder(/you@company.com/).fill("test@example.com");
    await page.getByPlaceholder(/Your password/).fill("password123");
    await page.getByRole("button", { name: /Sign in/ }).click();

    await page.waitForURL("/builder");
  });
});
