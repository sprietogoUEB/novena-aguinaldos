import { firefox, webkit, expect, test } from '@playwright/test'

for (const [name, engine] of Object.entries({ firefox, webkit })) {
  test(name + ' muestra el contenido, conserva el foco y navega con movimiento reducido', async ({ baseURL }) => {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1024, height: 768 } })
      await page.addInitScript(() => {
        Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { value: undefined })
        Object.defineProperty(HTMLElement.prototype, 'webkitRequestFullscreen', { value: undefined })
      })
      await page.goto(baseURL!)
      await page.locator('.day').nth(8).click()
      await page.locator('#music').click()
      await page.locator('#start').click()
      await expect(page.locator('#presentation')).toBeFocused()
      await page.keyboard.press('ArrowRight')
      const slide = page.locator('.slide:not(.leaving)')
      await expect(slide.locator('h1')).toHaveText('Oración para todos los días')
      await expect(slide.locator('video')).toHaveJSProperty('paused', true)
      await page.keyboard.press('End')
      await expect(slide.locator('h1')).toHaveText('Música para compartir')
      await page.keyboard.press('PageUp')
      await expect(slide.locator('h1')).toHaveText('Oración de la familia')
      await page.keyboard.press('Escape')
      await expect(page.locator('.day').nth(8)).toBeFocused()
    } finally {
      await browser.close()
    }
  })
}

test('el póster y la navegación sobreviven a un fallo de video', async ({ page }) => {
  await page.route('**/media/14.mp4', route => route.abort())
  await page.goto('/')
  await page.locator('#start').click()
  await page.keyboard.press('ArrowRight')
  const slide = page.locator('.slide:not(.leaving)')
  await expect.poll(() => slide.locator('video').evaluate((el: HTMLVideoElement) => Boolean(el.error))).toBe(true)
  await expect(slide.locator('img')).toBeVisible()
  await expect(slide.locator('video')).not.toHaveClass(/playing/)
  await page.keyboard.press('ArrowRight')
  await expect(slide).toHaveAttribute('data-source', '3')
})

test('un gesto con OK recupera el audio si el navegador bloquea el inicio automático', async ({ page }) => {
  await page.addInitScript(() => {
    const native = HTMLMediaElement.prototype.play
    let denied = false
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement && !this.muted && !denied) {
        denied = true
        return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
      }
      return native.call(this)
    }
  })
  await page.goto('/')
  await page.locator('#start').click()
  const active = page.locator('.slide:not(.leaving)')
  while (await active.getAttribute('data-source') !== '15') {
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#retry')).toBeVisible()
  await expect(page.locator('#media-status')).toHaveText('Pulsa para reproducir la música.')
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', keyCode: 23 })))
  await expect(page.locator('#retry')).toBeHidden()
})

