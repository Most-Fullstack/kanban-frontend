import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, RouterLinkStub, flushPromises } from '@vue/test-utils'
import type { ProjectSummary } from '../../src/api/types'

const fixtureProjects: ProjectSummary[] = [
  { id: 1, name: 'Personal', role: 'owner', memberCount: 1, taskCount: 4, updatedAt: '2026-05-11T00:00:00Z' },
  { id: 2, name: 'Shared', role: 'editor', memberCount: 5, taskCount: 9, updatedAt: '2026-05-11T00:00:00Z' },
]

const fetchAll = vi.fn()
const create = vi.fn()

// The mock bypasses Pinia's auto-unwrap, so state must be returned as plain
// values (not refs) for the template to read them as arrays/scalars directly.
vi.mock('../../src/stores/projects', () => ({
  useProjectsStore: () => ({
    projects: fixtureProjects,
    loading: false,
    error: null,
    itemErrors: {},
    fetchAll,
    create,
  }),
}))

import ProjectsView from '../../src/views/ProjectsView.vue'

beforeEach(() => {
  fetchAll.mockReset()
  create.mockReset()
})

describe('ProjectsView', () => {
  it('calls fetchAll on mount and renders one ProjectCard per project', async () => {
    const wrapper = mount(ProjectsView, {
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    await flushPromises()

    expect(fetchAll).toHaveBeenCalledOnce()
    const text = wrapper.text()
    expect(text).toContain('Personal')
    expect(text).toContain('Shared')
  })

  it('renders a create form that calls store.create with the entered name', async () => {
    const wrapper = mount(ProjectsView, {
      global: { stubs: { RouterLink: RouterLinkStub } },
    })
    await flushPromises()

    const form = wrapper.find('form')
    expect(form.exists()).toBe(true)
    const input = form.find('input')
    expect(input.exists()).toBe(true)

    await input.setValue('Brand new project')
    await form.trigger('submit.prevent')
    await flushPromises()

    expect(create).toHaveBeenCalledWith('Brand new project')
  })
})
