import { test, expect } from "@playwright/test"

test.describe("Workflow UI", () => {
  test("employee list loads with correct title", async ({ page }) => {
    await page.goto("/rh/salaries?lang=fr")
    await expect(page.getByRole("heading", { name: /gestion des salariés/i })).toBeVisible()
  })
})
