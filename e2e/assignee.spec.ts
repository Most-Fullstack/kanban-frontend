import { test, expect } from '@playwright/test'
import { openPersonalBoard, register, uniqueEmail } from './helpers/auth'

test.describe('assignee', () => {
  test('assign owner to a task, then clear', async ({ page }) => {
    const email = uniqueEmail('assign')
    await register(page, email, 'password123')
    await openPersonalBoard(page)

    const todoColumn = page.locator('section.column[data-column="todo"]')
    const title = `Assignable ${Date.now()}`
    await todoColumn.getByLabel(/new task title in to do/i).fill(title)
    await todoColumn.getByRole('button', { name: /^add$/i }).click()

    const card = todoColumn.locator('[data-task-id]:not([data-task-id^="temp-"])').filter({ hasText: title }).first()
    await expect(card).toBeVisible()

    // Initial state: chip shows "Unassigned".
    const chip = card.locator('[data-role="assignee-chip"]')
    await expect(chip).toHaveText(/unassigned/i)

    // Open the AssigneeSelect popover via the chip click.
    await chip.click()
    const popover = page.getByRole('dialog', { name: /assign to/i })
    await expect(popover).toBeVisible()

    // The only member of a freshly bootstrapped Personal project is the owner.
    // Their option is `data-option="member-<userId>"`. Click whichever member
    // option is present (there's exactly one).
    const memberOption = popover.locator('[data-option^="member-"]').first()
    await expect(memberOption).toBeVisible()
    await memberOption.click()

    // Popover closes on selection; chip should now show the member's initials
    // in the avatar (not the "·" placeholder).
    await expect(popover).toBeHidden()
    const reloadedCard = todoColumn.locator('[data-task-id]:not([data-task-id^="temp-"])').filter({ hasText: title }).first()
    const reloadedChip = reloadedCard.locator('[data-role="assignee-chip"]')
    await expect(reloadedChip).not.toHaveText(/unassigned/i)
    // The avatar shows initials computed by TaskCard.vue: the email local-part
    // is split on non-alphanumeric chars (so `assign-<ts>-<rand>` splits into
    // three parts), and parts[0][0]+parts[1][0] is taken. uniqueEmail uses the
    // prefix "assign", so first letter is "A" and the second token is a
    // numeric timestamp → first char is a digit. Assert against the shape
    // rather than the exact value to remain robust to that variability.
    await expect(reloadedChip.locator('.avatar')).toHaveText(/^A[0-9A-Z]$/)

    // Re-open the popover and use Clear to reset to Unassigned.
    await reloadedChip.click()
    const popover2 = page.getByRole('dialog', { name: /assign to/i })
    await popover2.locator('[data-action="clear"]').click()

    await expect(popover2).toBeHidden()
    await expect(reloadedCard.locator('[data-role="assignee-chip"]')).toHaveText(/unassigned/i)
  })
})
