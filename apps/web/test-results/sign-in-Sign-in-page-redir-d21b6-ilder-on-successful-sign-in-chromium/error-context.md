# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sign-in.spec.ts >> Sign-in page >> redirects to builder on successful sign-in
- Location: e2e/sign-in.spec.ts:80:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByPlaceholder(/you@company.com/)

```

# Page snapshot

```yaml
- generic:
  - generic [active]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e5]:
          - navigation [ref=e6]:
            - button "previous" [disabled] [ref=e7]:
              - img "previous" [ref=e8]
            - generic [ref=e10]:
              - generic [ref=e11]: 1/
              - text: "1"
            - button "next" [disabled] [ref=e12]:
              - img "next" [ref=e13]
          - img
        - generic [ref=e15]:
          - link "Next.js 16.2.4 (stale) Webpack" [ref=e16] [cursor=pointer]:
            - /url: https://nextjs.org/docs/messages/version-staleness
            - img [ref=e17]
            - generic "There is a newer version (16.2.6) available, upgrade recommended!" [ref=e19]: Next.js 16.2.4 (stale)
            - generic [ref=e20]: Webpack
          - img
      - generic [ref=e21]:
        - dialog "Runtime SyntaxError" [ref=e22]:
          - generic [ref=e25]:
            - generic [ref=e26]:
              - generic [ref=e27]:
                - generic [ref=e29]: Runtime SyntaxError
                - generic [ref=e30]:
                  - button "Copy Error Info" [ref=e31] [cursor=pointer]:
                    - img [ref=e32]
                  - button "No related documentation found" [disabled] [ref=e34]:
                    - img [ref=e35]
                  - button "Attach Node.js inspector" [ref=e37] [cursor=pointer]:
                    - img [ref=e38]
              - generic [ref=e47]: Unexpected end of JSON input
            - generic [ref=e49]:
              - generic [ref=e50]:
                - paragraph [ref=e51]:
                  - text: Call Stack
                  - generic [ref=e52]: "20"
                - button "Show 19 ignore-listed frame(s)" [ref=e53] [cursor=pointer]:
                  - text: Show 19 ignore-listed frame(s)
                  - img [ref=e54]
              - generic [ref=e56]:
                - generic [ref=e57]: JSON.parse
                - text: <anonymous>
          - generic [ref=e58]: "1"
          - generic [ref=e59]: "2"
        - contentinfo [ref=e60]:
          - region "Error feedback" [ref=e61]:
            - paragraph [ref=e62]:
              - link "Was this helpful?" [ref=e63] [cursor=pointer]:
                - /url: https://nextjs.org/telemetry#error-feedback
            - button "Mark as helpful" [ref=e64] [cursor=pointer]:
              - img [ref=e65]
            - button "Mark as not helpful" [ref=e68] [cursor=pointer]:
              - img [ref=e69]
    - generic [ref=e75] [cursor=pointer]:
      - button "Open Next.js Dev Tools" [ref=e76]:
        - img [ref=e77]
      - generic [ref=e80]:
        - button "Open issues overlay" [ref=e81]:
          - generic [ref=e82]:
            - generic [ref=e83]: "0"
            - generic [ref=e84]: "1"
          - generic [ref=e85]: Issue
        - button "Collapse issues badge" [ref=e86]:
          - img [ref=e87]
  - alert [ref=e89]
