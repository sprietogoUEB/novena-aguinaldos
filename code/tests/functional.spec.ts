import { expect, test, type Page } from '@playwright/test'
import deck from '../src/deck.json' with { type: 'json' }

export const current = (page: Page) => page.locator('#stage .slide:not(.leaving)')
const keys = (page: Page, key: string, count: number) => page.evaluate(({ key, count }) => {
  for (let i = 0; i < count; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}, { key, count })

async function noFullscreen(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { value: undefined })
    Object.defineProperty(HTMLElement.prototype, 'webkitRequestFullscreen', { value: undefined })
  })
}

test('detecta los nueve días y usa Bogotá cerca de medianoche', async ({ page }) => {
  for (let day = 1; day <= 9; day++) {
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 16 + day, 2)))
    await page.goto('/')
    await expect(page.locator('.day[aria-pressed=true]')).toHaveText(new RegExp((day + 15) + ' dic'))
  }
  await page.clock.setFixedTime(new Date('2026-01-01T12:00:00Z'))
  await page.goto('/')
  await expect(page.locator('.day').nth(8)).toBeEnabled()
  await page.locator('.day').nth(8).click()
  await expect(page.locator('.day').nth(8)).toHaveAttribute('aria-pressed', 'true')
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'))
  await page.reload()
  await expect(page.locator('.day').nth(6)).toHaveAttribute('aria-pressed', 'true')
})

test('D-Pad, volumen, recuperación, navegación rápida y atrás de TV', async ({ page }) => {
  await noFullscreen(page)
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'))
  await page.goto('/')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.locator('.day').nth(7)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(current(page)).toHaveAttribute('data-source', '1')
  await page.keyboard.press('PageDown')
  await expect(current(page)).toHaveAttribute('data-source', '2')
  await page.keyboard.down('ArrowDown')
  await page.keyboard.down('ArrowDown')
  await page.keyboard.up('ArrowDown')
  await expect(current(page)).toHaveAttribute('data-source', '3')
  await page.keyboard.press('PageUp')
  await page.locator('#next').click()
  await expect(current(page)).toHaveAttribute('data-source', '3')
  await page.locator('#prev').click()
  await page.keyboard.press('Home')
  await keys(page, 'ArrowRight', 12)
  await keys(page, 'ArrowLeft', 12)
  await expect(current(page)).toHaveAttribute('data-source', '1')
  await expect(page.locator('#stage .slide')).toHaveCount(1)
  await page.keyboard.press('End')
  await expect(current(page)).toHaveAttribute('data-key', 'music')
  await page.reload()
  await expect(page.locator('#volume')).toHaveValue('70')
  await expect(page.locator('#music')).toHaveAttribute('aria-checked', 'false')
  await page.locator('#resume').click()
  await expect(current(page)).toHaveAttribute('data-key', 'music')
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 })))
  await expect(page.locator('#setup')).toBeVisible()
  await page.locator('#start').click()
  await expect(current(page)).toHaveAttribute('data-source', '1')
})

test('selección y texto íntegro de cada día en el orden del PowerPoint', async ({ page }) => {
  await noFullscreen(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('#music').click()
  for (let day = 1; day <= 9; day++) {
    await page.locator('.day').nth(day - 1).click()
    await page.locator('#start').click()
    const seen: { source: number; title: string; body: string; note: string }[] = []
    for (;;) {
      if (await current(page).getAttribute('data-key') === 'music') break
      const slide = await current(page).evaluate(node => ({
        source: Number((node as HTMLElement).dataset.source),
        video: node.querySelector('video')?.getAttribute('src'),
        title: node.querySelector('h1')!.textContent!,
        body: node.querySelector('.slide-body')!.textContent!,
        note: node.querySelector('.slide-note')?.textContent ?? '',
      }))
      if (slide.source >= 5 && slide.source <= 14) expect(slide.video).toMatch(/\/15\.mp4$/)
      seen.push(slide)
      if (await page.locator('#next').getAttribute('aria-disabled') === 'true') break
      await page.keyboard.press('ArrowRight')
    }
    const expected = deck.filter(s => s.id < 5 || s.id === day + 4 || (day === 9 && s.id === 14) || s.id >= 15)
    expect([...new Set(seen.map(s => s.source))]).toEqual(expected.map(s => s.id))
    for (const slide of expected) {
      const matched = seen.filter(s => s.source === slide.id)
      const boxes = slide.shapes.filter(shape => shape.size)
      const joy = slide.id >= 15 && slide.id <= 27
      expect(matched.map(s => s.title)).toEqual(matched.map(() => boxes[joy ? 1 : 0].text.join('')))
      expect(matched.map(s => s.body).join('')).toBe(boxes[joy ? 0 : 1].text.join(''))
      expect(matched.map(s => s.note).join('')).toBe(boxes[2]?.text.join('') ?? '')
    }
    await page.keyboard.press('Escape')
  }
})

test('pantalla completa nativa y regreso a la configuración', async ({ page }) => {
  await page.goto('/')
  await page.locator('#start').click()
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true)
  await page.keyboard.press('f')
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false)
  await expect(current(page)).toHaveAttribute('data-source', '1')
  await page.locator('#menu').click()
  await expect(page.locator('#setup')).toBeVisible()
})

