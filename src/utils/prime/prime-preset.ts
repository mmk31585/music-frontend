import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/**
 * Muse App Preset — extends PrimeVue Aura theme to match Muse design tokens.
 *
 * All component overrides reference CSS variables from main.css so they
 * automatically adapt to dark/light mode and dynamic album colors.
 */
export const AppPreset = definePreset(Aura, {
  components: {
    accordion: {
      content: {},
      root: {
        transitionDuration: '0.15s',
      },
    },
    badge: {
      root: {
        borderRadius: '9999px',
        fontSize: '0.7rem',
        fontWeight: '700',
        height: '1.25rem',
        minWidth: '1.25rem',
      },
    },
    button: {
      contrast: {
        background: 'var(--surface-900)',
        color: 'var(--text-primary)',
        hoverBackground: 'var(--surface-800)',
      },
      danger: {
        background: 'var(--danger)',
        color: '#ffffff',
        hoverBackground: 'var(--danger-hover)',
      },
      ghost: {
        activeBackground: 'var(--surface-active)',
        activeColor: 'var(--text-primary)',
        background: 'transparent',
        color: 'var(--text-secondary)',
        hoverBackground: 'var(--surface-hover)',
        hoverColor: 'var(--text-primary)',
      },
      info: {
        background: 'var(--info)',
        color: '#ffffff',
        hoverBackground: 'var(--info-hover)',
      },
      outlined: {
        activeBackground: 'var(--surface-active)',
        activeBorderColor: 'var(--accent)',
        activeColor: 'var(--accent)',
        background: 'transparent',
        borderColor: 'var(--border-strong)',
        color: 'var(--text-secondary)',
        hoverBackground: 'var(--surface-hover)',
        hoverBorderColor: 'var(--accent)',
        hoverColor: 'var(--accent)',
      },
      primary: {
        activeBackground: 'var(--accent-active)',
        activeBorderColor: 'transparent',
        activeColor: 'var(--accent-text)',
        background: 'var(--accent)',
        borderColor: 'transparent',
        color: 'var(--accent-text)',
        hoverBackground: 'var(--accent-hover)',
        hoverBorderColor: 'transparent',
        hoverColor: 'var(--accent-text)',
      },
      root: {
        borderRadius: '9999px',
        fontWeight: '600',
        padding: '0.625rem 1.5rem',
        transitionDuration: '0.15s',
        transitionProperty: 'background, color, border-color, box-shadow, transform',
        transitionTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
      },
      secondary: {
        activeBackground: 'var(--surface-4)',
        activeBorderColor: 'var(--border-strong)',
        activeColor: 'var(--text-primary)',
        background: 'var(--surface-2)',
        borderColor: 'var(--border-default)',
        color: 'var(--text-secondary)',
        hoverBackground: 'var(--surface-3)',
        hoverBorderColor: 'var(--border-strong)',
        hoverColor: 'var(--text-primary)',
      },
      success: {
        background: 'var(--success)',
        color: '#ffffff',
        hoverBackground: 'var(--success-hover)',
      },
      text: {
        activeBackground: 'var(--accent-muted)',
        activeColor: 'var(--accent)',
        background: 'transparent',
        color: 'var(--accent)',
        hoverBackground: 'var(--accent-subtle)',
        hoverColor: 'var(--accent)',
      },
      warn: {
        background: 'var(--warning)',
        color: '#000000',
        hoverBackground: 'var(--warning-hover)',
      },
    } as any,
    calendar: {
      dropdown: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
      },
      root: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-md)',
      },
    },
    checkbox: {
      root: {
        background: 'var(--surface-active)',
        borderColor: 'var(--border-strong)',
        borderRadius: 'var(--radius-sm)',
        checkedBackground: 'var(--accent)',
        checkedBorderColor: 'var(--accent)',
        height: '1.25rem',
        hoverBorderColor: 'var(--accent)',
        width: '1.25rem',
      },
    },
    chip: {
      root: {
        borderRadius: '9999px',
        paddingX: '0.75rem',
        paddingY: '0.25rem',
      },
    },
    confirmPopup: {
      root: {
        backdropFilter: 'blur(16px)',
        background: 'var(--surface-popover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        shadow: 'var(--shadow-dialog)',
      },
    },
    datatable: {
      bodyCell: {
        padding: '0.75rem 1rem',
      },
      headerCell: {
        color: 'var(--text-tertiary)',
        padding: '0.625rem 1rem',
      },
    },
    dialog: {
      mask: {
        backdropFilter: 'blur(4px)',
        background: 'var(--bg-overlay)',
      },
      root: {
        backdropFilter: 'blur(32px)',
        background: 'var(--surface-popover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-xl)',
        shadow: 'var(--shadow-dialog)',
      },
    } as any,
    dropdown: {
      item: {
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        focusBackground: 'var(--surface-hover)',
        focusColor: 'var(--text-primary)',
      },
      panel: {
        background: 'var(--surface-popover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        shadow: 'var(--shadow-floating)',
      },
      root: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-primary)',
        focusBorderColor: 'var(--accent)',
        hoverBorderColor: 'var(--border-strong)',
      },
    },
    inputswitch: {
      root: {
        background: 'var(--surface-active)',
        checkedBackground: 'var(--accent)',
        height: '1.5rem',
        width: '2.5rem',
      },
    },
    inputtext: {
      colorScheme: {
        dark: {
          root: {
            background: 'var(--surface-hover)',
          },
        },
      },
      root: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-primary)',
        focusBorderColor: 'var(--accent)',
        hoverBorderColor: 'var(--border-strong)',
        paddingX: '0.875rem',
        paddingY: '0.625rem',
        placeholderColor: 'var(--text-muted)',
        transitionDuration: '0.15s',
      },
    },
    menu: {
      item: {
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        focusBackground: 'var(--surface-hover)',
        focusColor: 'var(--text-primary)',
      },
      root: {
        background: 'var(--surface-popover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        padding: '4px',
        shadow: 'var(--shadow-floating)',
      },
    } as any,
    menubar: {
      item: {
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        focusBackground: 'var(--surface-hover)',
        focusColor: 'var(--text-primary)',
      },
      root: {
        background: 'var(--surface-1)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        padding: '4px 8px',
      },
    },
    paginator: {
      activePage: {
        background: 'var(--accent)',
        color: 'var(--accent-text)',
      },
      pageButton: {
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        hoverColor: 'var(--text-primary)',
      },
      root: {
        background: 'transparent',
        borderColor: 'var(--border-subtle)',
      },
    } as any,
    panel: {
      header: {
        borderColor: 'var(--border-subtle)',
      },
      root: {
        background: 'var(--surface-1)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
      },
    },
    progressbar: {
      root: {
        background: 'var(--surface-3)',
        borderRadius: '999px',
        height: '6px',
      },
      value: {
        background: 'var(--accent)',
      },
    },
    select: {
      root: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-primary)',
        focusBorderColor: 'var(--accent)',
        hoverBorderColor: 'var(--border-strong)',
      },
    },
    skeleton: {
      root: {
        background: 'var(--surface-2)',
        borderRadius: 'var(--radius-md)',
      },
    },
    slider: {
      root: {
        handle: {
          background: 'var(--text-primary)',
          borderColor: 'var(--accent)',
          borderRadius: '999px',
          height: '14px',
          width: '14px',
        },
        range: {
          background: 'var(--accent)',
          borderRadius: '999px',
        },
        track: {
          background: 'var(--surface-3)',
          borderRadius: '999px',
          height: '4px',
        },
      },
    } as any,
    speeddial: {
      button: {
        background: 'var(--surface-elevated)',
        borderColor: 'var(--border-default)',
        borderRadius: '9999px',
        color: 'var(--text-primary)',
        hoverBackground: 'var(--accent)',
        hoverColor: 'var(--accent-text)',
        shadow: 'var(--shadow-floating)',
      },
    } as any,
    tabs: {
      tab: {
        activeBorderColor: 'var(--accent)',
        activeColor: 'var(--accent)',
        color: 'var(--text-tertiary)',
        fontWeight: '500',
      },
      tablist: {
        borderColor: 'var(--border-default)',
      },
    },
    textarea: {
      root: {
        background: 'var(--surface-hover)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-primary)',
        focusBorderColor: 'var(--accent)',
        hoverBorderColor: 'var(--border-strong)',
        paddingX: '0.875rem',
        paddingY: '0.625rem',
        placeholderColor: 'var(--text-muted)',
      },
    },
    toast: {
      root: {
        backdropFilter: 'blur(24px)',
        background: 'var(--surface-elevated)',
        borderColor: 'var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        shadow: 'var(--shadow-elevated)',
      } as any,
    },
    tooltip: {
      root: {
        background: 'var(--surface-4)',
        borderRadius: 'var(--radius-sm)',
        color: 'var(--text-primary)',
        shadow: 'var(--shadow-floating)',
      },
    },
    tree: {
      node: {
        borderRadius: 'var(--radius-md)',
        color: 'var(--text-secondary)',
        focusBackground: 'var(--surface-hover)',
      },
      root: {
        background: 'transparent',
        borderColor: 'var(--border-default)',
      },
    } as any,
  },
  semantic: {
    colorScheme: {
      dark: {
        surface: {
          0: '#ffffff',
          50: '{slate.50}',
          100: '{slate.100}',
          200: '{slate.200}',
          300: '{slate.300}',
          400: '{slate.400}',
          500: '{slate.500}',
          600: '{slate.600}',
          700: '{slate.700}',
          800: '{slate.800}',
          900: '{slate.900}',
          950: '{slate.950}',
        },
      },
      light: {
        surface: {
          0: '#ffffff',
          50: '{zinc.50}',
          100: '{zinc.100}',
          200: '{zinc.200}',
          300: '{zinc.300}',
          400: '{zinc.400}',
          500: '{zinc.500}',
          600: '{zinc.600}',
          700: '{zinc.700}',
          800: '{zinc.800}',
          900: '{zinc.900}',
          950: '{zinc.950}',
        },
      },
    },
    primary: {
      50: '{emerald.50}',
      100: '{emerald.100}',
      200: '{emerald.200}',
      300: '{emerald.300}',
      400: '{emerald.400}',
      500: '{emerald.500}',
      600: '{emerald.600}',
      700: '{emerald.700}',
      800: '{emerald.800}',
      900: '{emerald.900}',
      950: '{emerald.950}',
    },
  },
})
