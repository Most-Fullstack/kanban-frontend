import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ProjectBoard from '../../src/components/ProjectBoard.vue'
import type { Task, Role } from '../../src/api/types'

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

const reorder = vi.fn()
const move = vi.fn()
const create = vi.fn()

vi.mock('../../src/stores/tasks', () => ({
  useTasksStore: () => ({
    tasks: [],
    loading: false,
    error: null,
    itemErrors: {},
    reorder,
    move,
    create,
  }),
}))

function mountBoard(opts: { tasks: Task[]; callerRole: Role; members?: { userId: number; email: string; role: Role; joinedAt: string }[] }) {
  return mount(ProjectBoard, {
    props: {
      tasks: opts.tasks,
      callerRole: opts.callerRole,
      projectId: 100,
      members: opts.members ?? [],
    },
    global: {
      stubs: {
        TaskCard: {
          props: ['task', 'members', 'callerRole'],
          template: '<div class="task-card-stub" :data-id="task.id" :data-status="task.status">{{ task.title }}</div>',
        },
      },
    },
  })
}

describe('ProjectBoard — viewer-role UX', () => {
  it('renders zero <form> elements (no new-task composer) when callerRole is viewer', () => {
    const wrapper = mountBoard({
      tasks: [task({ id: 1, status: 'todo' })],
      callerRole: 'viewer',
    })
    expect(wrapper.findAll('form')).toHaveLength(0)
  })

  it('renders a new-task composer (>=1 <form>) when callerRole is editor', () => {
    const wrapper = mountBoard({
      tasks: [task({ id: 1, status: 'todo' })],
      callerRole: 'editor',
    })
    expect(wrapper.findAll('form').length).toBeGreaterThanOrEqual(1)
  })

  it('renders a new-task composer (>=1 <form>) when callerRole is owner', () => {
    const wrapper = mountBoard({
      tasks: [task({ id: 1, status: 'todo' })],
      callerRole: 'owner',
    })
    expect(wrapper.findAll('form').length).toBeGreaterThanOrEqual(1)
  })
})

describe('ProjectBoard — drag-over index math', () => {
  // We exercise the pure helper exported by the component for index computation
  // since simulating real DOM rects in happy-dom is brittle.
  it('computes drop index by comparing clientY to card midpoints', async () => {
    const { computeDropIndex } = await import('../../src/components/ProjectBoard.vue')

    const rects = [
      { top: 0,   height: 40 }, // midpoint 20
      { top: 40,  height: 40 }, // midpoint 60
      { top: 80,  height: 40 }, // midpoint 100
    ]

    // cursor above card[0] mid -> drop at 0
    expect(computeDropIndex(rects, 5)).toBe(0)
    // cursor at exact midpoint counts as "below"; should drop at 1
    expect(computeDropIndex(rects, 20)).toBe(1)
    // between card[0] mid and card[1] mid -> drop at 1
    expect(computeDropIndex(rects, 30)).toBe(1)
    // between card[1] mid and card[2] mid -> drop at 2
    expect(computeDropIndex(rects, 70)).toBe(2)
    // cursor below all cards -> drop at length (3)
    expect(computeDropIndex(rects, 1000)).toBe(3)
    // empty column -> 0
    expect(computeDropIndex([], 50)).toBe(0)
  })
})

describe('ProjectBoard — column grouping', () => {
  it('groups tasks by status and sorts them by position within each column', () => {
    const wrapper = mountBoard({
      tasks: [
        task({ id: 1, status: 'todo', position: 1, title: 'todo-B' }),
        task({ id: 2, status: 'todo', position: 0, title: 'todo-A' }),
        task({ id: 3, status: 'doing', position: 0, title: 'doing-A' }),
        task({ id: 4, status: 'done',  position: 0, title: 'done-A' }),
      ],
      callerRole: 'editor',
    })

    const todoCol = wrapper.find('[data-column="todo"]')
    expect(todoCol.exists()).toBe(true)
    const todoCards = todoCol.findAll('.task-card-stub')
    expect(todoCards.map((c) => c.text())).toEqual(['todo-A', 'todo-B'])

    const doingCol = wrapper.find('[data-column="doing"]')
    expect(doingCol.findAll('.task-card-stub').map((c) => c.text())).toEqual(['doing-A'])

    const doneCol = wrapper.find('[data-column="done"]')
    expect(doneCol.findAll('.task-card-stub').map((c) => c.text())).toEqual(['done-A'])
  })
})

// Mounts a board WITHOUT stubbing TaskCard so the full chip-click ->
// popover -> backdrop-dismiss flow can be exercised end-to-end. The
// existing stubbed mount (mountBoard) hides the backdrop because the stub
// never re-emits assignee-click.
function mountBoardReal(opts: {
  tasks: Task[]
  callerRole: Role
  members?: { userId: number; email: string; role: Role; joinedAt: string }[]
}) {
  return mount(ProjectBoard, {
    props: {
      tasks: opts.tasks,
      callerRole: opts.callerRole,
      projectId: 100,
      members: opts.members ?? [],
    },
  })
}

describe('ProjectBoard — assignee popover dismissal', () => {
  it('clicking the backdrop closes the popover', async () => {
    const wrapper = mountBoardReal({
      tasks: [task({ id: 1, status: 'todo', assigneeId: null })],
      callerRole: 'editor',
      members: [{ userId: 5, email: 'a@example.com', role: 'editor', joinedAt: '2026-05-11T00:00:00Z' }],
    })

    // Trigger the chip click on the real TaskCard so the parent's
    // handleAssigneeClick mutates assigneePopoverTaskId and the backdrop
    // mounts.
    const chip = wrapper.find('[data-role="assignee-chip"]')
    expect(chip.exists()).toBe(true)
    await chip.trigger('click')

    const backdrop = wrapper.find('.assignee-popover-backdrop')
    expect(backdrop.exists()).toBe(true)

    // Vue's @click.self synthesizes a CustomEvent whose `target` defaults
    // to the element trigger() runs against, which is the backdrop itself
    // — exactly what .self gates on.
    await backdrop.trigger('click')

    expect(wrapper.find('.assignee-popover-backdrop').exists()).toBe(false)
  })

  it('clicking the popover anchor (not the backdrop) does NOT close the popover', async () => {
    const wrapper = mountBoardReal({
      tasks: [task({ id: 1, status: 'todo', assigneeId: null })],
      callerRole: 'editor',
      members: [{ userId: 5, email: 'a@example.com', role: 'editor', joinedAt: '2026-05-11T00:00:00Z' }],
    })

    const chip = wrapper.find('[data-role="assignee-chip"]')
    await chip.trigger('click')

    const anchor = wrapper.find('.assignee-popover-anchor')
    expect(anchor.exists()).toBe(true)
    await anchor.trigger('click')

    // @click.self on the backdrop ignores clicks bubbling from children;
    // the popover must still be open.
    expect(wrapper.find('.assignee-popover-backdrop').exists()).toBe(true)
  })
})
