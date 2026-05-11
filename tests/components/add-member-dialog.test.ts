import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const addMember = vi.fn()

vi.mock('../../src/stores/projects', () => ({
  useProjectsStore: () => ({
    addMember,
    error: null,
  }),
}))

import AddMemberDialog from '../../src/components/AddMemberDialog.vue'

beforeEach(() => {
  addMember.mockReset()
})

describe('AddMemberDialog', () => {
  it('calls store.addMember with email + role on submit', async () => {
    addMember.mockResolvedValue(undefined)
    const wrapper = mount(AddMemberDialog, { props: { projectId: 42 } })

    const input = wrapper.find('input[type="email"]')
    expect(input.exists()).toBe(true)
    await input.setValue('jane@example.com')

    const select = wrapper.find('select')
    expect(select.exists()).toBe(true)
    await select.setValue('viewer')

    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(addMember).toHaveBeenCalledWith(42, 'jane@example.com', 'viewer')
  })

  it('emits "close" after a successful submit', async () => {
    addMember.mockResolvedValue(undefined)
    const wrapper = mount(AddMemberDialog, { props: { projectId: 42 } })
    await wrapper.find('input[type="email"]').setValue('jane@example.com')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('surfaces a UX-friendly 404 message when the email does not match a registered user', async () => {
    const err: { isAxiosError: true; response: { status: number; data: { message: string } } } = {
      isAxiosError: true,
      response: { status: 404, data: { message: 'user not found' } },
    }
    addMember.mockRejectedValue(err)

    const wrapper = mount(AddMemberDialog, { props: { projectId: 42 } })
    await wrapper.find('input[type="email"]').setValue('ghost@example.com')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(wrapper.text()).toContain('No registered user with that email')
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('emits "close" without calling store.addMember when Cancel is clicked', async () => {
    const wrapper = mount(AddMemberDialog, { props: { projectId: 42 } })
    const cancel = wrapper.find('[data-action="cancel"]')
    expect(cancel.exists()).toBe(true)
    await cancel.trigger('click')

    expect(addMember).not.toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeTruthy()
  })
})
