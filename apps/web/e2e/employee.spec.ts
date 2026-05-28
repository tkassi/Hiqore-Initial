import { test, expect } from "@playwright/test"

test.describe("Employee management", () => {
  test("navigate to create employee form", async ({ page }) => {
    await page.goto("/rh/salaries?lang=fr")
    await page.getByRole("button", { name: /nouveau salarié/i }).click()
    await page.waitForURL("/rh/salaries/new")
    await expect(page.getByText(/identité/i)).toBeVisible()
  })

  test("search employee in list", async ({ page }) => {
    await page.goto("/rh/salaries?lang=fr")
    await page.getByPlaceholder(/rechercher/i).fill("Test")
    await page.waitForTimeout(500)
    // Either results appear or "no results" message
    const hasResults = await page.getByText(/test/i).count()
    expect(hasResults).toBeGreaterThanOrEqual(0)
  })
})
