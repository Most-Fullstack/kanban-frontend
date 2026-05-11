import { ref } from 'vue'
import { defineStore } from 'pinia'
import * as tasksApi from '../api/tasks'
import type {
  Status,
  Task,
  UpdateTaskPayload,
} from '../api/types'

export interface CreateTaskInput {
  projectID: number
  title: string
  description?: string
  status?: Status
  assigneeId?: number | null
}

export const useTasksStore = defineStore('tasks', () => {
  const tasks = ref<Task[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const itemErrors = ref<Record<string, string>>({})

  function setItemError(id: Task['id'], message: string | null) {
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

  async function fetch(projectID: number) {
    loading.value = true
    error.value = null
    try {
      tasks.value = await tasksApi.listTasks(projectID)
    } catch (e) {
      error.value = messageOf(e, 'Failed to load tasks')
    } finally {
      loading.value = false
    }
  }

  async function create(input: CreateTaskInput) {
    error.value = null
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const now = new Date().toISOString()
    const sameStatus = tasks.value.filter(
      (t) => t.projectId === input.projectID && t.status === (input.status ?? 'todo'),
    )
    const nextPosition = sameStatus.length
    const optimistic: Task = {
      id: tempId,
      projectId: input.projectID,
      title: input.title,
      description: input.description ?? '',
      status: input.status ?? 'todo',
      position: nextPosition,
      assigneeId: input.assigneeId ?? null,
      createdAt: now,
      updatedAt: now,
    }
    tasks.value = [...tasks.value, optimistic]
    try {
      const created = await tasksApi.createTask(input.projectID, {
        title: input.title,
        description: input.description,
        status: input.status,
        assigneeId: input.assigneeId,
      })
      tasks.value = tasks.value.map((t) => (t.id === tempId ? created : t))
    } catch (e) {
      tasks.value = tasks.value.filter((t) => t.id !== tempId)
      error.value = messageOf(e, 'Failed to create task')
      throw e
    }
  }

  async function update(id: Task['id'], partial: UpdateTaskPayload) {
    setItemError(id, null)
    const previous = tasks.value.find((t) => t.id === id)
    if (!previous) return
    if (typeof previous.id !== 'number') {
      setItemError(id, 'Task not yet persisted')
      throw new Error('Task not yet persisted')
    }
    const optimistic: Task = {
      ...previous,
      ...partial,
      updatedAt: new Date().toISOString(),
    }
    tasks.value = tasks.value.map((t) => (t.id === id ? optimistic : t))
    try {
      const updated = await tasksApi.updateTask(previous.projectId, previous.id, partial)
      tasks.value = tasks.value.map((t) => (t.id === id ? updated : t))
    } catch (e) {
      tasks.value = tasks.value.map((t) => (t.id === id ? previous : t))
      setItemError(id, messageOf(e, 'Failed to update task'))
      throw e
    }
  }

  async function remove(id: Task['id']) {
    setItemError(id, null)
    const target = tasks.value.find((t) => t.id === id)
    if (!target) return
    if (typeof target.id !== 'number') {
      setItemError(id, 'Task not yet persisted')
      throw new Error('Task not yet persisted')
    }
    const previous = tasks.value
    tasks.value = tasks.value.filter((t) => t.id !== id)
    try {
      await tasksApi.deleteTask(target.projectId, target.id)
    } catch (e) {
      tasks.value = previous
      setItemError(id, messageOf(e, 'Failed to delete task'))
      throw e
    }
  }

  async function move(id: Task['id'], toStatus: Status, toIndex: number) {
    setItemError(id, null)
    const target = tasks.value.find((t) => t.id === id)
    if (!target) return
    if (typeof target.id !== 'number') {
      setItemError(id, 'Task not yet persisted')
      throw new Error('Task not yet persisted')
    }
    const projectID = target.projectId
    const previous = tasks.value
    const fromStatus = target.status
    const fromPosition = target.position

    let next: Task[]
    if (fromStatus === toStatus) {
      const column = tasks.value
        .filter((t) => t.projectId === projectID && t.status === toStatus)
        .sort((a, b) => a.position - b.position)
      const without = column.filter((t) => t.id !== id)
      const moved = { ...target, position: toIndex, updatedAt: new Date().toISOString() }
      without.splice(toIndex, 0, moved)
      const repositioned = new Map<Task['id'], number>()
      without.forEach((t, idx) => repositioned.set(t.id, idx))
      next = tasks.value.map((t) => {
        const pos = repositioned.get(t.id)
        return pos === undefined ? t : { ...t, position: pos }
      })
    } else {
      const sourceColumn = tasks.value
        .filter(
          (t) => t.projectId === projectID && t.status === fromStatus && t.id !== id,
        )
        .sort((a, b) => a.position - b.position)
      const targetColumn = tasks.value
        .filter((t) => t.projectId === projectID && t.status === toStatus)
        .sort((a, b) => a.position - b.position)
      const moved: Task = {
        ...target,
        status: toStatus,
        position: toIndex,
        updatedAt: new Date().toISOString(),
      }
      targetColumn.splice(toIndex, 0, moved)
      const sourceRepos = new Map<Task['id'], number>()
      sourceColumn.forEach((t, idx) => sourceRepos.set(t.id, idx))
      const targetRepos = new Map<Task['id'], { status: Status; position: number }>()
      targetColumn.forEach((t, idx) =>
        targetRepos.set(t.id, { status: toStatus, position: idx }),
      )
      next = tasks.value.map((t) => {
        if (t.id === id) {
          return { ...moved, position: targetRepos.get(id)!.position }
        }
        const sp = sourceRepos.get(t.id)
        if (sp !== undefined) return { ...t, position: sp }
        const tp = targetRepos.get(t.id)
        if (tp !== undefined) return { ...t, status: tp.status, position: tp.position }
        return t
      })
    }
    tasks.value = next

    try {
      await tasksApi.moveTask(projectID, target.id, toStatus, toIndex)
      // Backend returns 204; optimistic state is server-equivalent, so no reconciliation.
    } catch (e) {
      tasks.value = previous.map((t) =>
        t.id === id ? { ...t, status: fromStatus, position: fromPosition } : t,
      )
      setItemError(id, messageOf(e, 'Failed to move task'))
      throw e
    }
  }

  async function reorder(projectID: number, status: Status, orderedIds: number[]) {
    error.value = null
    const previous = tasks.value
    const orderMap = new Map<number, number>()
    orderedIds.forEach((id, idx) => orderMap.set(id, idx))
    tasks.value = tasks.value.map((t) => {
      if (t.projectId !== projectID || t.status !== status) return t
      if (typeof t.id !== 'number') return t
      const idx = orderMap.get(t.id)
      return idx === undefined ? t : { ...t, position: idx }
    })
    try {
      await tasksApi.reorderColumn(projectID, status, orderedIds)
    } catch (e) {
      tasks.value = previous
      error.value = messageOf(e, 'Failed to reorder')
      throw e
    }
  }

  function reset() {
    tasks.value = []
    loading.value = false
    error.value = null
    itemErrors.value = {}
  }

  return {
    tasks,
    loading,
    error,
    itemErrors,
    fetch,
    create,
    update,
    remove,
    move,
    reorder,
    reset,
  }
})
