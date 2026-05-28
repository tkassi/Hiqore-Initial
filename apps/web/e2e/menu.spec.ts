import { test, expect } from "@playwright/test"

test.describe("Menu Navigation Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard")
    await page.waitForLoadState("networkidle")
  })

  test("should expand and collapse menu sections", async ({ page }) => {
    // Check RH section is initially visible
    await expect(page.getByRole("button", { name: "Liste des salariés" })).toBeVisible()

    // Click on RH parent button to collapse it
    await page.getByRole("button", { name: /^RH$/ }).click()
    await expect(page.getByRole("button", { name: "Liste des salariés" })).not.toBeVisible()

    // Click on RH parent button to expand it again
    await page.getByRole("button", { name: /^RH$/ }).click()
    await expect(page.getByRole("button", { name: "Liste des salariés" })).toBeVisible()
  })

  test("should navigate to employee list", async ({ page }) => {
    // Get the navigation button in the sidebar (not the header)
    const rhSection = page.locator("nav")
    const employeeListBtn = rhSection.getByRole("button", { name: "Liste des salariés" })

    await employeeListBtn.click()
    await page.waitForURL("**/rh/salaries", { timeout: 10000 })
    expect(page.url()).toContain("/rh/salaries")
  })

  test("should navigate to new employee form", async ({ page }) => {
    const rhSection = page.locator("nav")
    const newEmployeeBtn = rhSection.getByRole("button", { name: "Nouveau salarié" })

    await newEmployeeBtn.click()
    await page.waitForURL("**/rh/salaries/new", { timeout: 10000 })
    expect(page.url()).toContain("/rh/salaries/new")
  })

  test("should not allow clicking disabled menu items", async ({ page }) => {
    // Try to find disabled "Fiche salarié" button in sidebar
    const navSection = page.locator("nav")
    const ficheButton = navSection.getByRole("button", { name: "Fiche salarié" })

    // Verify it's disabled
    await expect(ficheButton).toHaveAttribute("disabled", "")
    await expect(ficheButton).toHaveClass(/cursor-not-allowed/)
  })

  test("should navigate to payroll section", async ({ page }) => {
    const navSection = page.locator("nav")
    const bulletinsBtn = navSection.getByRole("button", { name: "Bulletins de paie" })

    await bulletinsBtn.click()
    await page.waitForURL("**/paie/bullets", { timeout: 10000 })
    expect(page.url()).toContain("/paie/bullets")
  })

  test("should navigate to dashboard from another page", async ({ page }) => {
    // Navigate away first
    const navSection = page.locator("nav")
    const employeeListBtn = navSection.getByRole("button", { name: "Liste des salariés" })

    await employeeListBtn.click()
    await page.waitForURL("**/rh/salaries", { timeout: 10000 })

    // Navigate back to dashboard
    const dashboardBtn = navSection.getByRole("button", { name: "Tableau de bord" })
    await dashboardBtn.click()
    await page.waitForURL("**/dashboard", { timeout: 10000 })
    expect(page.url()).toContain("/dashboard")
  })

  test("should show active state for child menu items", async ({ page }) => {
    const navSection = page.locator("nav")
    const employeeListBtn = navSection.getByRole("button", { name: "Liste des salariés" })

    await employeeListBtn.click()
    await page.waitForURL("**/rh/salaries", { timeout: 10000 })

    // Check that the button shows active state (bg-primary/10)
    await expect(employeeListBtn).toHaveClass(/bg-primary/)
  })

  test("should handle menu collapse on mobile", async ({ page }) => {
    // Resize to mobile viewport
    await page.setViewportSize({ width: 375, height: 812 })

    // Find the sidebar toggle button
    const sidebar = page.locator("aside")
    const toggleButton = sidebar.locator("button").first()

    await toggleButton.click()

    // Sidebar should be minimized
    await expect(sidebar).toHaveClass(/w-16/)
  })

  test("should display main menu sections", async ({ page }) => {
    const navSection = page.locator("nav")

    // These items should always be visible for authenticated users
    await expect(navSection.getByRole("button", { name: /^Reporting$/ })).toBeVisible()
    await expect(navSection.getByRole("button", { name: /^RH$/ })).toBeVisible()
    await expect(navSection.getByRole("button", { name: /^Paie$/ })).toBeVisible()
  })
})
