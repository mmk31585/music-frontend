/**
 * Unified context menu type contract.
 *
 * Both the desktop floating menu and the mobile bottom action sheet
 * consume this same structure. One source of truth, two presentations.
 */

// ── Actions ────────────────────────────────────────────────────────

export interface ContextMenuAction {
  /** The action callback. */
  action: () => void
  /** Optional badge / counter shown on the right (e.g. "12 songs", "3 playlists"). */
  badge?: string
  /** Checked state — toggled-on indicator (filled heart, checkmark, etc.). */
  checked?: boolean
  /** Danger style — destructive actions (delete, remove, report, block). */
  danger?: boolean
  /** Disabled state — action exists but is currently unavailable. */
  disabled?: boolean
  /** If true, the action is hidden (context-aware visibility). */
  hidden?: boolean
  /** Lucide icon name string (rendered by the component). */
  icon: string
  /** Unique identifier (used for keyboard navigation, typeahead, and testing). */
  id: string
  /** Display label (supports Persian and English). */
  label: string
  /** If true, a visual separator is rendered BEFORE this action. */
  separator?: boolean
  /** Optional keyboard shortcut hint shown on the right (e.g. "S", "Ctrl+C"). */
  shortcut?: string
  /** Optional subtitle shown below the label (e.g. "Artist page", "Lossless"). */
  subtitle?: string
}

// ── Sections ───────────────────────────────────────────────────────

export interface ContextMenuHeader {
  albumId?: number | string
  albumName?: string
  artistId?: number | string
  artistName: string
  coverUrl?: string
  duration?: number
  explicit?: boolean
  isDownloaded?: boolean
  isHighQuality?: boolean
  isLiked?: boolean
  isPlaying?: boolean
  title: string
}

// ── Header (premium track info) ────────────────────────────────────

export interface ContextMenuPosition {
  x: number
  y: number
}

// ── Positioning ────────────────────────────────────────────────────

export interface ContextMenuProps {
  /** Dynamic album accent color for hover tints and focus rings. */
  accentColor?: string
  /** Optional HTML element to anchor the menu to (e.g. overflow button). */
  anchorEl?: HTMLElement | null
  /** Accessible label for the menu. */
  ariaLabel?: string
  /** Optional premium header shown at the top (track info). */
  header?: ContextMenuHeader
  /** Cursor / anchor position (desktop only). */
  position?: ContextMenuPosition
  /** Ordered sections of actions to render. */
  sections: ContextMenuSection[]
  /** Whether the menu is visible. Use v-model:visible for two-way binding. */
  visible: boolean
}

// ── Component props ────────────────────────────────────────────────

export interface ContextMenuSection {
  /** Unique section id (used for keying). */
  id: string
  /** Ordered list of actions in this section. */
  items: ContextMenuAction[]
  /** Section header label (e.g. "PLAYBACK", "LIBRARY"). Rendered as 11px uppercase. */
  label?: string
}
