import type { JsonArray, JsonObject } from '../../components/jsonEditor'
import type { SiteSettingRecord, SiteSettingUpsertPayload } from './siteSettingsApi'

/** The one record the whole live site's bootstrap depends on — see `tasks/site-settings-grid-spec.md`. */
export const PROTECTED_SITE_SETTING_TITLE = 'site'

export function isProtectedSiteSetting(title: string): boolean {
  return title.trim() === PROTECTED_SITE_SETTING_TITLE
}

/**
 * `JsonEditorModal`'s `value`/`onSave` type (`JsonValue`) is the full
 * recursive JSON type (including bare scalars), but its root is always an
 * object or array in practice — the modal never offers a way to change the
 * root's own kind. `data` narrows to that root-only shape.
 */
export type SiteSettingData = JsonObject | JsonArray

export type SiteSettingFormState = {
  siteSettingIri?: string
  title: string
  data: SiteSettingData
  status: string
  deletedAt: string
}

/** `StatusDictionary` values (matches `Article`'s): 1=New, 2=Active, 3=In review, 4=Deleted. */
const ACTIVE_STATUS = '2'
const DELETED_STATUS = '4'

export const emptySiteSettingFormState: SiteSettingFormState = {
  siteSettingIri: undefined,
  title: '',
  data: {},
  status: ACTIVE_STATUS,
  deletedAt: '',
}

export function normalizeSiteSettingData(data: SiteSettingRecord['data']): SiteSettingData {
  if (Array.isArray(data)) {
    return data
  }

  if (data && typeof data === 'object') {
    return data
  }

  return {}
}

export function createSiteSettingFormState(record?: SiteSettingRecord): SiteSettingFormState {
  if (!record) {
    return { ...emptySiteSettingFormState }
  }

  return {
    siteSettingIri: record['@id'],
    title: record.title ?? '',
    data: normalizeSiteSettingData(record.data),
    status: String(record.status ?? 2),
    deletedAt: record.deletedAt ?? '',
  }
}

/**
 * The `Status` field is hidden in the form — every save sends `Active`
 * unless the record is currently `Deleted` (via the dedicated Soft
 * delete/Restore actions), so a routine edit never accidentally resurrects
 * or half-changes a status this UI doesn't otherwise expose.
 */
export function toSiteSettingUpsertPayload(form: SiteSettingFormState): SiteSettingUpsertPayload {
  return {
    title: form.title.trim(),
    data: form.data,
    status: form.status === DELETED_STATUS ? 4 : 2,
    deletedAt: form.deletedAt ? form.deletedAt : null,
  }
}

export function validateSiteSettingFormState(form: SiteSettingFormState): string | null {
  if (!form.title.trim()) {
    return 'Title is required.'
  }

  return null
}

export function buildSoftDeleteFormState(
  form: SiteSettingFormState,
  deletedAt: string,
): SiteSettingFormState {
  return {
    ...form,
    status: DELETED_STATUS,
    deletedAt,
  }
}

export function buildRestoreFormState(form: SiteSettingFormState): SiteSettingFormState {
  return {
    ...form,
    status: ACTIVE_STATUS,
    deletedAt: '',
  }
}

/** Compact summary of the `data` field for grid columns / a collapsed form preview. */
export function summarizeData(data: SiteSettingData): string {
  if (Array.isArray(data)) {
    return `Array (${data.length} item${data.length === 1 ? '' : 's'})`
  }

  const keyCount = Object.keys(data).length
  return `Object (${keyCount} key${keyCount === 1 ? '' : 's'})`
}
