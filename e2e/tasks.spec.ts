import { test, expect } from '@playwright/test'
import { openPersonalBoard, register, uniqueEmail } from './helpers/auth'

test.describe('tasks', () => {
  test('add → appears in To Do → edit title via commit-on-blur → delete', async ({ page }) => {
    await register(page, uniqueEmail('tasks'), 'password123')
    await openPersonalBoard(page)

    const todoColumn = page.locator('section.column[data-column="todo"]')
    const titleA = `Buy milk ${Date.now()}`

    // The composer input is inside the To Do column's `composer-form`.
    await todoColumn.getByLabel(/new task title in to do/i).fill(titleA)
    await todoColumn.getByRole('button', { name: /^add$/i }).click()

    const card = todoColumn.locator(`[data-task-id]:not([data-task-id^="temp-"])`).filter({ hasText: titleA }).first()
    await expect(card).toBeVisible()

    // Commit-on-blur edit: focus the contenteditable title, type a new value,
    // blur, and assert the card reflects the update. The board watches the
    // task prop and reconciles innerText, so we wait for that to settle.
    const titleEditor = card.locator('[data-field="title"]')
    const titleB = `${titleA} (edited)`
    await titleEditor.click()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type(titleB)
    // Blur by clicking the column header — anywhere outside the editable.
    await todoColumn.locator('.column-head').click()

    // The store re-renders the card with the new title; locate the updated card
    // by its persistent data-task-id.
    const taskId = await card.getAttribute('data-task-id')
    expect(taskId).toBeTruthy()
    const sameCard = todoColumn.locator(`[data-task-id="${taskId}"]`)
    await expect(sameCard.locator('[data-field="title"]')).toHaveText(titleB)

    // Delete via the trash button on the card.
    await sameCard.getByRole('button', { name: /delete task/i }).click()
    await expect(todoColumn.locator(`[data-task-id="${taskId}"]`)).toHaveCount(0)
  })
})
