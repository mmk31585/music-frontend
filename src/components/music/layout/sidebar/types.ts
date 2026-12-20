import type { Component } from 'vue'

export interface NavItem {
  badge?: number | string
  badgeVariant?: 'count' | 'default' | 'new'
  children?: NavItem[]
  future?: boolean
  icon: Component
  id: string
  label: string
  permissions?: 'admin' | 'auth'
  section: NavSectionId
  to?: string
}

export interface NavSection {
  id: NavSectionId
  items: NavItem[]
  label: string
}

export type NavSectionId =
  | 'ai'
  | 'community'
  | 'creator'
  | 'discover'
  | 'main'
  | 'settings'
  | 'your-music'
