<script setup lang="ts">
import { onMounted, ref } from 'vue'

const emit = defineEmits<{
  credential: [idToken: string]
  error: [message: string]
}>()

const DEFAULT_PUBLIC_GOOGLE_CLIENT_ID =
  '1002651523497-bmo9lj9in0jeoajq8e8el188lp5d9cmb.apps.googleusercontent.com'
const clientId =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ||
  DEFAULT_PUBLIC_GOOGLE_CLIENT_ID
const buttonContainer = ref<HTMLElement | null>(null)
const ready = ref(false)

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleIdentityGlobal {
  accounts?: {
    id?: {
      initialize: (config: {
        auto_select?: boolean
        callback: (response: GoogleCredentialResponse) => void
        cancel_on_tap_outside?: boolean
        client_id: string
      }) => void
      renderButton: (
        parent: HTMLElement,
        options: {
          locale?: string
          logo_alignment?: 'center' | 'left'
          shape?: 'circle' | 'pill' | 'rectangular' | 'square'
          size?: 'large' | 'medium' | 'small'
          text?: 'continue_with' | 'signin' | 'signin_with' | 'signup_with'
          theme?: 'filled_black' | 'filled_blue' | 'outline'
          type?: 'icon' | 'standard'
          width?: number
        },
      ) => void
    }
  }
}

function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  const existing = (window as unknown as { google?: GoogleIdentityGlobal }).google
  if (existing?.accounts?.id) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const scriptId = 'google-gsi-client'
    const current = document.getElementById(scriptId) as HTMLScriptElement | null
    if (current) {
      current.addEventListener('load', () => resolve(), { once: true })
      current.addEventListener('error', () => reject(new Error('GIS load failed')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = scriptId
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('GIS load failed'))
    document.head.appendChild(script)
  })
}

onMounted(async () => {
  if (!clientId || !buttonContainer.value) return
  try {
    await loadGisScript()
    const google = (window as unknown as { google?: GoogleIdentityGlobal }).google
    if (!google?.accounts?.id || !buttonContainer.value) return

    google.accounts.id.initialize({
      auto_select: false,
      callback: (response) => {
        if (response.credential) {
          emit('credential', response.credential)
        } else {
          emit('error', 'دریافت توکن گوگل ناموفق بود')
        }
      },
      cancel_on_tap_outside: true,
      client_id: clientId,
    })

    const containerWidth = Math.min(Math.max(buttonContainer.value.clientWidth || 340, 260), 380)
    google.accounts.id.renderButton(buttonContainer.value, {
      locale: 'fa',
      logo_alignment: 'center',
      shape: 'pill',
      size: 'large',
      text: 'continue_with',
      theme: 'outline',
      type: 'standard',
      width: containerWidth,
    })
    ready.value = true
  } catch {
    emit('error', 'بارگذاری سرویس ورود با گوگل ممکن نشد')
  }
})
</script>

<template>
  <div v-if="clientId" class="google-auth-wrapper" dir="ltr">
    <div class="google-auth-shell" :class="{ 'is-ready': ready }">
      <div ref="buttonContainer" class="google-auth-button" />
    </div>
    <!-- Divider hidden while Phone OTP login is temporarily commented out
    <div v-if="ready" class="auth-divider" dir="rtl">
      <span class="auth-divider-line" />
      <span class="auth-divider-text">یا</span>
      <span class="auth-divider-line" />
    </div>
    -->
  </div>
</template>

<style scoped>
.google-auth-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4, 1rem);
  width: 100%;
}

.google-auth-shell {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  min-height: 48px;
  padding: 6px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.04);
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.google-auth-shell.is-ready:hover {
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 10px 28px -12px rgba(45, 212, 191, 0.45);
  transform: translateY(-1px);
}

.google-auth-button {
  display: flex;
  justify-content: center;
  width: 100%;
  min-height: 44px;
}

.auth-divider {
  display: flex;
  align-items: center;
  gap: var(--space-3, 0.75rem);
  width: 100%;
}

.auth-divider-line {
  flex: 1;
  height: 1px;
  background: var(--surface-border, rgba(255, 255, 255, 0.1));
}

.auth-divider-text {
  font-size: var(--text-xs, 0.75rem);
  color: var(--text-muted, rgba(255, 255, 255, 0.55));
}
</style>
