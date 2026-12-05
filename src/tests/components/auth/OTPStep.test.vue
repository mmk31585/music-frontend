import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import OTPStep from '@/components/auth/OTPStep.vue'

function mountOTPStep(props: any = {}) {
  return mount(OTPStep, {
    props: {
      modelValue: '',
      sending: false,
      resendCountdown: 0,
      resendDisabled: false,
      error: null,
      remainingAttempts: null,
      ...props,
    },
    global: {
      stubs: {
        Button: { template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>', props: ['disabled', 'loading'] },
      },
    },
  })
}

describe('OTPStep', () => {
  it('renders 6 OTP boxes', () => {
    const wrapper = mountOTPStep()
    expect(wrapper.findAll('[data-otp-box]')).toHaveLength(6)
  })

  it('entering 6 digits auto-submits', async () => {
    const wrapper = mountOTPStep()
    const boxes = wrapper.findAll('[data-otp-box]')
    for (const box of boxes) {
      await box.setValue('1')
    }
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('111111')
  })

  it('paste distributes full code across boxes', async () => {
    const wrapper = mountOTPStep()
    const hidden = wrapper.find('.otp-hidden-input')
    await hidden.trigger('paste', {
      clipboardData: { getData: () => '123456' },
    })
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('123456')
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('converts Persian digits on input', async () => {
    const wrapper = mountOTPStep()
    const box = wrapper.find('[data-otp-box="1"]')
    await box.setValue('۱')
    expect(wrapper.emitted('update:modelValue')?.[0][0]).toBe('1')
  })

  it('backspace on empty box does not throw', async () => {
    const wrapper = mountOTPStep()
    const box2 = wrapper.find('[data-otp-box="2"]')
    await box2.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.find('[data-otp-box="1"]').exists()).toBe(true)
  })

  it('disables resend during countdown', () => {
    const wrapper = mountOTPStep({ resendCountdown: 30 })
    const btn = wrapper.find('.resend-btn')
    expect(btn.attributes('disabled')).toBeDefined()
  })

  it('enables resend after countdown', () => {
    const wrapper = mountOTPStep({ resendCountdown: 0 })
    const btn = wrapper.find('.resend-btn')
    expect(btn.attributes('disabled')).toBeUndefined()
  })

  it('emits resend when resend button clicked', async () => {
    const wrapper = mountOTPStep({ resendCountdown: 0 })
    await wrapper.find('.resend-btn').trigger('click')
    expect(wrapper.emitted('resend')).toHaveLength(1)
  })

  it('emits change-number when change number clicked', async () => {
    const wrapper = mountOTPStep()
    await wrapper.find('.change-number').trigger('click')
    expect(wrapper.emitted('change-number')).toHaveLength(1)
  })

  it('shows remaining attempts', () => {
    const wrapper = mountOTPStep({ remainingAttempts: 3 })
    expect(wrapper.text()).toContain('3')
  })

  it('shows error message', () => {
    const wrapper = mountOTPStep({ error: 'کد نامعتبر است' })
    expect(wrapper.text()).toContain('کد نامعتبر است')
  })
})
