# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.setup.ts >> authenticate
- Location: e2e/auth.setup.ts:5:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForURL: Test timeout of 30000ms exceeded.
=========================== logs ===========================
waiting for navigation to "/dashboard" until "load"
============================================================
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e4]:
    - generic [ref=e5]:
      - heading "HiQoRe" [level=1] [ref=e6]
      - paragraph [ref=e7]: Bienvenue sur HiQoRe Banking
    - generic [ref=e8]:
      - generic [ref=e9]:
        - heading "Connexion" [level=3] [ref=e10]
        - paragraph [ref=e11]: Bienvenue sur HiQoRe Banking
      - generic [ref=e12]:
        - alert [ref=e13]:
          - generic [ref=e14]: Une erreur est survenue
        - generic [ref=e15]:
          - generic [ref=e16]:
            - text: Email
            - textbox "Email" [ref=e17]:
              - /placeholder: nom@entreprise.com
              - text: rh1@hiqore.com
          - generic [ref=e18]:
            - text: Mot de passe
            - textbox "Mot de passe" [ref=e19]: password123
          - button "Se connecter" [ref=e20]
  - region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test as setup, expect } from "@playwright/test"
  2  | 
  3  | const authFile = "e2e/.auth/storageState.json"
  4  | 
  5  | setup("authenticate", async ({ page }) => {
  6  |   await page.goto("/login?lang=fr")
  7  |   await page.waitForSelector("input#email")
  8  |   await page.getByLabel(/email/i).fill("rh1@hiqore.com")
  9  |   await page.getByLabel(/mot de passe/i).fill("password123")
  10 |   await page.getByRole("button", { name: /se connecter/i }).click()
> 11 |   await page.waitForURL("/dashboard")
     |              ^ Error: page.waitForURL: Test timeout of 30000ms exceeded.
  12 |   await expect(page.getByRole("heading", { name: /tableau de bord/i })).toBeVisible()
  13 |   await page.context().storageState({ path: authFile })
  14 | })
  15 | 
```