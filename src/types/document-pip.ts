export interface DocumentPictureInPicture {
  addEventListener: (
    type: 'enter',
    listener: (event: DocumentPictureInPictureEvent) => void,
    options?: AddEventListenerOptions | boolean,
  ) => void
  removeEventListener: (
    type: 'enter',
    listener: (event: DocumentPictureInPictureEvent) => void,
    options?: boolean | EventListenerOptions,
  ) => void
  requestWindow: (options?: DocumentPictureInPictureOptions) => Promise<Window>
  window: null | Window
}

export interface DocumentPictureInPictureEvent extends Event {
  window: Window
}

export interface DocumentPictureInPictureOptions {
  disallowReturnToOpener?: boolean
  height?: number
  preferInitialWindowPlacement?: boolean
  width?: number
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture
  }
}
