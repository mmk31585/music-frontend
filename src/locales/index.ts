import { createI18n } from 'vue-i18n'

import en from './en.json'
import fa from './fa.json'

export type Locale = 'en' | 'fa'

export const SUPPORTED_LOCALES: Locale[] = ['fa', 'en']
export const DEFAULT_LOCALE: Locale = 'fa'

export const i18n = createI18n({
  fallbackLocale: 'en',
  legacy: false,
  locale: DEFAULT_LOCALE,
  messages: {
    en,
    fa,
  },
})

export default i18n
