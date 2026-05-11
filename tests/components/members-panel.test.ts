import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import type { ProjectDetail, ProjectMember, Role } from '../../src/api/types'

const addMember = vi.fn()
const updateMemberRole = vi.fn()
const removeMember = vi.fn()
const leave = vi.fn()

// Mutable detail object so each test can shape currentProject before mount.
let currentDetail: ProjectDetail | null = null
let currentUserId: number | string | null = null

vi.mock('../../src/stores/projects', () => ({
  useProjectsStore: () => ({
    get currentProject() {
      return currentDetail
    },
    error: null,
    itemErrors: {},
    addMember,
    updateMemberRole,
    removeMember,
    leave,
  }),
}))

vi.mock('../../src/stores/auth', () => ({
  useAuthStore: () => ({
    get user() {
      return currentUserId === null ? null : { id: currentUserId, email: 'me@example.com' }
    },
  }),
}))

import MembersPanel from '../../src/components/MembersPanel.vue'

function member(over: Partial<ProjectMember> = {}): ProjectMember {
  return {
    userId: 1,
    email: 'a@example.com',
    role: 'editor',
    joinedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

function detail(callerRole: Role, members: ProjectMember[]): ProjectDetail {
  return {
    project: {
      id: 42,
      name: 'Demo',
      ownerId: 10,
      createdAt: '2026-05-11T00:00:00Z',
      updatedAt: '2026-05-11T00:00:00Z',
    },
    members,
    callerRole,
  }
}

beforeEach(() => {
  addMember.mockReset()
  updateMemberRole.mockReset()
  removeMember.mockReset()
  leave.mockReset()
  currentDetail = null
  currentUserId = null
})

describe('MembersPanel — owner view', () => {
  it('renders an Invite button and Remove buttons for non-owner members', () => {
    currentUserId = 10
    currentDetail = detail('owner', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 11, email: 'jane@example.com', role: 'editor' }),
      member({ userId: 12, email: 'sam@example.com', role: 'viewer' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })

    const invite = wrapper.find('[data-action="invite"]')
    expect(invite.exists()).toBe(true)

    const removeButtons = wrapper.findAll('[data-action="remove-member"]')
    expect(removeButtons).toHaveLength(2)
  })

  it('does not render a Remove button on the owner row', () => {
    currentUserId = 10
    currentDetail = detail('owner', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 11, email: 'jane@example.com', role: 'editor' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })

    const ownerRow = wrapper.find('[data-user-id="10"]')
    expect(ownerRow.exists()).toBe(true)
    expect(ownerRow.find('[data-action="remove-member"]').exists()).toBe(false)
  })

  it('clicking a Remove button calls store.removeMember with the right ids', async () => {
    currentUserId = 10
    currentDetail = detail('owner', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 11, email: 'jane@example.com', role: 'editor' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })

    const removeBtn = wrapper.find('[data-user-id="11"] [data-action="remove-member"]')
    expect(removeBtn.exists()).toBe(true)
    await removeBtn.trigger('click')
    await flushPromises()

    expect(removeMember).toHaveBeenCalledWith(42, 11)
  })
})

describe('MembersPanel — editor view', () => {
  it('renders the member list but no Invite or Remove buttons', () => {
    currentUserId = 11
    currentDetail = detail('editor', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 11, email: 'jane@example.com', role: 'editor' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })

    expect(wrapper.find('[data-action="invite"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-action="remove-member"]')).toHaveLength(0)
    expect(wrapper.text()).toContain('jane@example.com')
    expect(wrapper.text()).toContain('owner@example.com')
  })
})

describe('MembersPanel — viewer view + self-leave', () => {
  it('renders the list with no Invite or Remove and a Leave button when other members remain', () => {
    currentUserId = 12
    currentDetail = detail('viewer', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 12, email: 'me@example.com', role: 'viewer' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })

    expect(wrapper.find('[data-action="invite"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-action="remove-member"]')).toHaveLength(0)

    const leaveBtn = wrapper.find('[data-action="leave"]')
    expect(leaveBtn.exists()).toBe(true)
  })

  it('clicking Leave calls store.leave with the project id', async () => {
    currentUserId = 12
    currentDetail = detail('viewer', [
      member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
      member({ userId: 12, email: 'me@example.com', role: 'viewer' }),
    ])

    const wrapper = mount(MembersPanel, { props: { projectId: 42 } })
    await wrapper.find('[data-action="leave"]').trigger('click')
    await flushPromises()

    expect(leave).toHaveBeenCalledWith(42)
  })
})
