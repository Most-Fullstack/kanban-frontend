import { test, expect } from '@playwright/test'
import { register, uniqueEmail, openPersonalBoard } from './helpers/auth'

test.describe('roles', () => {
  test('owner demotes editor to viewer; viewer board hides composer + drag + edit', async ({ browser }) => {
    const ctxA = await browser.newContext()
    const ctxB = await browser.newContext()
    const pageA = await ctxA.newPage()
    const pageB = await ctxB.newPage()

    const emailA = uniqueEmail('rol-a')
    const emailB = uniqueEmail('rol-b')

    await Promise.all([
      register(pageA, emailA, 'password123'),
      register(pageB, emailB, 'password123'),
    ])

    // A invites B as editor into A's Personal project.
    await openPersonalBoard(pageA)
    await pageA.getByRole('button', { name: /manage members/i }).click()
    const panel = pageA.locator('section.members-panel')
    await panel.locator('[data-action="invite"]').click()
    const dialog = pageA.getByRole('dialog', { name: /invite member/i })
    await dialog.getByLabel('Email').fill(emailB)
    await dialog.getByRole('button', { name: /^invite$/i }).click()
    await expect(dialog).toBeHidden()

    // Grab the project id so we can hand it to B explicitly. The URL is
    // /projects/<id> after openPersonalBoard.
    const url = new URL(pageA.url())
    const match = url.pathname.match(/\/projects\/(\d+)/)
    expect(match).not.toBeNull()
    const projectId = match![1]

    // A demotes B via the RoleSelect on B's row.
    const bRow = panel.locator(`li[data-user-id]`).filter({ hasText: emailB })
    await bRow.locator('[data-role="role-select"]').selectOption('viewer')
    // Wait for the optimistic + confirmed update to settle — the select value
    // should remain viewer after the response lands.
    await expect(bRow.locator('[data-role="role-select"]')).toHaveValue('viewer')

    // Now log in as B in their independent context and visit A's project.
    // B was already registered; navigate to the board URL directly.
    await pageB.goto(`/projects/${projectId}`)

    // Viewer hardening: no composer-form rendered, no draggable card slots,
    // no inline-edit affordances (no contenteditable on cards), no remove
    // buttons. The role pill in the header should read "Viewer".
    const board = pageB.locator('.board')
    await expect(board).toHaveClass(/board--viewer/)
    await expect(board.locator('.composer-form')).toHaveCount(0)
    await expect(pageB.locator('header .role.role--viewer')).toBeVisible()

    // Cards (if any exist) must not be draggable nor editable. A fresh Personal
    // project has no tasks, but the Add composer hide is the load-bearing
    // assertion; we also assert no contenteditable lives anywhere on the page.
    await expect(pageB.locator('[contenteditable="true"]')).toHaveCount(0)

    await ctxA.close()
    await ctxB.close()
  })
})
