import { test, expect } from '@playwright/test'
import { ADMIN_BASE_URL } from './constants'
import { mockAdminAuth } from './helpers/adminAuth'

test.beforeEach(async ({ page }) => {
  await mockAdminAuth(page)
  await page.goto(ADMIN_BASE_URL + '/admin.html#/', { waitUntil: 'networkidle' })
})

test('expand a nested object, edit a value, save, and see it reflected in the output', async ({ page }) => {
  await page.locator('text=Open JSON Editor').click()
  await expect(page.locator('.admin-json-editor-modal')).toBeVisible()

  await page.locator('.admin-json-editor-row__toggle').first().click()
  const firstTextInput = page.locator('.admin-json-editor-row__text').first()
  await firstTextInput.fill('e2e-edited-value')

  await page.locator('.admin-json-editor-modal button:has-text("Save")').click()
  await expect(page.locator('.admin-json-editor-modal')).toHaveCount(0)

  await expect(page.locator('.admin-json-editor-demo-output')).toContainText('e2e-edited-value')
})

test('deleting a field asks for confirmation via a Bootstrap modal, not a native dialog', async ({ page }) => {
  let nativeDialogFired = false
  page.on('dialog', async (dialog) => {
    nativeDialogFired = true
    await dialog.dismiss()
  })

  await page.locator('text=Open JSON Editor').click()
  await page.locator('.admin-json-editor-row__delete').first().click()

  await expect(page.locator('.admin-feedback-modal__header.is-error')).toBeVisible()
  expect(nativeDialogFired).toBe(false)

  await page.locator('.admin-feedback-modal button:has-text("Cancel")').click()
  await expect(page.locator('.admin-feedback-modal')).toHaveCount(0)
})
