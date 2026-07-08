import { test, expect } from '@playwright/test'
import { ADMIN_BASE_URL } from './constants'
import { mockAdminAuth } from './helpers/adminAuth'

test.beforeEach(async ({ page }) => {
  await mockAdminAuth(page)
})

test('grid loads the real "site" record with its row protected from deletion', async ({ page }) => {
  await page.goto(ADMIN_BASE_URL + '/admin.html#/site-settings', { waitUntil: 'networkidle' })

  const siteRow = page.locator('tbody tr', { has: page.locator('a', { hasText: 'site' }) })
  await expect(siteRow).toBeVisible()
  await expect(siteRow.locator('input[type=checkbox]')).toBeDisabled()
  await expect(siteRow.locator('button:has-text("Delete")')).toBeDisabled()
})

test('editing the "site" record shows a warning banner and the inline JSON editor', async ({ page }) => {
  await page.goto(ADMIN_BASE_URL + '/admin.html#/site-settings', { waitUntil: 'networkidle' })

  await page.locator('tbody a', { hasText: 'site' }).first().click()
  await page.waitForLoadState('networkidle')

  await expect(page.locator('.alert-warning')).toBeVisible()
  // `title` is editable (not disabled) even for the protected `site` record — the banner is the only guard.
  await expect(page.locator('input.form-control').first()).toBeEnabled()
  await expect(page.locator('.admin-json-editor-inline')).toBeVisible()
})
