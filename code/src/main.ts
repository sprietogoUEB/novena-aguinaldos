import '@fontsource/noto-serif/latin-400.css'
import '@fontsource/noto-serif/latin-600.css'
import '@fontsource/noto-serif/latin-700.css'
import '@fontsource/noto-serif/latin-400-italic.css'
import './style.css'
import { bogotaDate, dateToDay, roman, slidesFor, type Slide } from './content'
import { fullscreen, isFullscreen, observePortrait, portrait } from './display'
import { Media } from './media'
import { keyOf, musicDirection, setupDirection } from './navigation'
import { save, settingsFor } from './settings'
import { closingView, element, imageBackground, slideView } from './view'

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = `
  <section id="setup" aria-labelledby="setup-title">
    <div class="setup-panel">
      <header class="setup-header">
        <h1 id="setup-title">Novena de<br>Aguinaldos</h1>
        <p>Que Jesús nazca en nuestro corazón.</p>
      </header>
      <div class="days-section">
        <h2 id="days-label">Día de la novena</h2>
        <div class="days" role="group" aria-labelledby="days-label"></div>
      </div>
      <div class="audio-settings">
        <button id="music" type="button" role="switch" aria-checked="true">
          <span>«Ven, ven, ven»<small>Después de cada gozo</small></span>
          <span class="switch" aria-hidden="true"></span>
        </button>
        <label for="volume">Volumen <output for="volume"></output></label>
        <input id="volume" type="range" min="0" max="100" step="5">
      </div>
      <div class="actions">
        <button id="start" type="button">Comenzar <i class="chevron" aria-hidden="true"></i></button>
        <button id="resume" type="button" hidden>Reanudar</button>
      </div>
    </div>
  </section>
  <section id="presentation" tabindex="-1" aria-label="Presentación de la novena" hidden>
    <div id="stage"></div>
    <nav class="toolbar" aria-label="Controles de presentación">
      <button id="menu" class="subtle" type="button">Menú</button>
      <div class="transport">
        <button id="prev" type="button" aria-label="Diapositiva anterior"><i class="chevron left" aria-hidden="true"></i></button>
        <span id="position" aria-live="polite"></span>
        <button id="next" type="button" aria-label="Diapositiva siguiente"><i class="chevron" aria-hidden="true"></i></button>
      </div>
      <button id="full" class="subtle" type="button" aria-label="Pantalla completa"><i class="expand" aria-hidden="true"></i></button>
    </nav>
    <div class="media-feedback" hidden>
      <span id="media-status" role="status"></span>
      <button id="retry" type="button">Reproducir música</button>
    </div>
  </section>
  <section id="rotate" tabindex="-1" aria-label="Orientación del dispositivo" hidden>
    <div class="phone" aria-hidden="true"></div>
    <h2>Gira el teléfono</h2>
    <p>Continúa la novena en horizontal.</p>
    <button id="rotate-menu" type="button">Volver al menú</button>
  </section>
`

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const setup = get('setup')
const presentation = get('presentation')
const stage = get('stage')
const rotate = get('rotate')
const start = get<HTMLButtonElement>('start')
const resume = get<HTMLButtonElement>('resume')
const music = get<HTMLButtonElement>('music')
const volume = get<HTMLInputElement>('volume')
const prev = get<HTMLButtonElement>('prev')
const next = get<HTMLButtonElement>('next')
const retry = get<HTMLButtonElement>('retry')
const mediaStatus = get('media-status')
const feedback = retry.parentElement!
const today = bogotaDate()
let settings = settingsFor(today, dateToDay(today))
let slides: Slide[] = []
let index = 0
let active = false
let refrain: 'ready' | 'playing' | 'done' | 'failed' = 'done'
let outgoingTimer = 0
let fitFrame = 0
let fullExit = -1000
let wasFull = false
let preload: HTMLImageElement | undefined
let touchStart: { x: number; y: number } | undefined
const media = new Media((message, canRetry) => {
  if (!canRetry && document.activeElement === retry) presentation.focus()
  mediaStatus.textContent = message
  feedback.hidden = !canRetry
  if (canRetry) setRefrain('failed')
}, () => {
  setRefrain('done')
})
imageBackground(setup)
imageBackground(rotate)

