/**
 * Lightweight typed bridge for the Tauri 2 Linux desktop shell.
 * Safely no-ops on web browsers and Capacitor mobile builds.
 */
interface TauriInternals {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>
}

export function isTauriDesktop(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean((window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__)
}

export function quitDesktopApp(): void {
  void invokeDesktop('quit_app')
}

export function updateDesktopWindowTitle(title?: string, artist?: string): void {
  if (!isTauriDesktop()) return
  const label =
    title && artist ? `${title} — ${artist} | MUSE` : title ? `${title} | MUSE` : 'MUSE — پلتفرم موسیقی'
  void invokeDesktop('set_window_title', { title: label })
}

async function invokeDesktop(cmd: string, args?: Record<string, unknown>): Promise<void> {
  if (!isTauriDesktop()) return
  try {
    const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__
    await internals?.invoke?.(cmd, args)
  } catch {
    // Non-blocking: ignore IPC errors
  }
}
