import { test, expect } from '@playwright/test'

const dimensions = [
  ['tv-4k', 3840, 2160], ['tv-full-hd', 1920, 1080], ['tv-hd', 1280, 720],
  ['qhd', 2560, 1440], ['pc-full-hd', 1920, 1080], ['portatil', 1366, 768],
  ['tablet', 1024, 768], ['movil', 844, 390], ['movil-pequeno', 667, 375],
  ['ultrawide', 3440, 1440],
] as const

for (const [name, width, height] of dimensions) {
  test(name + ' ' + width + '×' + height, async ({ page }) => {
    const folder = 'qa/capturas/' + name
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { value: undefined })
    })
    await page.goto('/')
    await page.locator('.day').nth(6).click()
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const screenshot = (file: string) => page.screenshot({ path: folder + '/' + file + '.jpg', quality: 86 })
    await expect(page.locator('#start')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.setup-header')).toBeInViewport({ ratio: 1 })
    await screenshot('configuracion')
    await page.locator('#start').click()
    const seen = new Set()
    const current = page.locator('#stage .slide:not(.leaving)')
    for (;;) {
      const key = await current.getAttribute('data-key')
      if (key === 'music') {
        for (const control of await current.locator('a, button').all()) {
          await expect(control).toBeInViewport({ ratio: 1 })
        }
        await screenshot('musica')
        break
      }
      const overflow = await current.evaluate(article => {
        const copy = article.querySelector('.slide-copy')!
        const art = article.querySelector('.art')!
        const bounds = copy.getBoundingClientRect()
        const viewport = article.getBoundingClientRect()
        const nav = document.querySelector('.toolbar')!.getBoundingClientRect()
        const children = Array.from(copy.children).map(child => child.getBoundingClientRect())
        return {
          outside: children.some(child => child.top < bounds.top - 1 || child.bottom > bounds.bottom + 1),
          clipped: copy.scrollHeight > copy.clientHeight + 1,
          horizontal: copy.scrollWidth > copy.clientWidth + 1,
          overlap: nav.top < bounds.bottom - 1,
          scroll: document.documentElement.scrollHeight > viewport.height || document.documentElement.scrollWidth > viewport.width,
          stretch: !['cover', 'contain'].includes(getComputedStyle(art.querySelector('img')!).objectFit),
          size: parseFloat(getComputedStyle(copy.querySelector('p')!).fontSize),
        }
      })
      expect(overflow, key ?? '').toMatchObject({ outside: false, clipped: false, horizontal: false, overlap: false, scroll: false, stretch: false })
      expect(overflow.size, key ?? '').toBeGreaterThanOrEqual(height <= 400 ? 13 : 20)
      const type = await current.evaluate(el => {
        if (el.classList.contains('joy')) return 'gozo'
        if (el.classList.contains('meditation')) return 'meditacion'
        if (el.classList.contains('cover')) return 'portada'
        return el.getAttribute('data-source') === '29' ? 'cierre' : 'oracion'
      })
      if (!seen.has(type)) {
        seen.add(type)
        await screenshot(type)
        if (type === 'gozo') {
          await page.keyboard.press('ArrowRight')
          await expect(current).toHaveClass(/chorus/)
          await expect(current).toHaveAttribute('data-key', key!)
          await screenshot('estribillo')
          await page.locator('#menu').click()
          await page.locator('#music').click()
          await page.locator('#resume').click()
        }
      }
      if (await page.locator('#next').getAttribute('aria-disabled') === 'true') break
      await page.keyboard.press('ArrowRight')
    }
    expect(seen.size).toBe(5)
  })
}

