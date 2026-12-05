import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PhoneStep from '@/components/auth/PhoneStep.vue'

function mountPhoneStep(props: any = {}) {
  return mount(PhoneStep, {
    props: {
      modelValue: '',
      sending: false,
      error: null,
      apiError: null,
      inviteCodeRequired: false,
      inviteCode: '',
      inviteCodeError: null,
      ...props,
    },
    global: {
      stubs: {
        Button: { template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>', props: ['disabled', 'loading'] },
      },
    },
  })
}

describe('PhoneStep', () => {
  it('renders phone input with inputmode tel and dir ltr', () => {
    const wrapper = mountPhoneStep()
    const input = wrapper.find('input#otp-phone')
    expect(input.exists()).toBe(true)
    expect(input.attributes('inputmode')).toBe('tel')
    expect(input.attributes('dir')).toBe('ltr')
  })

  it('converts Persian digits to English and strips spaces on input', async () => {
    const wrapper = mountPhoneStep()
    const input = wrapper.find('input#otp-phone')
    await input.setValue('۰۹۱۲ ۳۴۵ ۶۷۸۹')
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('09123456789')
  })

  it('converts Arabic digits to English', async () => {
    const wrapper = mountPhoneStep()
    const input = wrapper.find('input#otp-phone')
    await input.setValue('٠٩١٢٣٤٥٦٧٨٩')
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('09123456789')
  })

  it('distributes pasted code by stripping spaces', async () => {
    const wrapper = mountPhoneStep()
    const input = wrapper.find('input#otp-phone')
    await input.trigger('paste', {
      clipboardData: { getData: () => '0912 345 6789' },
    })
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('09123456789')
  })

  it('disables send button when phone is invalid', () => {
    const wrapper = mountPhoneStep({ modelValue: '09123' })
    const button = wrapper.findComponent({ name: 'Button' })
    expect(button.attributes('disabled')).toBeDefined()
  })

  it('enables send button when phone is valid', () => {
    const wrapper = mountPhoneStep({ modelValue: '09123456789' })
    const button = wrapper.findComponent({ name: 'Button' })
    expect(button.attributes('disabled')).toBeUndefined()
  })

  it('emits submit on valid form submit', async () => {
    const wrapper = mountPhoneStep({ modelValue: '09123456789' })
    await wrapper.find('form').trigger('submit.prevent')
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('shows invite code field only when required', () => {
    const wrapper = mountPhoneStep({ inviteCodeRequired: false })
    expect(wrapper.find('#otp-invite-code').exists()).toBe(false)

    const wrapper2 = mountPhoneStep({ inviteCodeRequired: true })
    expect(wrapper2.find('#otp-invite-code').exists()).toBe(true)
  })

  it('emits invite code update on input', async () => {
    const wrapper = mountPhoneStep({ inviteCodeRequired: true, inviteCode: '' })
    const input = wrapper.find('#otp-invite-code')
    await input.setValue('ABC123')
    expect(wrapper.emitted('update:inviteCode')?.[0][0]).toBe('ABC123')
  })

  it('shows error message when provided', () => {
    const wrapper = mountPhoneStep({ error: 'شماره نامعتبر است' })
    expect(wrapper.text()).toContain('شماره نامعتبر است')
  })

  it('emits back-to-login when back link clicked', async () => {
    const wrapper = mountPhoneStep()
    await wrapper.find('.otp-footer button').trigger('click')
    expect(wrapper.emitted('back-to-login')).toHaveLength(1)
  })
})
