import { test, expect } from '@playwright/test'
import { PUBLIC_BASE_URL } from './constants'

test('searching for "Lorem" returns highlighted results', async ({ page }) => {
  await page.goto(PUBLIC_BASE_URL + '/search?q=Lorem', { waitUntil: 'networkidle' })

  await expect(page.locator('text=/Found \\d+ result/')).toBeVisible()
  await expect(page.locator('.badge').first()).toBeVisible()
})

test('an empty query shows the empty-query prompt, not a crash', async ({ page }) => {
  await page.goto(PUBLIC_BASE_URL + '/search', { waitUntil: 'networkidle' })

  await expect(page.locator('text=Enter a search term above')).toBeVisible()
})
