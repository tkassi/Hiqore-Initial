import { test, expect } from "@playwright/test"

test.describe("RTL Arabic", () => {
  test("switch to Arabic and verify RTL layout", async ({ page }) => {
    await page.goto("/dashboard?lang=ar")

    // Verify RTL direction
    const dir = await page.evaluate(() => document.documentElement.dir)
    expect(dir).toBe("rtl")

    // Verify sidebar is on the right (in RTL it should still be left because we don't flip sidebar yet)
    // But text should be RTL
    const title = page.locator("h2").first()
    await expect(title).toBeVisible()

    // Screenshot for visual verification
    await page.screenshot({ path: "e2e/screenshots/rtl-dashboard.png", fullPage: true })
  })
})
