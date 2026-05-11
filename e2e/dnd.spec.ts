import { test, expect, type Page } from '@playwright/test'
import { openPersonalBoard, register, uniqueEmail } from './helpers/auth'
import { nativeDragTo } from './helpers/dnd'

async function addTask(page: Page, status: 'todo' | 'doing' | 'done', title: string) {
  const column = page.locator(`section.column[data-column="${status}"]`)
  const labelRe = new RegExp(`new task title in ${status === 'todo' ? 'to do' : status}`, 'i')
  await column.getByLabel(labelRe).fill(title)
  await column.getByRole('button', { name: /^add$/i }).click()
  // Wait for the optimistic temp id to swap for the real (numeric) one.
  const card = column.locator('[data-task-id]:not([data-task-id^="temp-"])').filter({ hasText: title }).first()
  await expect(card).toBeVisible()
  return card
}

test.describe('drag and drop', () => {
  test('cross-column drag To Do → Doing persists across reload', async ({ page }) => {
    await register(page, uniqueEmail('dnd-cross'), 'password123')
    await openPersonalBoard(page)

    const title = `Mover ${Date.now()}`
    const source = await addTask(page, 'todo', title)
    const taskId = await source.getAttribute('data-task-id')
    expect(taskId).toBeTruthy()

    // Drop target is the Doing column. clientY=0 → drop above all cards in the
    // (empty) Doing column → index 0.
    const doingColumn = page.locator('section.column[data-column="doing"]')
    // The dragstart fires on the `.card-slot` wrapper (the element with the
    // data-task-id), not the inner `.task-card`.
    const sourceSlot = page.locator(`.card-slot[data-task-id="${taskId}"]`)
    await nativeDragTo(page, sourceSlot, doingColumn)

    // Optimistic move + backend confirm — wait for the card to appear in Doing.
    await expect(doingColumn.locator(`[data-task-id="${taskId}"]`)).toBeVisible()
    await expect(
      page.locator(`section.column[data-column="todo"] [data-task-id="${taskId}"]`),
    ).toHaveCount(0)

    // Reload and assert persistence.
    await page.reload()
    await expect(page.locator(`section.column[data-column="doing"] [data-task-id="${taskId}"]`)).toBeVisible()
  })

  test('within-column reorder: drag third above first, persists across reload', async ({ page }) => {
    await register(page, uniqueEmail('dnd-reorder'), 'password123')
    await openPersonalBoard(page)

    // Create three tasks in To Do in order: A, B, C → positions 0, 1, 2.
    const stamp = Date.now()
    const titles = [`A-${stamp}`, `B-${stamp}`, `C-${stamp}`]
    const cards = []
    for (const t of titles) cards.push(await addTask(page, 'todo', t))

    const idA = await cards[0]!.getAttribute('data-task-id')
    const idC = await cards[2]!.getAttribute('data-task-id')
    expect(idA).toBeTruthy()
    expect(idC).toBeTruthy()

    // Drag C above A: dispatch dragover/drop on the To Do column with
    // clientY=0 so computeDropIndex returns 0 (top of column). The board
    // recognises same-column source/target and falls through to
    // tasksStore.reorder() rather than move().
    const todoColumn = page.locator('section.column[data-column="todo"]')
    const slotC = page.locator(`.card-slot[data-task-id="${idC}"]`)
    await nativeDragTo(page, slotC, todoColumn, { clientY: 0 })

    // After reorder, the To Do column should be [C, A, B].
    const slotOrder = () =>
      todoColumn
        .locator('.card-slot')
        .evaluateAll((els) =>
          els.map((e) => (e as HTMLElement).dataset.taskId).filter((v): v is string => !!v),
        )

    await expect.poll(slotOrder).toEqual([idC, idA, await cards[1]!.getAttribute('data-task-id')])

    // Reload — order should still be [C, A, B] because the reorder POST writes
    // positions in a deferrable-unique single transaction.
    await page.reload()
    const todoColumn2 = page.locator('section.column[data-column="todo"]')
    await expect.poll(() =>
      todoColumn2
        .locator('.card-slot')
        .evaluateAll((els) =>
          els.map((e) => (e as HTMLElement).dataset.taskId).filter((v): v is string => !!v),
        ),
    ).toEqual([idC, idA, await cards[1]!.getAttribute('data-task-id')])
  })
})
