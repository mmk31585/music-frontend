import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useUserAuthStore } from '@/stores'

import type { NavItem, NavSection } from './types'

import { navSections } from './navigation'

export function useNavigation() {
  const route = useRoute()
  const authStore = useUserAuthStore()

  function isItemVisible(item: NavItem): boolean {
    if (item.permissions === 'admin' && !authStore.isAdmin) return false
    if (item.permissions === 'auth' && !authStore.isAuthenticated) return false
    if (item.future) return false
    return true
  }

  const visibleSections = computed<NavSection[]>(() => {
    return navSections
      .map((section) => ({
        ...section,
        items: section.items.filter(isItemVisible).map((item) => ({
          ...item,
          children: item.children?.filter(isItemVisible),
        })),
      }))
      .filter((section) => section.items.length > 0)
  })

  const activeNavId = computed(() => {
    const path = route.path
    for (const section of navSections) {
      for (const item of section.items) {
        if (item.children?.length) {
          for (const child of item.children) {
            if (!child.to) continue
            if (child.to === '/' ? path === '/' : path.startsWith(child.to)) {
              return child.id
            }
          }
        }
        if (!item.to) continue
        if (item.to === '/' ? path === '/' : path.startsWith(item.to)) {
          return item.id
        }
      }
    }
    return null
  })

  return { activeNavId, visibleSections }
}
