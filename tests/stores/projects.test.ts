import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  transferOwnership: vi.fn(),
}))

vi.mock('../../src/api/members', () => ({
  listMembers: vi.fn(),
  addMember: vi.fn(),
  updateMemberRole: vi.fn(),
  removeMember: vi.fn(),
}))

import * as projectsApi from '../../src/api/projects'
import * as membersApi from '../../src/api/members'
import { useProjectsStore } from '../../src/stores/projects'
import type {
  Project,
  ProjectDetail,
  ProjectMember,
  ProjectSummary,
} from '../../src/api/types'

function summary(over: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: 1,
    name: 'Personal',
    role: 'owner',
    memberCount: 1,
    taskCount: 0,
    updatedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

function project(over: Partial<Project> = {}): Project {
  return {
    id: 1,
    name: 'Personal',
    ownerId: 10,
    createdAt: '2026-05-11T00:00:00Z',
    updatedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

function member(over: Partial<ProjectMember> = {}): ProjectMember {
  return {
    userId: 10,
    email: 'owner@example.com',
    role: 'owner',
    joinedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useProjectsStore — create optimistic temp-id swap', () => {
  it('inserts a temp-id ProjectSummary immediately, then replaces it with the server row on resolve', async () => {
    const created = summary({ id: 42, name: 'New project' })
    vi.mocked(projectsApi.createProject).mockResolvedValue(created)

    const store = useProjectsStore()
    const promise = store.create('New project')

    expect(store.projects).toHaveLength(1)
    expect(typeof store.projects[0]!.id).toBe('string')
    expect((store.projects[0]!.id as string).startsWith('temp-')).toBe(true)
    expect(store.projects[0]!.name).toBe('New project')

    await promise

    expect(store.projects).toHaveLength(1)
    expect(store.projects[0]!.id).toBe(42)
    expect(store.projects[0]!.name).toBe('New project')
    expect(store.error).toBeNull()
  })

  it('removes the temp entry and sets store.error when the POST rejects', async () => {
    vi.mocked(projectsApi.createProject).mockRejectedValue(new Error('boom'))

    const store = useProjectsStore()
    await expect(store.create('doomed')).rejects.toThrow('boom')

    expect(store.projects).toHaveLength(0)
    expect(store.error).toBe('boom')
  })
})

describe('useProjectsStore — update rollback on error', () => {
  it('reverts the project list when updateProject rejects and sets itemErrors[String(id)]', async () => {
    const original = summary({ id: 7, name: 'Original' })
    vi.mocked(projectsApi.listProjects).mockResolvedValue([original])
    const store = useProjectsStore()
    await store.fetchAll()

    vi.mocked(projectsApi.updateProject).mockRejectedValue(new Error('nope'))

    await expect(store.update(7, { name: 'Changed' })).rejects.toThrow('nope')

    expect(store.projects[0]!.name).toBe('Original')
    expect(store.itemErrors['7']).toBe('nope')
  })

  it('applies the server-returned row on success and clears itemErrors entry', async () => {
    const original = summary({ id: 7, name: 'Original' })
    vi.mocked(projectsApi.listProjects).mockResolvedValue([original])
    const store = useProjectsStore()
    await store.fetchAll()

    vi.mocked(projectsApi.updateProject).mockResolvedValue(
      project({ id: 7, name: 'Changed' }),
    )

    await store.update(7, { name: 'Changed' })

    expect(store.projects[0]!.name).toBe('Changed')
    expect(store.itemErrors['7']).toBeUndefined()
  })
})

describe('useProjectsStore — currentProject and role flags', () => {
  it('populates currentProject with project, members, and callerRole from fetchOne', async () => {
    const detail: ProjectDetail = {
      project: project({ id: 5, name: 'Shared' }),
      members: [member({ userId: 10, role: 'owner' }), member({ userId: 11, email: 'e@example.com', role: 'editor' })],
      callerRole: 'editor',
    }
    vi.mocked(projectsApi.getProject).mockResolvedValue(detail)

    const store = useProjectsStore()
    await store.fetchOne(5)

    expect(store.currentProject).not.toBeNull()
    expect(store.currentProject!.project.id).toBe(5)
    expect(store.currentProject!.callerRole).toBe('editor')
    expect(store.currentProject!.members).toHaveLength(2)
  })

  it('member ops set itemErrors keyed by String(userID) on failure', async () => {
    const detail: ProjectDetail = {
      project: project({ id: 5 }),
      members: [member({ userId: 10, role: 'owner' }), member({ userId: 11, email: 'e@example.com', role: 'editor' })],
      callerRole: 'owner',
    }
    vi.mocked(projectsApi.getProject).mockResolvedValue(detail)
    const store = useProjectsStore()
    await store.fetchOne(5)

    vi.mocked(membersApi.updateMemberRole).mockRejectedValue(new Error('forbidden'))
    await expect(store.updateMemberRole(5, 11, 'viewer')).rejects.toThrow('forbidden')

    expect(store.itemErrors['11']).toBe('forbidden')
    expect(store.currentProject!.members.find((m) => m.userId === 11)!.role).toBe('editor')
  })
})
