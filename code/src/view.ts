import { asset, type Slide } from './content'

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag)
  node.className = className
  if (text) node.textContent = text
  return node
}

function lines(parent: HTMLElement, text: string[], cls = '') {
  text.forEach((line, index) => {
    const p = element('p', cls, line)
    p.style.setProperty('--delay', (index * 55) + 'ms')
    parent.append(p)
  })
}

export function slideView(slide: Slide) {
  const page = element('article', 'slide ' + slide.kind)
  page.dataset.source = String(slide.source)
  page.dataset.key = slide.key
  page.style.setProperty('--paper', slide.background)
  page.style.setProperty('--accent', slide.accent)
  page.style.setProperty('--art-width', slide.imageWidth + '%')

  const art = element('div', 'art')
  const picture = element('img')
  picture.src = slide.image
  picture.alt = ''
  picture.draggable = false
  art.append(picture)
  let video: HTMLVideoElement | undefined
  if (slide.video) {
    video = element('video')
    video.src = slide.video
    video.muted = video.defaultMuted = video.loop = video.playsInline = true
    video.setAttribute('playsinline', '')
    video.setAttribute('webkit-playsinline', '')
    video.disablePictureInPicture = true
    video.preload = 'none'
    video.setAttribute('aria-hidden', 'true')
    const clip = video
    clip.addEventListener('playing', () => clip.classList.add('playing'))
    clip.addEventListener('error', () => clip.classList.remove('playing'))
    art.append(clip)
  }

  const copy = element('div', 'slide-copy')
  const title = element('h1')
  slide.title.forEach(line => title.append(element('span', '', line)))
  const body = element('div', 'slide-body')
  lines(body, slide.body)
  const note = element('div', 'slide-note')
  lines(note, slide.note)
  copy.append(title, body)
  if (slide.note.length) copy.append(note)
  page.append(art, copy)
  return { page, video }
}

export function imageBackground(node: HTMLElement) {
  node.style.backgroundImage = 'url("' + asset('assets/image1.jpeg') + '")'
}

const musicGroups = [
  { title: 'Villancicos', mixes: [
    ['Villancicos clásicos', 'Fuentes Kids', 'zn5duuNaGQk'],
    ['Villancicos en familia', 'Fuentes Kids · 35 min', 'vED0bA4NBJQ'],
  ] },
  { title: 'Música de diciembre', mixes: [
    ['Bailables de diciembre', 'Discos Fuentes', 'CN4R2-c_C5E'],
    ['Los 50 de Joselito', 'Música de Diciembre', '7geqM9z3i4s'],
  ] },
] as const

export function closingView(menu: () => void, previous: () => void) {
  const page = element('article', 'slide music-end')
  page.dataset.key = 'music'
  imageBackground(page)
  const panel = element('div', 'music-panel')
  panel.append(element('h1', '', 'Música para compartir'))
  const grid = element('div', 'music-grid')
  musicGroups.forEach(({ title, mixes }, column) => {
    const group = element('section', 'music-group')
    group.append(element('h2', '', title))
    mixes.forEach(([name, detail, video], row) => {
      const link = element('a', 'music-link')
      link.href = 'https://www.youtube.com/watch?v=' + video
      link.dataset.musicCell = `${row},${column}`
      const label = element('span', 'mix-label', name)
      label.append(element('small', '', detail))
      const destination = element('span', 'music-destination', 'YouTube')
      destination.setAttribute('aria-hidden', 'true')
      link.setAttribute('aria-label', `${name}, ${detail}, en YouTube`)
      link.append(label, destination)
      group.append(link)
    })
    grid.append(group)
  })
  const actions = element('div', 'music-actions')
  const back = element('button', '', 'Oración anterior')
  const home = element('button', '', 'Volver al menú')
  back.type = home.type = 'button'
  back.dataset.musicCell = '2,0'
  home.dataset.musicCell = '2,1'
  back.onclick = previous
  home.onclick = menu
  actions.append(back, home)
  panel.append(grid, actions)
  page.append(panel)
  return { page, video: undefined }
}