const dayGrid = setup.querySelector('.days')!
const dayButtons = roman.map((number, i) => {
  const button = element('button', 'day')
  button.type = 'button'
  button.append(element('span', '', 'Día ' + number), element('small', '', (i + 16) + ' dic'))
  button.setAttribute('aria-label', 'Día ' + number + ', ' + (i + 16) + ' de diciembre')
  button.onclick = () => {
    refreshDate()
    settings.day = i + 1
    save(settings)
    updateSetup()
  }
  dayGrid.append(button)
  return button
})

function updateSetup() {
  dayButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i + 1 === settings.day)))
  music.setAttribute('aria-checked', String(settings.music))
  volume.value = String(settings.volume)
  setup.querySelector('output')!.textContent = settings.volume + ' %'
  media.volume(settings.volume)
  resume.hidden = !settings.positions[settings.day]
}

function fit() {
  const copy = stage.querySelector<HTMLElement>('.slide:last-child .slide-copy')
  if (!copy || presentation.hidden) return
  copy.style.removeProperty('--fit')
  const base = parseFloat(getComputedStyle(copy).fontSize)
  for (let size = base; copy.scrollHeight > copy.clientHeight + 1 && size > 8; size -= 0.5) {
    copy.style.setProperty('--fit', (size - 0.5) + 'px')
  }
}

function queueFit() {
  cancelAnimationFrame(fitFrame)
  fitFrame = requestAnimationFrame(fit)
}

function setRefrain(state: typeof refrain) {
  refrain = state
  stage.lastElementChild?.classList.toggle('chorus', state === 'playing')
  next.dataset.refrain = state
  next.setAttribute('aria-label', state === 'ready' ? 'Reproducir estribillo'
    : state === 'playing' ? 'Saltar estribillo y avanzar' : 'Diapositiva siguiente')
  next.setAttribute('aria-disabled', String(index === slides.length))
}

function render(direction: number) {
  const slide = slides[index]
  const old = stage.lastElementChild
  const { page, video } = slide ? slideView(slide) : closingView(exit, () => move(index - 1))
  page.classList.add(direction < 0 ? 'from-left' : 'from-right')
  clearTimeout(outgoingTimer)
  while (stage.children.length > 1) stage.firstElementChild?.remove()
  stage.append(page)
  media.enter(video)
  if (old) {
    old.querySelector('video')?.remove()
    old.setAttribute('aria-hidden', 'true')
    old.classList.add('leaving')
    outgoingTimer = window.setTimeout(() => old.remove(), 330)
  }
  presentation.dataset.music = String(!slide)
  presentation.dataset.dark = String(!slide || slide.kind === 'cover' || slide.kind === 'meditation')
  get('position').textContent = (index + 1) + ' / ' + (slides.length + 1)
  prev.setAttribute('aria-disabled', String(index === 0))
  setRefrain(settings.music && slide?.kind === 'joy' ? 'ready' : 'done')
  settings.positions[settings.day] = page.dataset.key!
  save(settings)
  if (!slide) page.querySelector('a')?.focus()
  else if (old?.classList.contains('music-end')) presentation.focus()
  fit()
  const upcoming = slides[index + 1]
  preload = upcoming ? new Image() : undefined
  if (preload && upcoming) preload.src = upcoming.image
}

function move(to: number) {
  if (portrait.matches) return
  const target = Math.max(0, Math.min(to, slides.length))
  if (target === index) return
  const direction = target - index
  index = target
  render(direction)
}

function advance() {
  if (portrait.matches) return
  if (refrain === 'ready') {
    setRefrain('playing')
    media.startTrack()
    return
  }
  move(index + 1)
}

function retryRefrain() {
  if (refrain !== 'failed' || portrait.matches) return
  setRefrain('playing')
  media.retry()
}

function syncScreen() {
  const paused = active && portrait.matches
  const changed = rotate.hidden === paused
  rotate.hidden = !paused
  presentation.hidden = !active || paused
  media.suspend(paused || document.hidden)
  if (active && changed) {
    const target = paused ? rotate : stage.querySelector<HTMLElement>('.music-end:not(.leaving) a') ?? presentation
    target.focus()
  }
  queueFit()
}

