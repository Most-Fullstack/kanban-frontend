import { test, expect } from '@playwright/test'
import { register, uniqueEmail } from './helpers/auth'

test.describe('auth', () => {
  test('registering a new user lands on /projects and shows the bootstrapped Personal project', async ({ page }) => {
    const email = uniqueEmail('auth')
    await register(page, email, 'password123')

    // The /api/auth/register backend path inserts a "Personal" project in the
    // same transaction (spec § "Bootstrap behavior"). The first GET /projects
    // after register should surface it.
    const personalLink = page.getByRole('link', { name: /open project personal/i })
    await expect(personalLink).toBeVisible()

    // Role badge inside the Personal card should read Owner.
    const personalCard = personalLink
    await expect(personalCard.locator('.role')).toHaveText(/owner/i)
  })
})
