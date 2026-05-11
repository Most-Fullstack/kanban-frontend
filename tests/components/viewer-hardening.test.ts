import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { ProjectDetail, ProjectMember, Task } from '../../src/api/types'

vi.mock('../../src/stores/tasks', () => ({
  useTasksStore: () => ({
    tasks: [],
    loading: false,
    error: null,
    itemErrors: {},
    fetch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    move: vi.fn(),
    reorder: vi.fn(),
  }),
}))

vi.mock('../../src/stores/projects', () => ({
  useProjectsStore: () => ({
    currentProject: viewerDetail,
    loading: false,
    error: null,
    itemErrors: {},
    fetchOne: vi.fn(),
    addMember: vi.fn(),
    updateMemberRole: vi.fn(),
    removeMember: vi.fn(),
    leave: vi.fn(),
  }),
}))

vi.mock('../../src/stores/auth', () => ({
  useAuthStore: () => ({
    user: { id: 12, email: 'viewer@example.com' },
  }),
}))

function member(over: Partial<ProjectMember> = {}): ProjectMember {
  return {
    userId: 1,
    email: 'a@example.com',
    role: 'editor',
    joinedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

const viewerDetail: ProjectDetail = {
  project: {
    id: 42,
    name: 'Viewer board',
    ownerId: 10,
    createdAt: '2026-05-11T00:00:00Z',
    updatedAt: '2026-05-11T00:00:00Z',
  },
  members: [
    member({ userId: 10, email: 'owner@example.com', role: 'owner' }),
    member({ userId: 12, email: 'viewer@example.com', role: 'viewer' }),
  ],
  callerRole: 'viewer',
}

const viewerTasks: Task[] = [
  {
    id: 1,
    projectId: 42,
    title: 'A task',
    description: 'A description',
    status: 'todo',
    position: 0,
    assigneeId: null,
    createdAt: '2026-05-11T00:00:00Z',
    updatedAt: '2026-05-11T00:00:00Z',
  },
]

import ProjectBoard from '../../src/components/ProjectBoard.vue'
import MembersPanel from '../../src/components/MembersPanel.vue'

describe('Viewer hardening — zero mutation affordances', () => {
  it('mounts a viewer-scoped board + members panel and finds no mutation triggers in the DOM', () => {
    const board = mount(ProjectBoard, {
      props: {
        tasks: viewerTasks,
        members: viewerDetail.members,
        callerRole: 'viewer',
        projectId: 42,
      },
    })
    const panel = mount(MembersPanel, {
      props: { projectId: 42 },
    })

    const boardHtml = board.html()
    const panelHtml = panel.html()
    const combined = `${boardHtml}\n${panelHtml}`

    const forms = combined.match(/<form\b/g) ?? []
    const contenteditables = combined.match(/contenteditable="true"/g) ?? []
    const draggables = combined.match(/draggable="true"/g) ?? []

    const inviteButtons = [
      ...board.findAll('[data-action="invite"]'),
      ...panel.findAll('[data-action="invite"]'),
    ]
    const removeButtons = [
      ...board.findAll('[data-action="remove-member"]'),
      ...panel.findAll('[data-action="remove-member"]'),
    ]
    const taskRemoveButtons = board.findAll('.remove')

    const totalMutationAffordances =
      forms.length +
      contenteditables.length +
      draggables.length +
      inviteButtons.length +
      removeButtons.length +
      taskRemoveButtons.length

    expect(totalMutationAffordances).toBe(0)
  })
})
