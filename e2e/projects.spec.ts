import { test, expect } from '@playwright/test'
import { register, uniqueEmail } from './helpers/auth'

test.describe('projects', () => {
  test('owner can create a new project from /projects', async ({ page }) => {
    await register(page, uniqueEmail('proj-create'), 'password123')

    const projectName = `Alpha-${Date.now()}`
    await page.getByLabel('New project name').fill(projectName)
    await page.getByRole('button', { name: /create project/i }).click()

    const created = page.getByRole('link', { name: new RegExp(`open project ${projectName}`, 'i') })
    await expect(created).toBeVisible()
    await expect(created.locator('.role')).toHaveText(/owner/i)
  })

  // Project rename and project delete are documented gaps in the current
  // frontend UI:
  //   - useProjectsStore exposes update() / remove() but no view or
  //     component invokes them. There is no rename input on ProjectCard or
  //     ProjectsView, and no delete button anywhere.
  //   - Tested by grep against src/views and src/components.
  // Per task instructions, do not invent missing UI — skip with a clear
  // message so the gap is visible in the suite output.
  test.skip('owner can rename a project via UI', () => {
    // gap: no rename input rendered in ProjectsView / ProjectCard / ProjectBoardView
  })

  test.skip('owner can delete a project via UI', () => {
    // gap: no delete button rendered in ProjectsView / ProjectCard / ProjectBoardView
  })
})
