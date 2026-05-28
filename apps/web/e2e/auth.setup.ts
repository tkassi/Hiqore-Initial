import { test as setup, expect } from "@playwright/test"

const authFile = "e2e/.auth/storageState.json"

setup("authenticate", async ({ page }) => {
  await page.goto("/login?lang=fr")
  await page.waitForSelector("input#email")
  await page.getByLabel(/email/i).fill("rh1@hiqore.com")
  await page.getByLabel(/mot de passe/i).fill("password123")
  await page.getByRole("button", { name: /se connecter/i }).click()
  await page.waitForURL("/dashboard")
  await expect(page.getByRole("heading", { name: /tableau de bord/i })).toBeVisible()
  await page.context().storageState({ path: authFile })
})