test('clip, estribillo, exclusión de audio y opción desactivada', async ({ page }) => {
  await noFullscreen(page)
  await page.addInitScript(() => {
    const Original = window.Audio
    const tracks: HTMLAudioElement[] = []
    window.Audio = function (src?: string) {
      const audio = new Original(src)
      tracks.push(audio)
      return audio
    } as unknown as typeof Audio
    Object.assign(window, { tracks })
  })
  const playing = () => page.evaluate(() => (window as unknown as { tracks: HTMLAudioElement[] }).tracks.filter(a => !a.paused && !a.muted && a.currentTime > 0).length)
  await page.goto('/')
  await page.locator('#start').click()
  await page.keyboard.press('Space')
  await expect.poll(() => current(page).locator('video').evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0)
  await expect.poll(playing).toBe(0)
  await page.screenshot({ path: 'qa/video-reproduciendo.jpg', quality: 86, animations: 'disabled' })
  while (await current(page).getAttribute('data-source') !== '15') await page.keyboard.press('ArrowRight')
  await expect.poll(playing).toBe(0)
  const position = await page.locator('#position').textContent()
  await page.keyboard.press('ArrowRight')
  await expect(current(page)).toHaveClass(/chorus/)
  await expect(current(page)).toHaveAttribute('data-source', '15')
  await expect.poll(playing).toBe(1)
  await expect(page.locator('#position')).toHaveText(position!)
  await expect(page.locator('#next')).toBeEnabled()
  await page.evaluate(() => {
    const [audio] = (window as unknown as { tracks: HTMLAudioElement[] }).tracks
    audio.currentTime = audio.duration - 0.15
  })
  await expect(current(page)).not.toHaveClass(/chorus/)
  await expect(page.locator('#position')).toHaveText(position!)
  await page.keyboard.press('ArrowRight')
  await expect(current(page)).toHaveAttribute('data-source', '16')
  await page.keyboard.press('ArrowRight')
  await expect.poll(playing).toBe(1)
  await page.getByRole('button', { name: 'Saltar estribillo y avanzar' }).click()
  await expect(current(page)).toHaveAttribute('data-source', '17')
  await expect.poll(playing).toBe(0)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(current(page)).toHaveAttribute('data-source', '15')
  await expect.poll(playing).toBe(0)
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  await page.locator('#resume').click()
  await expect(current(page)).toHaveAttribute('data-source', '15')
  await expect(current(page).locator('.slide-note')).toContainText('¡Ven no tardes tanto!')
  await page.keyboard.press('ArrowRight')
  await expect(current(page)).toHaveAttribute('data-source', '16')
  await expect.poll(playing).toBe(0)
})

test.describe('teléfono táctil', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 844, height: 390 } })
  test('rotación pausa el clip, conserva la diapositiva y permite gestos', async ({ page }) => {
    await noFullscreen(page)
    await page.goto('/')
    await page.locator('#start').tap()
    await page.locator('#next').tap()
    const video = current(page).locator('video')
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#rotate')).toBeVisible()
    await expect(page.locator('#presentation')).toBeHidden()
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    await page.screenshot({ path: 'qa/orientacion-390x844.jpg', quality: 83 })
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(current(page)).toHaveAttribute('data-source', '2')
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
    await page.locator('#stage').evaluate(el => {
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [new Touch({ identifier: 1, target: el, clientX: 400, clientY: 170 })] }))
      el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [new Touch({ identifier: 1, target: el, clientX: 115, clientY: 177 })] }))
    })
    await expect(current(page)).toHaveAttribute('data-source', '3')
  })
})




test('se reproducen los 17 clips en sus diapositivas y con su proporción original', async ({ page }) => {
  await noFullscreen(page)
  await page.goto('/')
  await page.locator('#music').click()
  await page.locator('#start').click()
  const clipIds = new Set()
  let meditationCaptured = false
  for (;;) {
    const slide = current(page)
    const video = slide.locator('video')
    if (await video.count()) {
      await expect.poll(() => video.evaluate((el: HTMLVideoElement) =>
        el.currentTime > 0 && el.videoWidth === 720 && el.videoHeight === 1080 && el.muted
      )).toBe(true)
      const file = await video.getAttribute('src')
      clipIds.add(file?.split('/').pop())
      expect(await page.locator('#stage video').count()).toBe(1)
      if (!meditationCaptured && await slide.evaluate(node => node.classList.contains('meditation'))) {
        expect(file).toMatch(/\/15\.mp4$/)
        await page.screenshot({ path: 'qa/meditacion-video.jpg', quality: 86, animations: 'disabled' })
        meditationCaptured = true
      }
    }
    if (await page.locator('#next').getAttribute('aria-disabled') === 'true') break
    await page.keyboard.press('ArrowRight')
  }
  expect(meditationCaptured).toBe(true)
  expect([...clipIds].sort()).toEqual(
    Array.from({ length: 17 }, (_, i) => String(i + 1).padStart(2, '0') + '.mp4'),
  )
})

test('la oración final da paso a los enlaces de música con cursor y navegación por control remoto', async ({ page }) => {
  await noFullscreen(page)
  await page.route('https://www.youtube.com/watch?*', route => route.fulfill({ body: 'YouTube' }))
  await page.goto('/')
  await page.locator('#start').click()
  await page.keyboard.press('End')
  await page.keyboard.press('PageUp')
  await expect(current(page).locator('h1')).toHaveText('Oración de la familia')
  await expect(page.locator('#presentation')).toHaveCSS('cursor', 'none')
  await page.locator('#next').click()
  const closing = current(page)
  await expect(closing.locator('h1')).toHaveText('Música para compartir')
  await expect(page.locator('#presentation')).toHaveCSS('cursor', 'auto')
  const links = closing.getByRole('link')
  await expect(links).toHaveCount(4)
  await expect(links.nth(0)).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(links.nth(2)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(links.nth(3)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const menu = closing.getByRole('button', { name: 'Volver al menú' })
  await expect(menu).toBeFocused()
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', keyCode: 23 })))
  await expect(page.locator('#setup')).toBeVisible()
  await page.locator('#resume').click()
  await expect(links.nth(0)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('https://www.youtube.com/watch?v=zn5duuNaGQk')
})
