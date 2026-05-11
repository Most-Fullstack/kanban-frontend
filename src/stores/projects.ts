import { ref } from 'vue'
import { defineStore } from 'pinia'
import * as projectsApi from '../api/projects'
import * as membersApi from '../api/members'
import { useAuthStore } from './auth'
import type {
  ProjectDetail,
  ProjectSummary,
  Role,
  UpdateProjectPayload,
} from '../api/types'

type ProjectId = number | string

interface ProjectSummaryDraft extends Omit<ProjectSummary, 'id'> {
  id: ProjectId
}

export const useProjectsStore = defineStore('projects', () => {
  const projects = ref<ProjectSummaryDraft[]>([])
  const currentProject = ref<ProjectDetail | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const itemErrors = ref<Record<string, string>>({})

  function setItemError(id: ProjectId | number, message: string | null) {
    const key = String(id)
    if (message === null) {
      const { [key]: _omit, ...rest } = itemErrors.value
      void _omit
      itemErrors.value = rest
    } else {
      itemErrors.value = { ...itemErrors.value, [key]: message }
    }
  }

  function messageOf(e: unknown, fallback: string): string {
    return e instanceof Error ? e.message : fallback
  }

  async function fetchAll() {
    loading.value = true
    error.value = null
    try {
      projects.value = await projectsApi.listProjects()
    } catch (e) {
      error.value = messageOf(e, 'Failed to load projects')
    } finally {
      loading.value = false
    }
  }

  async function fetchOne(id: number) {
    loading.value = true
    error.value = null
    try {
      currentProject.value = await projectsApi.getProject(id)
    } catch (e) {
      error.value = messageOf(e, 'Failed to load project')
      currentProject.value = null
    } finally {
      loading.value = false
    }
  }

  async function create(name: string) {
    error.value = null
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const now = new Date().toISOString()
    const optimistic: ProjectSummaryDraft = {
      id: tempId,
      name,
      role: 'owner',
      memberCount: 1,
      taskCount: 0,
      updatedAt: now,
    }
    projects.value = [optimistic, ...projects.value]
    try {
      const created = await projectsApi.createProject(name)
      projects.value = projects.value.map((p) => (p.id === tempId ? created : p))
    } catch (e) {
      projects.value = projects.value.filter((p) => p.id !== tempId)
      error.value = messageOf(e, 'Failed to create project')
      throw e
    }
  }

  async function update(id: number, partial: UpdateProjectPayload) {
    setItemError(id, null)
    const previous = projects.value.find((p) => p.id === id)
    if (!previous) return
    const optimistic: ProjectSummaryDraft = {
      ...previous,
      ...partial,
      updatedAt: new Date().toISOString(),
    }
    projects.value = projects.value.map((p) => (p.id === id ? optimistic : p))
    try {
      const updated = await projectsApi.updateProject(id, partial)
      projects.value = projects.value.map((p) =>
        p.id === id
          ? {
              ...previous,
              name: updated.name,
              updatedAt: updated.updatedAt,
            }
          : p,
      )
      if (currentProject.value && currentProject.value.project.id === id) {
        currentProject.value = {
          ...currentProject.value,
          project: updated,
        }
      }
    } catch (e) {
      projects.value = projects.value.map((p) => (p.id === id ? previous : p))
      setItemError(id, messageOf(e, 'Failed to update project'))
      throw e
    }
  }

  async function remove(id: number) {
    setItemError(id, null)
    const previous = projects.value
    projects.value = projects.value.filter((p) => p.id !== id)
    try {
      await projectsApi.deleteProject(id)
      if (currentProject.value && currentProject.value.project.id === id) {
        currentProject.value = null
      }
    } catch (e) {
      projects.value = previous
      setItemError(id, messageOf(e, 'Failed to delete project'))
      throw e
    }
  }

  async function transfer(id: number, newOwnerEmail: string) {
    setItemError(id, null)
    try {
      await projectsApi.transferOwnership(id, newOwnerEmail)
      if (currentProject.value && currentProject.value.project.id === id) {
        currentProject.value = await projectsApi.getProject(id)
      }
    } catch (e) {
      setItemError(id, messageOf(e, 'Failed to transfer ownership'))
      throw e
    }
  }

  async function addMember(projectID: number, email: string, role: Role) {
    error.value = null
    try {
      const created = await membersApi.addMember(projectID, email, role)
      if (currentProject.value && currentProject.value.project.id === projectID) {
        currentProject.value = {
          ...currentProject.value,
          members: [...currentProject.value.members, created],
        }
      }
    } catch (e) {
      error.value = messageOf(e, 'Failed to add member')
      throw e
    }
  }

  async function updateMemberRole(projectID: number, userID: number, role: Role) {
    setItemError(userID, null)
    if (!currentProject.value || currentProject.value.project.id !== projectID) {
      const updated = await membersApi.updateMemberRole(projectID, userID, role)
      return updated
    }
    const previousMembers = currentProject.value.members
    const previousCallerRole = currentProject.value.callerRole
    const optimisticMembers = previousMembers.map((m) =>
      m.userId === userID ? { ...m, role } : m,
    )
    currentProject.value = {
      ...currentProject.value,
      members: optimisticMembers,
    }
    try {
      const updated = await membersApi.updateMemberRole(projectID, userID, role)
      currentProject.value = {
        ...currentProject.value,
        members: currentProject.value.members.map((m) =>
          m.userId === userID ? updated : m,
        ),
      }
      return updated
    } catch (e) {
      currentProject.value = {
        ...currentProject.value,
        members: previousMembers,
        callerRole: previousCallerRole,
      }
      setItemError(userID, messageOf(e, 'Failed to update member role'))
      throw e
    }
  }

  async function removeMember(projectID: number, userID: number) {
    setItemError(userID, null)
    if (!currentProject.value || currentProject.value.project.id !== projectID) {
      await membersApi.removeMember(projectID, userID)
      return
    }
    const previousMembers = currentProject.value.members
    currentProject.value = {
      ...currentProject.value,
      members: previousMembers.filter((m) => m.userId !== userID),
    }
    try {
      await membersApi.removeMember(projectID, userID)
    } catch (e) {
      currentProject.value = {
        ...currentProject.value,
        members: previousMembers,
      }
      setItemError(userID, messageOf(e, 'Failed to remove member'))
      throw e
    }
  }

  async function leave(projectID: number) {
    error.value = null
    const auth = useAuthStore()
    const rawId = auth.user?.id
    if (rawId === undefined || rawId === null) {
      error.value = 'Not authenticated'
      throw new Error('Not authenticated')
    }
    const selfId = typeof rawId === 'number' ? rawId : Number(rawId)
    const previous = projects.value
    projects.value = projects.value.filter((p) => p.id !== projectID)
    try {
      await membersApi.removeMember(projectID, selfId)
      if (currentProject.value && currentProject.value.project.id === projectID) {
        currentProject.value = null
      }
    } catch (e) {
      projects.value = previous
      error.value = messageOf(e, 'Failed to leave project')
      throw e
    }
  }

  function reset() {
    projects.value = []
    currentProject.value = null
    loading.value = false
    error.value = null
    itemErrors.value = {}
  }

  return {
    projects,
    currentProject,
    loading,
    error,
    itemErrors,
    fetchAll,
    fetchOne,
    create,
    update,
    remove,
    transfer,
    addMember,
    updateMemberRole,
    removeMember,
    leave,
    reset,
  }
})
