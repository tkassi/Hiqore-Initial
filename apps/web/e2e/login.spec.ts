import { test, expect } from "@playwright/test"
import { authenticator } from "otplib"

test.describe("Login", () => {
  test("login without MFA (rh1)", async ({ page }) => {
    await page.goto("/login?lang=fr")
    await page.getByLabel(/email/i).fill("rh1@hiqore.com")
    await page.getByLabel(/mot de passe/i).fill("password123")
    await page.getByRole("button", { name: /se connecter/i }).click()
    await page.waitForURL("/dashboard")
    await expect(page.getByRole("heading", { name: /tableau de bord/i })).toBeVisible()
  })

  test("login with MFA (admin)", async ({ page }) => {
    await page.goto("/login?lang=fr")
    await page.getByLabel(/email/i).fill("admin@hiqore.com")
    await page.getByLabel(/mot de passe/i).fill("password123")
    await page.getByRole("button", { name: /se connecter/i }).click()

    // MFA step appears
    await expect(page.getByText(/authentification à deux facteurs/i)).toBeVisible()

    // Generate TOTP code using the known secret
    const code = authenticator.generate("JBSWY3DPEHPK3PXP")

    await page.getByPlaceholder(/000000/i).fill(code)
    await page.getByRole("button", { name: /vérifier/i }).click()

    await page.waitForURL("/dashboard")
    await expect(page.getByRole("heading", { name: /tableau de bord/i })).toBeVisible()
  })
})
