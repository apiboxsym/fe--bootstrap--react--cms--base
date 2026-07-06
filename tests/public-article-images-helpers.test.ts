import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pickPreviewImagePath,
  type PublicArticleImageRecord,
} from '../src/public/features/articles/publicArticleImagesApi.ts'

test('pickPreviewImagePath returns undefined for an empty list', () => {
  assert.equal(pickPreviewImagePath([]), undefined)
})

test('pickPreviewImagePath prefers the isMain image over others', () => {
  const images: PublicArticleImageRecord[] = [
    { '@id': '/api/article_images/1', isMain: false, images: { '600x600': { width: 600, height: 600, mimeType: 'image/jpeg', path: '/a.jpg' } } },
    { '@id': '/api/article_images/2', isMain: true, images: { '600x600': { width: 600, height: 600, mimeType: 'image/jpeg', path: '/b.jpg' } } },
  ]

  assert.equal(pickPreviewImagePath(images), '/b.jpg')
})

test('pickPreviewImagePath falls back to the first image when none is main', () => {
  const images: PublicArticleImageRecord[] = [
    { '@id': '/api/article_images/1', isMain: false, images: { '600x600': { width: 600, height: 600, mimeType: 'image/jpeg', path: '/a.jpg' } } },
  ]

  assert.equal(pickPreviewImagePath(images), '/a.jpg')
})

test('pickPreviewImagePath picks the smallest available variant of the chosen image', () => {
  const images: PublicArticleImageRecord[] = [
    {
      '@id': '/api/article_images/1',
      isMain: true,
      images: {
        '600x600': { width: 600, height: 600, mimeType: 'image/jpeg', path: '/big.jpg' },
        '150x150': { width: 150, height: 150, mimeType: 'image/jpeg', path: '/small.jpg' },
      },
    },
  ]

  assert.equal(pickPreviewImagePath(images), '/small.jpg')
})
