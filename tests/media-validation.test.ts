import test from 'node:test'
import assert from 'node:assert/strict'
import { validateFiles } from '../src/admin/components/media/mediaValidation.ts'

function buildFile(name: string, type: string, size = 10): File {
  return new File([new Uint8Array(size)], name, { type })
}

test('validateFiles accepts files within default type and size limits', () => {
  const file = buildFile('photo.png', 'image/png')

  const result = validateFiles([file], { currentCount: 0 })

  assert.equal(result.valid.length, 1)
  assert.equal(result.errors.length, 0)
})

test('validateFiles rejects unsupported file types', () => {
  const file = buildFile('document.pdf', 'application/pdf')

  const result = validateFiles([file], { currentCount: 0 })

  assert.equal(result.valid.length, 0)
  assert.equal(result.errors[0]?.code, 'unsupported_type')
})

test('validateFiles rejects files larger than maxFileSize', () => {
  const file = buildFile('large.png', 'image/png', 100)

  const result = validateFiles([file], { currentCount: 0, maxFileSize: 10 })

  assert.equal(result.valid.length, 0)
  assert.equal(result.errors[0]?.code, 'too_large')
})

test('validateFiles accepts valid files even when others in the batch fail', () => {
  const good = buildFile('good.png', 'image/png')
  const bad = buildFile('bad.pdf', 'application/pdf')

  const result = validateFiles([good, bad], { currentCount: 0 })

  assert.equal(result.valid.length, 1)
  assert.equal(result.valid[0], good)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0]?.filename, 'bad.pdf')
})

test('validateFiles reports max_files once remaining slots are used up', () => {
  const files = [
    buildFile('one.png', 'image/png'),
    buildFile('two.png', 'image/png'),
    buildFile('three.png', 'image/png'),
  ]

  const result = validateFiles(files, { currentCount: 1, maxFiles: 2 })

  assert.equal(result.valid.length, 1)
  assert.equal(result.errors.length, 2)
  assert.ok(result.errors.every((error) => error.code === 'max_files'))
})

test('validateFiles honors a custom allowedTypes list', () => {
  const file = buildFile('photo.webp', 'image/webp')

  const result = validateFiles([file], {
    currentCount: 0,
    allowedTypes: ['image/png'],
  })

  assert.equal(result.valid.length, 0)
  assert.equal(result.errors[0]?.code, 'unsupported_type')
})
