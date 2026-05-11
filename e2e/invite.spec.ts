import { test, expect } from '@playwright/test'
import { register, uniqueEmail, openPersonalBoard } from './helpers/auth'

test.describe('invite', () => {
  test('owner invites a registered email as Editor; rejects unknown email', async ({ browser }) => {
    // Two-user specs use independent browser `context()`s rather than sharing
    // a single page across two users. Each context has its own cookie/storage
    // jar, so the Pinia auth store + localStorage token live independently.
    const ctxA = await browser.newContext()
    const ctxB = await browser.newContext()
    const pageA = await ctxA.newPage()
    const pageB = await ctxB.newPage()

    const emailA = uniqueEmail('inv-a')
    const emailB = uniqueEmail('inv-b')

    // Both registrations can happen concurrently — the backend issues
    // independent transactions per request.
    await Promise.all([
      register(pageA, emailA, 'password123'),
      register(pageB, emailB, 'password123'),
    ])

    // A opens Personal, opens Manage members panel, invites B by email.
    await openPersonalBoard(pageA)
    await pageA.getByRole('button', { name: /manage members/i }).click()
    const panel = pageA.locator('section.members-panel')
    await expect(panel).toBeVisible()

    await panel.locator('[data-action="invite"]').click()
    const dialog = pageA.getByRole('dialog', { name: /invite member/i })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Email').fill(emailB)
    // Role defaults to "editor" per AddMemberDialog.vue; no change needed.
    await dialog.getByRole('button', { name: /^invite$/i }).click()
    await expect(dialog).toBeHidden()

    // The new member row carries the editor role.
    const newRow = panel.locator(`li[data-user-id]`).filter({ hasText: emailB })
    await expect(newRow).toBeVisible()
    await expect(newRow.locator('[data-role="role-select"]')).toHaveValue('editor')

    // Now try to invite an email that has never registered. The backend
    // returns 404 from the email-lookup, which AddMemberDialog.vue maps to
    // "No registered user with that email".
    await panel.locator('[data-action="invite"]').click()
    const dialog2 = pageA.getByRole('dialog', { name: /invite member/i })
    await expect(dialog2).toBeVisible()
    const phantom = uniqueEmail('phantom-never-registered')
    await dialog2.getByLabel('Email').fill(phantom)
    await dialog2.getByRole('button', { name: /^invite$/i }).click()

    await expect(dialog2.getByRole('alert')).toHaveText(/no registered user with that email/i)

    await ctxA.close()
    await ctxB.close()
  })
})
