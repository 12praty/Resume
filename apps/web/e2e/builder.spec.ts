import { test, expect } from "@playwright/test";

test.describe("Builder page", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/v1/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user: { id: "user_1", email: "test@example.com" } }),
      });
    });
    await page.route("**/v1/resumes", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [
            {
              id: "resume_1",
              createdAt: new Date().toISOString(),
              atsScore: 85,
              jobDescription: "Senior Engineer at Tech Co",
            },
          ],
        }),
      });
    });
    await page.goto("/builder");
  });

  test("renders the page header", async ({ page }) => {
    await expect(page.getByText(/Tailoring studio/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Shape this application/ })).toBeVisible();
  });

  test("shows workspace stats with history data", async ({ page }) => {
    await expect(page.getByText(/Saves in history/)).toBeVisible();
    await expect(page.getByText(/85\/100/)).toBeVisible();
  });

  test("shows job description textarea with default value", async ({ page }) => {
    const textarea = page.getByPlaceholder(/Paste the job description/);
    await expect(textarea).toBeVisible();
    const value = await textarea.inputValue();
    expect(value.length).toBeGreaterThan(20);
  });

  test("shows file dropzone", async ({ page }) => {
    await expect(page.getByText(/Drop your resume PDF/)).toBeVisible();
    await expect(page.getByText(/up to 10 MB/)).toBeVisible();
  });

  test("Generate button is disabled without PDF file", async ({ page }) => {
    const generateBtn = page.getByRole("button", { name: /Generate/ });
    await expect(generateBtn).toBeDisabled();
    await expect(page.getByText(/Upload your resume to enable/)).toBeVisible();
  });

  test("shows empty state when no results yet", async ({ page }) => {
    await expect(page.getByText(/No tailored resume yet/)).toBeVisible();
    await expect(page.getByText(/Waiting for input/)).toBeVisible();
  });

  test("shows jd error when job description is too short", async ({ page }) => {
    const textarea = page.getByPlaceholder(/Paste the job description/);
    await textarea.clear();
    await textarea.fill("short");
    await textarea.blur();

    await expect(page.getByText(/At least 20 characters/)).toBeVisible();
  });

  test("Clear inputs button opens reset modal", async ({ page }) => {
    await page.getByRole("button", { name: /Clear inputs/ }).click();
    await expect(page.getByText(/Reset the form/)).toBeVisible();
    await expect(page.getByText(/Saved history is not affected/)).toBeVisible();

    await page.getByRole("button", { name: /Cancel/ }).click();
    await expect(page.getByText(/Reset the form/)).not.toBeVisible();
  });

  test("Generate button shows cooldown timer after generation", async ({ page }) => {
    await page.route("**/v1/builder/generate-pdf", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          resume: {
            summary: "Engineer with 5 years experience in React and Node.",
            bullets: ["Built scalable APIs.", "Led team of 4 engineers."],
            skills: ["React", "Node.js", "TypeScript"],
          },
          coverLetter: "Dear Hiring Manager,\n\nI am excited to apply.",
          ats: {
            score: 78,
            strengths: ["Strong React match"],
            gaps: ["Missing AWS experience"],
            suggestedEdits: ["Add AWS if applicable"],
          },
          originalKeywordScore: 45,
          extractedText: "Experienced engineer with React and Node skills.",
          extractedChars: 52,
        }),
      });
    });

    const fileChooserPromise = page.waitForEvent("filechooser");
    await page.getByText(/Drop your resume PDF/).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: "resume.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 mock pdf content"),
    });

    const generateBtn = page.getByRole("button", { name: /Generate/ });
    await expect(generateBtn).toBeEnabled();
    await generateBtn.click();

    await expect(page.getByText(/Wait 5s/)).toBeVisible({ timeout: 15000 });
  });
});