function begin(restore: boolean) {
  refreshDate()
  slides = slidesFor(settings.day)
  const saved = settings.positions[settings.day]?.replace(/\.chorus$/, '.0')
  index = !restore ? 0 : saved === 'music' ? slides.length : Math.max(0, slides.findIndex(slide => slide.key === saved))
  active = true
  setup.hidden = true
  void fullscreen(true)
  syncScreen()
  render(1)
  if (settings.music) media.prepare()
  if (!portrait.matches && index < slides.length) presentation.focus()
}

function exit() {
  active = false
  media.stop()
  clearTimeout(outgoingTimer)
  stage.textContent = ''
  preload = undefined
  void fullscreen(false)
  refreshDate()
  syncScreen()
  setup.hidden = false
  updateSetup()
  dayButtons[settings.day - 1].focus()
}

function refreshDate() {
  const date = bogotaDate()
  if (active || date === settings.date) return
  const dayFocused = dayButtons.includes(document.activeElement as HTMLButtonElement)
  settings = settingsFor(date, dateToDay(date))
  save(settings)
  updateSetup()
  if (dayFocused) dayButtons[settings.day - 1].focus()
}

function syncFull() {
  const full = isFullscreen()
  if (wasFull && !full) fullExit = performance.now()
  wasFull = full
  get('full').setAttribute('aria-label', full ? 'Salir de pantalla completa' : 'Pantalla completa')
}

start.onclick = () => begin(false)
resume.onclick = () => begin(true)
prev.onclick = () => move(index - 1)
next.onclick = advance
get('menu').onclick = get('rotate-menu').onclick = exit
get('full').onclick = () => { void fullscreen(!isFullscreen()) }
retry.onclick = retryRefrain
volume.oninput = () => {
  settings.volume = Number(volume.value)
  updateSetup()
  save(settings)
}
music.onclick = () => {
  settings.music = !settings.music
  updateSetup()
  save(settings)
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const key = keyOf(event)
  const button = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null
  // Browsers synthesize a click on Enter, including each repeat.
  if (event.repeat && button && ['Enter', ' '].includes(key)) {
    event.preventDefault()
    return
  }
  if (!active) {
    setupDirection(event, key, [...dayButtons, music, volume, start, ...(!resume.hidden ? [resume] : [])])
    return
  }

  const closing = stage.querySelector('.music-end:not(.leaving)')
  if (closing && !portrait.matches && musicDirection(event, key, closing)) return

  if (key === 'Enter' && key !== event.key && button) {
    event.preventDefault()
    button.click()
    return
  }
  if (key === 'Enter' && !button && !feedback.hidden) {
    event.preventDefault()
    retryRefrain()
    return
  }
  const delta: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1,
    ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }
  if (!(key in delta) && !['Home', 'End', 'f', 'F', 'Escape', 'Back'].includes(key)) return
  event.preventDefault()
  if (event.repeat) return
  if (key === 'Escape' || key === 'Back') {
    if (isFullscreen()) void fullscreen(false)
    else if (performance.now() - fullExit > 350) exit()
  } else if (key === 'f' || key === 'F') void fullscreen(!isFullscreen())
  else if (key === 'Home') move(0)
  else if (key === 'End') move(slides.length)
  else if (delta[key] > 0) advance()
  else move(index - 1)
})

stage.addEventListener('touchstart', event => {
  if (index === slides.length) return
  const point = event.touches.length === 1 ? event.touches[0] : undefined
  touchStart = point ? { x: point.clientX, y: point.clientY } : undefined
}, { passive: true })
stage.addEventListener('touchend', event => {
  const point = event.changedTouches[0]
  if (touchStart && point && !event.touches.length) {
    const dx = point.clientX - touchStart.x
    const dy = point.clientY - touchStart.y
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) advance()
      else move(index - 1)
    }
  }
  touchStart = undefined
}, { passive: true })
stage.addEventListener('touchcancel', () => { touchStart = undefined })
observePortrait(syncScreen)
document.addEventListener('visibilitychange', () => {
  refreshDate()
  syncScreen()
})
document.addEventListener('fullscreenchange', syncFull)
document.addEventListener('webkitfullscreenchange', syncFull)
window.addEventListener('resize', queueFit)
document.fonts?.ready.then(queueFit)
window.setInterval(refreshDate, 30_000)
updateSetup()
dayButtons[settings.day - 1].focus()
