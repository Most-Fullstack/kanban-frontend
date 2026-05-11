import { expect, type Page } from '@playwright/test'

// Random suffix is generated per call so two helpers invoked in the same
// millisecond still produce distinct emails. The shared db across the suite
// means we MUST never reuse an email between specs.
export function uniqueEmail(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${Date.now()}-${rand}@example.com`
}

// register navigates to /register, fills the form, submits, and asserts the
// authenticated user is dropped on /projects per the router default.
export async function register(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  // There are two password fields on /register (Password + Confirm password);
  // fill by exact accessible label to disambiguate.
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: /sign up/i }).click()
  await page.waitForURL('**/projects')
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible()
}

// login mirrors register but for the /login form.
export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: /log in/i }).click()
  await page.waitForURL('**/projects')
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible()
}

// openPersonalBoard clicks the auto-bootstrapped "Personal" project card on the
// /projects page and waits for the board view to render.
export async function openPersonalBoard(page: Page): Promise<void> {
  await page.getByRole('link', { name: /open project personal/i }).click()
  await page.waitForURL(/\/projects\/\d+$/)
  await expect(page.getByRole('heading', { name: 'Personal', level: 1 })).toBeVisible()
}
