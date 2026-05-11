import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AssigneeSelect from '../../src/components/AssigneeSelect.vue'
import type { ProjectMember } from '../../src/api/types'

function member(over: Partial<ProjectMember> = {}): ProjectMember {
  return {
    userId: 1,
    email: 'a@example.com',
    role: 'editor',
    joinedAt: '2026-05-11T00:00:00Z',
    ...over,
  }
}

describe('AssigneeSelect', () => {
  it('emits change(userId) when a member option is clicked', async () => {
    const wrapper = mount(AssigneeSelect, {
      props: {
        value: null,
        members: [
          member({ userId: 10, email: 'jane@example.com' }),
          member({ userId: 11, email: 'sam@example.com' }),
        ],
      },
    })

    const option = wrapper.find('[data-option="member-11"]')
    expect(option.exists()).toBe(true)
    await option.trigger('click')

    const events = wrapper.emitted('change')
    expect(events).toBeTruthy()
    expect(events![0]).toEqual([11])
  })

  it('emits change(null) when the Unassigned option is clicked', async () => {
    const wrapper = mount(AssigneeSelect, {
      props: {
        value: 10,
        members: [member({ userId: 10, email: 'jane@example.com' })],
      },
    })

    const unassigned = wrapper.find('[data-option="unassigned"]')
    expect(unassigned.exists()).toBe(true)
    await unassigned.trigger('click')

    const events = wrapper.emitted('change')
    expect(events).toBeTruthy()
    expect(events![0]).toEqual([null])
  })

  it('marks the currently-selected option', () => {
    const wrapper = mount(AssigneeSelect, {
      props: {
        value: 11,
        members: [
          member({ userId: 10, email: 'jane@example.com' }),
          member({ userId: 11, email: 'sam@example.com' }),
        ],
      },
    })

    const selected = wrapper.find('[data-option="member-11"]')
    expect(selected.classes()).toContain('option--selected')
  })
})
