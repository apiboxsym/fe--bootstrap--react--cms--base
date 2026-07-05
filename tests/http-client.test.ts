import test from 'node:test'
import assert from 'node:assert/strict'
import { createHttpClient } from '../src/shared/api/httpClient.ts'

test('http client parses application/ld+json payloads as json', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = async () =>
    new Response(JSON.stringify({ member: [{ '@id': '/api/articles/1' }] }), {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json; charset=utf-8',
      },
    })

  try {
    const request = createHttpClient('http://example.test')
    const payload = await request<{ member: Array<{ '@id': string }> }>('/articles')

    assert.deepEqual(payload, {
      member: [{ '@id': '/api/articles/1' }],
    })
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('http client parses text responses as text', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = async () =>
    new Response('plain text', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })

  try {
    const request = createHttpClient('http://example.test')
    const payload = await request<string>('/text')

    assert.equal(payload, 'plain text')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('http client does not duplicate api prefix for hydra next paths', async () => {
  const originalFetch = globalThis.fetch
  let requestedUrl = ''

  globalThis.fetch = async (input) => {
    requestedUrl = String(input)

    return new Response(JSON.stringify({ member: [] }), {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json; charset=utf-8',
      },
    })
  }

  try {
    const request = createHttpClient('http://localhost:8000/api')
    await request<{ member: unknown[] }>('/api/articles?order[id]=desc')

    assert.equal(
      requestedUrl,
      'http://localhost:8000/api/articles?order[id]=desc',
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})
