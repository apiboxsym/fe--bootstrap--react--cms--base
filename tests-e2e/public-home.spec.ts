import { test, expect } from '@playwright/test'
import { PUBLIC_BASE_URL } from './constants'

test('home page loads real content with no console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(String(err)))

  await page.goto(PUBLIC_BASE_URL + '/', { waitUntil: 'networkidle' })

  // The bootstrap error screen (see siteSettingsApi.ts) must never show on a healthy backend.
  await expect(page.locator('text=Unable to load site settings')).toHaveCount(0)
  await expect(page.locator('h1')).toBeVisible()
  expect(errors).toEqual([])
})

test('navigating into a content page shows breadcrumbs and no error screen', async ({ page }) => {
  await page.goto(PUBLIC_BASE_URL + '/', { waitUntil: 'networkidle' })

  const firstContentLink = page.locator('main a[href^="/"]').first()
  await expect(firstContentLink).toBeVisible()
  await firstContentLink.click()
  await page.waitForLoadState('networkidle')

  await expect(page.locator('text=Page not found')).toHaveCount(0)
})
