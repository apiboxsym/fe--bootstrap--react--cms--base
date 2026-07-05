import type { HttpClientOptions } from '../types/http.ts'
import { HttpError } from '../types/http.ts'

function isAbsoluteUrl(path: string): boolean {
  return /^https?:\/\//i.test(path)
}

function normalizePathname(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}

function joinUrl(baseUrl: string, path: string): string {
  if (isAbsoluteUrl(path)) {
    return path
  }

  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (path.startsWith('/')) {
    if (isAbsoluteUrl(normalizedBase)) {
      const base = new URL(normalizedBase)
      const basePathname = normalizePathname(base.pathname)

      if (
        normalizedPath === basePathname ||
        normalizedPath.startsWith(`${basePathname}/`)
      ) {
        return `${base.origin}${normalizedPath}`
      }
    }

    if (normalizedBase.startsWith('/')) {
      const basePathname = normalizePathname(normalizedBase)

      if (
        normalizedPath === basePathname ||
        normalizedPath.startsWith(`${basePathname}/`)
      ) {
        return normalizedPath
      }
    }
  }

  return `${normalizedBase}${normalizedPath}`
}

async function parseResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''
  const normalizedContentType = contentType.toLowerCase()

  if (
    normalizedContentType.includes('application/json') ||
    normalizedContentType.includes('application/ld+json')
  ) {
    return response.json()
  }

  if (normalizedContentType.startsWith('text/')) {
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
