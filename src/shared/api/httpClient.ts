import type { HttpClientOptions } from '@shared/types/http'
import { HttpError } from '@shared/types/http'

function isAbsoluteUrl(path: string): boolean {
  return /^https?:\/\//i.test(path)
}

function joinUrl(baseUrl: string, path: string): string {
  if (isAbsoluteUrl(path)) {
    return path
  }

  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${normalizedBase}${normalizedPath}`
}

async function parseResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('application/json')) {
    return response.json()
  }

  if (contentType.startsWith('text/')) {
    return response.text()
  }

  return null
}

export function createHttpClient(baseUrl: string) {
  return async function request<TResponse>(
    path: string,
    options: HttpClientOptions = {},
  ): Promise<TResponse> {
    const headers = new Headers(options.headers)

    if (options.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }

    if (options.token) {
      headers.set('Authorization', `Bearer ${options.token}`)
    }

    const response = await fetch(joinUrl(baseUrl, path), {
      method: options.method ?? 'GET',
      headers,
      credentials: options.credentials,
      signal: options.signal,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    })

    const payload = await parseResponse(response)

    if (!response.ok) {
      throw new HttpError(
        `Request failed with status ${response.status}`,
        response.status,
        payload,
      )
    }

    return payload as TResponse
  }
}