```

# Test source

```ts
  1   | import { test, expect } from "@playwright/test";
  2   | 
  3   | test.describe("Sign-in page", () => {
  4   |   test.beforeEach(async ({ page }) => {
  5   |     await page.goto("/sign-in");
  6   |   });
  7   | 
  8   |   test("renders the form with email and password fields", async ({ page }) => {
  9   |     await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  10  |     await expect(page.getByPlaceholder(/you@company.com/)).toBeVisible();
  11  |     await expect(page.getByPlaceholder(/Your password/)).toBeVisible();
  12  |     await expect(page.getByRole("button", { name: /Sign in/ })).toBeVisible();
  13  |   });
  14  | 
  15  |   test("shows validation errors when submitted empty", async ({ page }) => {
  16  |     await page.getByRole("button", { name: /Sign in/ }).click();
  17  | 
  18  |     await expect(page.getByText(/Enter a valid email/)).toBeVisible();
  19  |     await expect(page.getByText(/Password is required/)).toBeVisible();
  20  |   });
  21  | 
  22  |   test("shows email validation error for invalid email", async ({ page }) => {
  23  |     const emailInput = page.getByPlaceholder(/you@company.com/);
  24  |     await emailInput.click();
  25  |     await emailInput.fill("not-an-email");
  26  |     await page.getByPlaceholder(/Your password/).click();
  27  |     await page.getByPlaceholder(/Your password/).blur();
  28  | 
  29  |     await expect(page.getByText(/Enter a valid email/)).toBeVisible();
  30  |   });
  31  | 
  32  |   test("shows error alert on failed API call", async ({ page }) => {
  33  |     await page.route("**/v1/auth/signin", async (route) => {
  34  |       await route.fulfill({
  35  |         status: 401,
  36  |         contentType: "application/json",
  37  |         body: JSON.stringify({ error: "Invalid email or password" }),
  38  |       });
  39  |     });
  40  | 
  41  |     await page.getByPlaceholder(/you@company.com/).fill("test@example.com");
  42  |     await page.getByPlaceholder(/Your password/).fill("wrongpassword");
  43  |     await page.getByRole("button", { name: /Sign in/ }).click();
  44  | 
  45  |     await expect(page.getByText(/Invalid email or password/)).toBeVisible();
  46  |   });
  47  | 
  48  |   test("navigates to sign-up page", async ({ page }) => {
  49  |     await page.getByRole("link", { name: /Create an account/ }).click();
  50  |     await page.waitForURL("/sign-up");
  51  |     await expect(page.getByRole("heading", { name: /Create your account/ })).toBeVisible();
  52  |   });
  53  | 
  54  |   test("trims whitespace from email before submission", async ({ page }) => {
  55  |     await page.route("**/v1/auth/signin", async (route) => {
  56  |       const body = route.request().postDataJSON();
  57  |       expect(body.email).toBe("test@example.com");
  58  | 
  59  |       await route.fulfill({
  60  |         status: 200,
  61  |         contentType: "application/json",
  62  |         body: JSON.stringify({ user: { id: "1", email: "test@example.com" } }),
  63  |         headers: { "set-cookie": "session=abc123; Path=/; HttpOnly" },
  64  |       });
  65  |     });
  66  |     await page.route("**/v1/resumes", async (route) => {
  67  |       await route.fulfill({
  68  |         status: 200,
  69  |         contentType: "application/json",
  70  |         body: JSON.stringify({ items: [] }),
  71  |       });
  72  |     });
  73  | 
  74  |     await page.getByPlaceholder(/you@company.com/).fill("  test@example.com  ");
  75  |     await page.getByPlaceholder(/Your password/).fill("password123");
  76  |     await page.getByRole("button", { name: /Sign in/ }).click();
  77  |     await page.waitForURL("/builder");
  78  |   });
  79  | 
  80  |   test("redirects to builder on successful sign-in", async ({ page }) => {
  81  |     await page.route("**/v1/auth/signin", async (route) => {
  82  |       await route.fulfill({
  83  |         status: 200,
  84  |         contentType: "application/json",
  85  |         body: JSON.stringify({ user: { id: "1", email: "test@example.com" } }),
  86  |         headers: { "set-cookie": "session=abc123; Path=/; HttpOnly" },
  87  |       });
  88  |     });
  89  |     await page.route("**/v1/resumes", async (route) => {
  90  |       await route.fulfill({
  91  |         status: 200,
  92  |         contentType: "application/json",
  93  |         body: JSON.stringify({ items: [] }),
  94  |       });
  95  |     });
  96  | 
> 97  |     await page.getByPlaceholder(/you@company.com/).fill("test@example.com");
      |                                                    ^ Error: locator.fill: Test timeout of 30000ms exceeded.
  98  |     await page.getByPlaceholder(/Your password/).fill("password123");
  99  |     await page.getByRole("button", { name: /Sign in/ }).click();
  100 | 
  101 |     await page.waitForURL("/builder");
  102 |   });
  103 | });
  104 | 
```