import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TaskCard from '../../src/components/TaskCard.vue'
import type { Task, ProjectMember, Role } from '../../src/api/types'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 1,
    projectId: 100,
    title: 'Original title',
    description: 'Original desc',
    status: 'todo',
    position: 0,
    assigneeId: null,
    createdAt: '2026-05-11T00:00:00Z',
    updatedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

function member(over: Partial<ProjectMember> = {}): ProjectMember {
  return {
    userId: 10,
    email: 'jane.doe@example.com',
    role: 'editor',
    joinedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

function mountCard(opts: { task: Task; callerRole: Role; members?: ProjectMember[] }) {
  return mount(TaskCard, {
    props: {
      task: opts.task,
      callerRole: opts.callerRole,
      members: opts.members ?? [],
    },
  })
}

describe('TaskCard — commit-on-blur edit', () => {
  it('emits update with new title when the title editable blurs with a changed value', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, title: 'Original title' }),
      callerRole: 'editor',
    })

    const titleEl = wrapper.find('[data-field="title"]')
    expect(titleEl.exists()).toBe(true)
    expect(titleEl.attributes('contenteditable')).toBe('true')

    ;(titleEl.element as HTMLElement).innerText = 'Brand new title'
    await titleEl.trigger('blur')

    const events = wrapper.emitted('update')
    expect(events).toBeTruthy()
    expect(events![0]).toEqual([1, { title: 'Brand new title' }])
  })

  it('does NOT emit update when the title editable blurs with an unchanged value', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, title: 'Original title' }),
      callerRole: 'editor',
    })

    const titleEl = wrapper.find('[data-field="title"]')
    ;(titleEl.element as HTMLElement).innerText = 'Original title'
    await titleEl.trigger('blur')

    expect(wrapper.emitted('update')).toBeUndefined()
  })

  // Whitespace-only edit. Current implementation trims the input and only
  // skips when the trimmed value equals the task title. A non-empty task
  // blurred with all-whitespace content trims to "" and DOES emit an
  // update with an empty title — which the backend then rejects with 400
  // (title validation: 1..200 chars after trim). This test documents the
  // current contract; if the UX intent is that whitespace-only blurs
  // should be a client-side no-op, both this test and handleTitleBlur in
  // TaskCard.vue need updating. Flagged in the Wave 6 QA report.
  it('emits update with empty title when a non-empty task is blurred with whitespace-only content', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, title: 'Original title' }),
      callerRole: 'editor',
    })

    const titleEl = wrapper.find('[data-field="title"]')
    ;(titleEl.element as HTMLElement).innerText = '     '
    await titleEl.trigger('blur')

    const events = wrapper.emitted('update')
    expect(events).toBeTruthy()
    expect(events![0]).toEqual([1, { title: '' }])
  })

  // Mirror of the above for description. Description has no min length so
  // the trimmed-empty path is benign — the field is allowed to be cleared.
  // The asymmetry between title and description trimming is captured here.
  it('emits update with raw description (no trim) when description editable blurs with whitespace-only content', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, description: 'Original desc' }),
      callerRole: 'editor',
    })

    const descEl = wrapper.find('[data-field="description"]')
    ;(descEl.element as HTMLElement).innerText = '   '
    await descEl.trigger('blur')

    const events = wrapper.emitted('update')
    expect(events).toBeTruthy()
    // handleDescriptionBlur does NOT call .trim() on description, so the
    // raw whitespace is forwarded.
    expect(events![0]).toEqual([1, { description: '   ' }])
  })

  it('emits update with new description when the description editable blurs with a changed value', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, description: 'Original desc' }),
      callerRole: 'editor',
    })

    const descEl = wrapper.find('[data-field="description"]')
    expect(descEl.exists()).toBe(true)
    expect(descEl.attributes('contenteditable')).toBe('true')

    ;(descEl.element as HTMLElement).innerText = 'New body'
    await descEl.trigger('blur')

    const events = wrapper.emitted('update')
    expect(events).toBeTruthy()
    expect(events![0]).toEqual([1, { description: 'New body' }])
  })
})

describe('TaskCard — viewer mode is static', () => {
  it('renders zero contenteditable elements when callerRole is viewer', () => {
    const wrapper = mountCard({
      task: task({ id: 1 }),
      callerRole: 'viewer',
    })

    const editables = wrapper.findAll('[contenteditable="true"]')
    expect(editables).toHaveLength(0)
  })

  it('does not emit assignee-click when callerRole is viewer', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, assigneeId: 10 }),
      callerRole: 'viewer',
      members: [member({ userId: 10, email: 'jane.doe@example.com' })],
    })

    const chip = wrapper.find('[data-role="assignee-chip"]')
    if (chip.exists()) {
      await chip.trigger('click')
    }
    expect(wrapper.emitted('assignee-click')).toBeUndefined()
  })
})

describe('TaskCard — temp-id (optimistic) cards are static', () => {
  it('renders zero contenteditable elements when task.id is a string', () => {
    const wrapper = mountCard({
      task: task({ id: 'temp-abc' }),
      callerRole: 'editor',
    })

    const editables = wrapper.findAll('[contenteditable="true"]')
    expect(editables).toHaveLength(0)
  })
})

describe('TaskCard — assignee chip', () => {
  it('emits assignee-click when an editor clicks the chip', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, assigneeId: 10 }),
      callerRole: 'editor',
      members: [member({ userId: 10, email: 'jane.doe@example.com' })],
    })

    const chip = wrapper.find('[data-role="assignee-chip"]')
    expect(chip.exists()).toBe(true)
    await chip.trigger('click')

    expect(wrapper.emitted('assignee-click')).toBeTruthy()
  })

  it('emits assignee-click when an owner clicks the chip', async () => {
    const wrapper = mountCard({
      task: task({ id: 1, assigneeId: null }),
      callerRole: 'owner',
      members: [],
    })

    const chip = wrapper.find('[data-role="assignee-chip"]')
    expect(chip.exists()).toBe(true)
    await chip.trigger('click')

    expect(wrapper.emitted('assignee-click')).toBeTruthy()
  })
})
