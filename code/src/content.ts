import deck from './deck.json'

export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']
export const asset = (path: string) => import.meta.env.BASE_URL + path

export type Slide = {
  key: string
  source: number
  kind: 'cover' | 'prayer' | 'meditation' | 'joy'
  title: string[]
  body: string[]
  note: string[]
  image: string
  background: string
  accent: string
  imageWidth: number
  video?: string
  part: number
  parts: number
}

export function bogotaDate(now = new Date()) {
  try {
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
    })
    const parts = format.formatToParts(now)
    const value = (field: string) => parts.find(part => part.type === field)?.value
    return [value('year'), value('month'), value('day')].join('-')
  } catch {
    // Colombian civil time is UTC−5 throughout the current calendar.
    return new Date(now.getTime() - 5 * 3600_000).toISOString().slice(0, 10)
  }
}

export function dateToDay(date: string) {
  const day = Number(date.slice(-2))
  return date.slice(5, 7) === '12' && day >= 16 && day <= 24 ? day - 15 : null
}

function paginate(text: string[], limit: number) {
  const pages: string[][] = [[]]
  let length = 0
  for (const paragraph of text) {
    let remaining = paragraph
    while (remaining.length > limit - length) {
      const room = limit - length
      // Prefer sentence boundaries, then the last available word boundary.
      const prefix = remaining.slice(0, room)
      const sentence = Math.max(prefix.lastIndexOf('. '), prefix.lastIndexOf('! '), prefix.lastIndexOf('? ')) + 1
      const cut = sentence >= room * 0.55 ? sentence : remaining.lastIndexOf(' ', room) + 1
      if (cut > 0 && (length === 0 || cut > room * 0.45)) {
        pages[pages.length - 1].push(remaining.slice(0, cut))
        remaining = remaining.slice(cut)
      } else if (length === 0) {
        pages[pages.length - 1].push(remaining.slice(0, limit))
        remaining = remaining.slice(limit)
      }
      pages.push([])
      length = 0
    }
    pages[pages.length - 1].push(remaining)
    length += remaining.length
  }
  return pages
}

const videoMap: Record<number, string> = { 2: '14', 3: '16', 4: '17', 29: '15' }

export function slidesFor(day: number): Slide[] {
  return deck.filter(({ id }) => id < 5 || id >= 15 || id === day + 4 || (day === 9 && id === 14))
    .reduce<Slide[]>((sequence, { id, shapes, background }) => {
      const artwork = shapes.find(shape => shape.image)!
      const text = shapes.filter(shape => shape.size)
      const cover = id === 1
      const joy = id >= 15 && id <= 27
      const meditation = id >= 5 && id <= 14
      const [heading, body, note] = joy ? [text[1], text[0], text[2]] : text
      const video = joy ? String(id - 14).padStart(2, '0') : meditation ? '15' : videoMap[id]
      const pages = meditation ? paginate(body.text, 640) : [body.text]
      const base = {
        source: id,
        kind: cover ? 'cover' as const : joy ? 'joy' as const : meditation ? 'meditation' as const : 'prayer' as const,
        title: heading.text,
        image: asset('assets/' + artwork.image),
        imageWidth: artwork.w / 182880,
        video: video ? asset('media/' + video + '.mp4') : undefined,
        background: '#' + background,
        accent: '#' + (shapes.find(shape => shape.fill)?.fill ?? 'E7BE7D'),
      }
      const slides: Slide[] = pages.map((body, index) => ({
        ...base, body, note: index === pages.length - 1 ? note?.text ?? [] : [],
        key: id + '.' + index, part: index + 1, parts: pages.length,
      }))
      return sequence.concat(slides)
    }, [])
}

