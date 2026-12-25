import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('useTheme — Direction A design token drift guard', () => {
  beforeEach(() => {
    document.documentElement.className = ''
    document.documentElement.removeAttribute('style')
    localStorage.clear()
    vi.stubGlobal('matchMedia', () => ({
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(),
      matches: true,
      media: '(prefers-color-scheme: dark)',
      onchange: null,
      removeEventListener: vi.fn(),
      removeListener: vi.fn(),
    }))
  })

  it('defaults to Direction A turquoise (#2dd4bf), never legacy Spotify green (#1db954)', async () => {
    const { DEFAULT_THEME, useTheme } = await import('@/composables/useTheme')
    expect(DEFAULT_THEME.primary).toBe('turquoise')

    const { defaultTheme, primaryPalettes } = useTheme()
    expect(defaultTheme.primary).toBe('turquoise')

    const turquoise = primaryPalettes.turquoise
    expect(turquoise).toBeDefined()
    expect(turquoise!['500']?.toLowerCase()).toBe('#2dd4bf')
    expect(turquoise!['400']?.toLowerCase()).toBe('#5eead4')
    expect(turquoise!['600']?.toLowerCase()).toBe('#14b8a6')
    expect(turquoise!['950']?.toLowerCase()).toBe('#042f2e')
    expect(turquoise!['500']?.toLowerCase()).not.toBe('#1db954')
    expect(turquoise!['500']?.toLowerCase()).not.toBe('#10b981')
  })
})
