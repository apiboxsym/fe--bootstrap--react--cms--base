export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type HttpClientOptions = {
  method?: HttpMethod
  body?: unknown
  headers?: Record<string, string>
  credentials?: RequestCredentials
  signal?: AbortSignal
  token?: string
}

export class HttpError extends Error {
  readonly status: number
  readonly payload: unknown

  constructor(message: string, status: number, payload: unknown) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.payload = payload
  }
}
