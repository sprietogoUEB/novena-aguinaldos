type FullscreenRoot = HTMLElement & { webkitRequestFullscreen?: () => void }
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element
  webkitExitFullscreen?: () => void
}

const doc = document as FullscreenDocument
export const isFullscreen = () => Boolean(doc.fullscreenElement || doc.webkitFullscreenElement)

export async function fullscreen(enable: boolean) {
  try {
    if (enable && !isFullscreen()) {
      const root = doc.documentElement as FullscreenRoot
      if (root.requestFullscreen) await root.requestFullscreen()
      else root.webkitRequestFullscreen?.()
      if (isFullscreen()) {
        const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> }
        await orientation?.lock?.('landscape')
      }
    } else if (!enable && isFullscreen()) {
      if (doc.exitFullscreen) await doc.exitFullscreen()
      else doc.webkitExitFullscreen?.()
    }
  } catch { /* The fixed stage also works in a browser window. */ }
}

export const portrait = matchMedia('(orientation: portrait) and (max-width: 820px) and (pointer: coarse)')

export function observePortrait(listener: () => void) {
  if (portrait.addEventListener) portrait.addEventListener('change', listener)
  else portrait.addListener(listener)
}
