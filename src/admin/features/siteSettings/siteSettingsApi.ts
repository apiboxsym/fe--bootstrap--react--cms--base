import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'
import type { JsonValue } from '../../components/jsonEditor'

export type SiteSettingRecord = {
  '@id': string
  id?: string
  title: string
  data?: JsonValue | null
  status?: number | null
  deletedAt?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

export type SiteSettingCollectionResponse = {
  member: SiteSettingRecord[]
  totalItems: number
}

export type SiteSettingUpsertPayload = {
  title: string
  data?: JsonValue | null
  status?: number
  deletedAt?: string | null
}

function buildApiBaseUrl(): string {
  const env = getAppEnv()

  if (env.apiBaseUrl) {
    return env.apiBaseUrl
  }

  if (env.backendBaseUrl) {
    return `${env.backendBaseUrl.replace(/\/+$/, '')}/api`
  }

  return '/api'
}

export function buildSiteSettingIriFromId(id: string): string {
  return `/api/site_settings/${id.replace(/^\/+|\/+$/g, '')}`
}

export function createSiteSettingsApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getCollection(token: string): Promise<SiteSettingCollectionResponse> {
      return request<SiteSettingCollectionResponse>('/site_settings', {
        token,
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async getOne(token: string, id: string): Promise<SiteSettingRecord> {
      return request<SiteSettingRecord>(`/site_settings/${id}`, {
        token,
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async create(
      token: string,
      payload: SiteSettingUpsertPayload,
    ): Promise<SiteSettingRecord> {
      return request<SiteSettingRecord>('/site_settings', {
        method: 'POST',
        token,
        body: payload,
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async update(
      token: string,
      siteSettingIri: string,
      payload: Partial<SiteSettingUpsertPayload>,
    ): Promise<SiteSettingRecord> {
      return request<SiteSettingRecord>(siteSettingIri, {
        method: 'PATCH',
        token,
        body: payload,
        headers: {
          Accept: 'application/ld+json',
          'Content-Type': 'application/merge-patch+json',
        },
      })
    },

    /** Real hard delete — the backend does not soft-delete `SiteSetting` on `DELETE`. */
    async remove(token: string, siteSettingIri: string): Promise<void> {
      await request<null>(siteSettingIri, {
        method: 'DELETE',
        token,
      })
    },
  }
}
