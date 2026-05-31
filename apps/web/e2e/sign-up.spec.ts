import { test, expect } from "@playwright/test";

test.describe("Sign-up page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-up");
  });

  test("renders the form with email, password, confirm password, and consent checkbox", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /Create your account/ })).toBeVisible();
    await expect(page.getByPlaceholder(/you@company.com/)).toBeVisible();
    await expect(page.getByPlaceholder(/At least 8 characters/)).toBeVisible();
    await expect(page.getByPlaceholder(/Re-enter your password/)).toBeVisible();
    await expect(page.getByRole("checkbox")).toBeVisible();
    await expect(page.getByRole("button", { name: /Create account/ })).toBeVisible();
  });

  test("Create account button is disabled until checkbox is checked", async ({ page }) => {
    const submitBtn = page.getByRole("button", { name: /Create account/ });
    await expect(submitBtn).toBeDisabled();

    await page.getByPlaceholder(/you@company.com/).fill("test@example.com");
    await page.getByPlaceholder(/At least 8 characters/).fill("password123");
    await page.getByPlaceholder(/Re-enter your password/).fill("password123");
    await expect(submitBtn).toBeDisabled();

    await page.getByRole("checkbox").check();
    await expect(submitBtn).toBeEnabled();
  });

  test("shows validation errors when submitted empty", async ({ page }) => {
    await expect(page.getByRole("button", { name: /Create account/ })).toBeDisabled();
    await page.getByRole("checkbox").check();
    await expect(page.getByRole("button", { name: /Create account/ })).toBeEnabled();
    await page.getByRole("button", { name: /Create account/ }).click();

    await expect(page.getByText(/Enter a valid email/)).toBeVisible();
    await expect(page.getByText(/Use at least 8 characters/)).toBeVisible();
  });

  test("shows email validation error for invalid email", async ({ page }) => {
    const emailInput = page.getByPlaceholder(/you@company.com/);
    await emailInput.fill("bad-email");
    await emailInput.blur();

    await expect(page.getByText(/Enter a valid email/)).toBeVisible();
  });

  test("shows confirm-password error when passwords do not match", async ({ page }) => {
    await page.getByPlaceholder(/At least 8 characters/).fill("password123");
    await page.getByPlaceholder(/Re-enter your password/).fill("different");
    await page.getByPlaceholder(/Re-enter your password/).blur();

    await expect(page.getByText(/Passwords do not match/)).toBeVisible();
  });

  test("shows password strength indicator", async ({ page }) => {
    const passwordInput = page.getByPlaceholder(/At least 8 characters/);

    await passwordInput.fill("weak");
    await expect(page.getByText(/Weak|Fair|Strong/)).toBeVisible();

    await passwordInput.fill("StrongP@ss1");
    await expect(page.getByText(/Strong/)).toBeVisible();
  });

  test("shows error alert on failed sign-up", async ({ page }) => {
    await page.route("**/v1/auth/signup", async (route) => {
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ error: "Email already in use" }),
      });
    });

    await page.getByRole("checkbox").check();
    await page.getByPlaceholder(/you@company.com/).fill("existing@example.com");
    await page.getByPlaceholder(/At least 8 characters/).fill("password123");
    await page.getByPlaceholder(/Re-enter your password/).fill("password123");
    await page.getByRole("button", { name: /Create account/ }).click();

    await expect(page.getByText(/Email already in use/)).toBeVisible();
  });

  test("redirects to builder on successful sign-up", async ({ page }) => {
    await page.route("**/v1/auth/signup", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "1", email: "new@example.com" } }),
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

    await page.getByRole("checkbox").check();
    await page.getByPlaceholder(/you@company.com/).fill("new@example.com");
    await page.getByPlaceholder(/At least 8 characters/).fill("password123");
    await page.getByPlaceholder(/Re-enter your password/).fill("password123");
    await page.getByRole("button", { name: /Create account/ }).click();

    await page.waitForURL("/builder");
  });

  test("trims whitespace from email before submission", async ({ page }) => {
    await page.route("**/v1/auth/signup", async (route) => {
      const body = route.request().postDataJSON();
      expect(body.email).toBe("trimmed@example.com");

      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "1", email: "trimmed@example.com" } }),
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

    await page.getByRole("checkbox").check();
    await page.getByPlaceholder(/you@company.com/).fill("  trimmed@example.com  ");
    await page.getByPlaceholder(/At least 8 characters/).fill("password123");
    await page.getByPlaceholder(/Re-enter your password/).fill("password123");
    await page.getByRole("button", { name: /Create account/ }).click();
    await page.waitForURL("/builder");
  });

  test("navigates to sign-in page", async ({ page }) => {
    await page.getByRole("link", { name: /Sign in/ }).click();
    await page.waitForURL("/sign-in");
    await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  });
});
