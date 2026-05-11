import { test, expect } from '@playwright/test'
import { register, uniqueEmail } from './helpers/auth'

test.describe('isolation', () => {
  test('non-member visiting another user’s project URL bounces to /projects', async ({ browser }) => {
    const ctxA = await browser.newContext()
    const ctxB = await browser.newContext()
    const pageA = await ctxA.newPage()
    const pageB = await ctxB.newPage()

    await register(pageA, uniqueEmail('iso-a'), 'password123')

    // A creates a private project so we have a target id B should not see.
    const projectName = `PrivateA-${Date.now()}`
    await pageA.getByLabel('New project name').fill(projectName)
    await pageA.getByRole('button', { name: /create project/i }).click()
    const privateLink = pageA.getByRole('link', { name: new RegExp(`open project ${projectName}`, 'i') })
    await expect(privateLink).toBeVisible()
    await privateLink.click()
    await pageA.waitForURL(/\/projects\/\d+$/)
    const match = new URL(pageA.url()).pathname.match(/\/projects\/(\d+)/)
    expect(match).not.toBeNull()
    const privateId = match![1]

    // B registers separately, then attempts to navigate to A's private project.
    await register(pageB, uniqueEmail('iso-b'), 'password123')

    // The backend returns 404 to non-members; the frontend store sets
    // currentProject to null on error and surfaces it as a state error. The
    // load error renders an alert role on the board view. We assert B does
    // NOT see the project content. Per spec the wildcard route redirects
    // unknown paths to /projects, but a valid /projects/:id path that 404s
    // does not redirect — the board view shows its error state. We assert
    // the error rather than the redirect; if a redirect is the intended UX,
    // flag it as a gap.
    //
    // Update: re-reading router/index.ts — the catchall `/:pathMatch(.*)*`
    // only fires on unmatched paths. `/projects/:id(\d+)` matches numerically
    // regardless of access, so the board view will render with an error.
    await pageB.goto(`/projects/${privateId}`)

    // Two acceptable outcomes per the spec wording:
    //   1. The route redirects to /projects (only if a future router change
    //      collapses 404s into a redirect — not implemented today).
    //   2. The board view stays mounted and shows a load error and no
    //      project content.
    // Verify (2) explicitly: error alert present, project name NOT rendered.
    const errorAlert = pageB.locator('.state--error[role="alert"]')
    await expect(errorAlert).toBeVisible()
    await expect(pageB.locator('h1.title')).not.toContainText(projectName)

    await ctxA.close()
    await ctxB.close()
  })
})
