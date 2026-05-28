import { test, expect } from "@playwright/test"

test.describe("Dark Mode", () => {
  test("toggle dark mode and verify class", async ({ page }) => {
    await page.goto("/dashboard?lang=fr")

    // Toggle dark mode (first button matches desktop header)
    await page.locator('button[title*="sombre"]').first().click()

    // Verify dark class on html
    const hasDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    )
    expect(hasDark).toBe(true)

    // Toggle back
    await page.locator('button[title*="clair"]').first().click()

    const hasDarkAfter = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    )
    expect(hasDarkAfter).toBe(false)
  })
})
