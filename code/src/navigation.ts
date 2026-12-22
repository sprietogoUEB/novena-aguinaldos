const legacy: Record<number, string> = {
  8: 'Back', 13: 'Enter', 19: 'ArrowUp', 20: 'ArrowDown', 21: 'ArrowLeft',
  22: 'ArrowRight', 23: 'Enter', 27: 'Escape', 32: ' ', 33: 'PageUp',
  34: 'PageDown', 35: 'End', 36: 'Home', 37: 'ArrowLeft', 38: 'ArrowUp',
  39: 'ArrowRight', 40: 'ArrowDown', 70: 'f', 461: 'Back', 10009: 'Back',
}

export function keyOf(event: KeyboardEvent): string {
  if ([461, 10009].includes(event.keyCode)) return 'Back'
  const aliases: Record<string, string> = {
    GoBack: 'Back', BrowserBack: 'Back', Backspace: 'Back', Return: 'Back',
    OK: 'Enter', Accept: 'Enter', Select: 'Enter', Spacebar: ' ',
    Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown',
  }
  return aliases[event.key] ?? (event.key && event.key !== 'Unidentified' ? event.key : legacy[event.keyCode] ?? '')
}

export function musicDirection(event: KeyboardEvent, key: string, page: Element) {
  const focused = page.contains(document.activeElement) ? document.activeElement as HTMLElement : null
  if (key === 'Enter' && event.key !== 'Enter' && focused?.dataset.musicCell) {
    event.preventDefault()
    if (!event.repeat) focused.click()
    return true
  }
  const directions: Record<string, [number, number]> = {
    ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0],
  }
  const direction = directions[key]
  if (!direction) return false
  event.preventDefault()
  const [row, column] = (focused?.dataset.musicCell ?? '0,0').split(',').map(Number)
  const target = focused ? `${row + direction[0]},${column + direction[1]}` : '0,0'
  page.querySelector<HTMLElement>(`[data-music-cell="${target}"]`)?.focus()
  return true
}

export function setupDirection(event: KeyboardEvent, key: string, controls: HTMLElement[]) {
  const index = controls.indexOf(document.activeElement as HTMLElement)
  const target = controls[index]
  if (key === 'Enter' && event.key !== 'Enter' && target instanceof HTMLButtonElement) {
    event.preventDefault()
    if (!event.repeat) target.click()
    return
  }
  if (!key.startsWith('Arrow')) return
  if (target instanceof HTMLInputElement && ['ArrowLeft', 'ArrowRight'].includes(key)) {
    if (event.key !== key) {
      event.preventDefault()
      if (key === 'ArrowLeft') target.stepDown()
      else target.stepUp()
      target.dispatchEvent(new Event('input', { bubbles: true }))
    }
    return
  }
  event.preventDefault()
  let next = index
  if (index < 0) next = 0
  else if (index < 9) {
    if (key === 'ArrowLeft' && index % 3 > 0) next--
    if (key === 'ArrowRight' && index % 3 < 2) next++
    if (key === 'ArrowUp' && index >= 3) next -= 3
    if (key === 'ArrowDown') next = Math.min(9, index + 3)
  } else if (key === 'ArrowUp') next = index === 9 ? 7 : index - 1
  else if (key === 'ArrowDown') next = index + 1
  else if (index >= 11) next = index + (key === 'ArrowLeft' ? -1 : 1)
  controls[Math.max(index >= 11 && ['ArrowLeft', 'ArrowRight'].includes(key) ? 11 : 0, Math.min(controls.length - 1, next))]?.focus()
}
