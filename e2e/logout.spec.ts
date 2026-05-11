import { test, expect } from '@playwright/test'
import { register, uniqueEmail } from './helpers/auth'

test.describe('logout', () => {
  test('logout returns to /login; visiting /projects without auth bounces back with ?redirect', async ({ page }) => {
    await register(page, uniqueEmail('logout'), 'password123')

    // After register we are on /projects. Click Sign out in the nav.
    await page.getByRole('button', { name: /sign out/i }).click()
    await page.waitForURL('**/login')
    await expect(page.getByRole('button', { name: /^log in$/i })).toBeVisible()

    // Trying to enter a protected route while unauthenticated must redirect to
    // /login with ?redirect=<original> per router.beforeEach.
    await page.goto('/projects')
    await page.waitForURL(/\/login\?redirect=%2Fprojects$/)
    expect(new URL(page.url()).searchParams.get('redirect')).toBe('/projects')
  })
})
