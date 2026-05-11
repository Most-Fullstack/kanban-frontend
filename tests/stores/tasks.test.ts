import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/api/tasks', () => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  moveTask: vi.fn(),
  reorderColumn: vi.fn(),
}))

import * as tasksApi from '../../src/api/tasks'
import { useTasksStore } from '../../src/stores/tasks'
import type { Task } from '../../src/api/types'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 1,
    projectId: 100,
    title: 'A task',
    description: '',
    status: 'todo',
    position: 0,
    assigneeId: null,
    createdAt: '2026-05-11T00:00:00Z',
    updatedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useTasksStore — create optimistic temp-id swap', () => {
  it('inserts a task with a string temp id, then replaces it with the real id on success', async () => {
    const created = task({ id: 99, title: 'Hello' })
    vi.mocked(tasksApi.createTask).mockResolvedValue(created)

    const store = useTasksStore()
    const promise = store.create({ projectID: 100, title: 'Hello' })

    expect(store.tasks).toHaveLength(1)
    expect(typeof store.tasks[0]!.id).toBe('string')
    expect((store.tasks[0]!.id as string).startsWith('temp-')).toBe(true)

    await promise

    expect(store.tasks).toHaveLength(1)
    expect(store.tasks[0]!.id).toBe(99)
    expect(store.error).toBeNull()
  })

  it('removes the temp entry and sets error on failure', async () => {
    vi.mocked(tasksApi.createTask).mockRejectedValue(new Error('bad'))

    const store = useTasksStore()
    await expect(store.create({ projectID: 100, title: 'doomed' })).rejects.toThrow('bad')

    expect(store.tasks).toHaveLength(0)
    expect(store.error).toBe('bad')
  })
})

describe('useTasksStore — move rollback on error', () => {
  it('reverts to snapshot when moveTask rejects and writes itemErrors[String(id)]', async () => {
    const a = task({ id: 1, status: 'todo', position: 0 })
    const b = task({ id: 2, status: 'todo', position: 1 })
    vi.mocked(tasksApi.listTasks).mockResolvedValue([a, b])
    const store = useTasksStore()
    await store.fetch(100)

    vi.mocked(tasksApi.moveTask).mockRejectedValue(new Error('move failed'))

    await expect(store.move(1, 'doing', 0)).rejects.toThrow('move failed')

    const t1 = store.tasks.find((t) => t.id === 1)!
    expect(t1.status).toBe('todo')
    expect(t1.position).toBe(0)
    expect(store.itemErrors['1']).toBe('move failed')
  })

  it('updates the task in place when moveTask resolves (backend returns 204, optimistic state stands)', async () => {
    const a = task({ id: 1, status: 'todo', position: 0 })
    vi.mocked(tasksApi.listTasks).mockResolvedValue([a])
    const store = useTasksStore()
    await store.fetch(100)

    // Real backend returns 204 No Content for /tasks/:id/move; mock matches reality.
    vi.mocked(tasksApi.moveTask).mockResolvedValue(undefined)

    await store.move(1, 'doing', 0)

    const moved = store.tasks.find((t) => t.id === 1)
    // Regression guard for the "moving a task requires refresh" bug:
    // when the API resolves with no body, the moved row MUST still be a valid Task,
    // not undefined / null / a partial. Optimistic state carries the result through.
    expect(moved).toBeDefined()
    expect(moved!.status).toBe('doing')
    expect(moved!.position).toBe(0)
    expect(moved!.projectId).toBe(100)
    expect(moved!.title).toBe('A task')
    expect(store.itemErrors['1']).toBeUndefined()
  })
})

describe('useTasksStore — reorder rollback on error', () => {
  it('reverts the column ordering when reorderColumn rejects', async () => {
    const a = task({ id: 1, status: 'todo', position: 0, title: 'A' })
    const b = task({ id: 2, status: 'todo', position: 1, title: 'B' })
    const c = task({ id: 3, status: 'todo', position: 2, title: 'C' })
    vi.mocked(tasksApi.listTasks).mockResolvedValue([a, b, c])
    const store = useTasksStore()
    await store.fetch(100)

    vi.mocked(tasksApi.reorderColumn).mockRejectedValue(new Error('reorder bad'))

    await expect(store.reorder(100, 'todo', [3, 1, 2])).rejects.toThrow('reorder bad')

    const sortedTodo = store.tasks
      .filter((t) => t.status === 'todo')
      .sort((x, y) => x.position - y.position)
      .map((t) => t.id)
    expect(sortedTodo).toEqual([1, 2, 3])
    expect(store.error).toBe('reorder bad')
  })

  it('applies the new positions optimistically on success', async () => {
    const a = task({ id: 1, status: 'todo', position: 0 })
    const b = task({ id: 2, status: 'todo', position: 1 })
    const c = task({ id: 3, status: 'todo', position: 2 })
    vi.mocked(tasksApi.listTasks).mockResolvedValue([a, b, c])
    const store = useTasksStore()
    await store.fetch(100)

    vi.mocked(tasksApi.reorderColumn).mockResolvedValue(undefined)

    await store.reorder(100, 'todo', [3, 1, 2])

    const sortedTodo = store.tasks
      .filter((t) => t.status === 'todo')
      .sort((x, y) => x.position - y.position)
      .map((t) => t.id)
    expect(sortedTodo).toEqual([3, 1, 2])
  })
})
