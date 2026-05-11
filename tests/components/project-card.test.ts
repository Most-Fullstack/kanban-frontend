import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import ProjectCard from '../../src/components/ProjectCard.vue'
import type { ProjectSummary } from '../../src/api/types'

function summary(over: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: 7,
    name: 'Shared board',
    role: 'editor',
    memberCount: 3,
    taskCount: 12,
    updatedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

describe('ProjectCard', () => {
  it('renders the project name, role badge, member count, and task count', () => {
    const wrapper = mount(ProjectCard, {
      props: { project: summary({ id: 7, name: 'Shared board', role: 'editor', memberCount: 3, taskCount: 12 }) },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    const text = wrapper.text()
    expect(text).toContain('Shared board')
    expect(text.toLowerCase()).toContain('editor')
    expect(text).toContain('3')
    expect(text).toContain('12')
  })

  it('links to /projects/:id via a router-link with the project id', () => {
    const wrapper = mount(ProjectCard, {
      props: { project: summary({ id: 42 }) },
      global: { stubs: { RouterLink: RouterLinkStub } },
    })

    const link = wrapper.findComponent(RouterLinkStub)
    expect(link.exists()).toBe(true)
    expect(link.props('to')).toEqual(expect.objectContaining({ name: 'project-board', params: { id: 42 } }))
  })
})
