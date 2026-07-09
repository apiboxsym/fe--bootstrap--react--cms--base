import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmModal } from './ConfirmModal'
import { useAdminAuth } from '../auth/useAdminAuth'
import { useAdminApiErrorHandler } from '../auth/useAdminApiErrorHandler'
import {
  buildSiteSettingIriFromId,
  createSiteSettingsApi,
} from '../features/siteSettings/siteSettingsApi'
import {
  buildSystemSiteSettingsRepairPayload,
  mergeSiteSettingsRepairData,
} from '../../shared/config/siteSettingsApi'
import {
  getMissingSystemGroups,
  getSiteSettingsRecordId,
  markSystemGroupsRepaired,
} from '../../shared/config/siteSettings'
import type { JsonValue } from './jsonEditor'

/**
 * Mounted once inside `AdminLayout` so it can offer to fix things regardless
 * of which authenticated page the admin lands on first. `site_settings` is
 * fetched anonymously at bootstrap (see `siteSettings.ts`), so a missing
 * required group only becomes actionable once the admin actually has a
 * bearer token to write with — `getMissingSystemGroups()` can be non-empty
 * before that, this component just won't show anything until `token` exists.
 */
export function SystemSettingsRepairPrompt() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const handleApiError = useAdminApiErrorHandler()
  const [dismissed, setDismissed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  const missingGroups = getMissingSystemGroups()
  const shouldShow = !dismissed && Boolean(token) && missingGroups.length > 0

  async function handleConfirm() {
    if (!token) {
      return
    }

    setSaving(true)
    setError(undefined)

    try {
      const api = createSiteSettingsApi()
      const missingGroupsDefaults = buildSystemSiteSettingsRepairPayload(missingGroups)
      const recordId = getSiteSettingsRecordId()

      let record
      if (recordId) {
        // `data` is a single opaque JSON column on the backend, not a
        // nested API Platform resource graph — merge-patch replaces the
        // *whole* `data` value instead of deep-merging its keys, so the
        // full current value has to be fetched and merged client-side
        // before writing back (see `mergeSiteSettingsRepairData`'s doc
        // comment — sending only the missing groups silently wiped every
        // other group already stored on a real backend record).
        const currentRecord = await api.getOne(token, recordId)
        const mergedData = mergeSiteSettingsRepairData(
          currentRecord.data,
          missingGroupsDefaults,
        ) as JsonValue

        record = await api.update(token, buildSiteSettingIriFromId(recordId), { data: mergedData })
      } else {
        record = await api.create(token, { title: 'site', data: missingGroupsDefaults as JsonValue })
      }

      const nextId = record.id ?? recordId
      if (!nextId) {
        setError('Backend did not return a record id.')
        return
      }

      markSystemGroupsRepaired(nextId)
      setDismissed(true)
      navigate(`/site-settings/${nextId}/edit`, { state: { highlightGroups: missingGroups } })
    } catch (caught) {
      const message = handleApiError(caught, 'Failed to save the missing settings.')
      if (message) {
        setError(message)
      }
    } finally {
      setSaving(false)
    }
  }

  const baseMessage = `The backend is missing these required settings: ${missingGroups.join(', ')}. Save them now with their default values?`

  return (
    <ConfirmModal
      open={shouldShow}
      title="Missing system settings"
      message={error ? `${baseMessage}\n\n${error}` : baseMessage}
      confirmLabel={saving ? 'Saving…' : 'Save defaults'}
      cancelLabel="Not now"
      onConfirm={() => void handleConfirm()}
      onCancel={() => setDismissed(true)}
    />
  )
}
