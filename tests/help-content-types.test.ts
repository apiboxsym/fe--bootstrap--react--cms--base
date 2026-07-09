import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHelpTree } from '../src/admin/features/help/helpContentTypes.ts'

test('buildHelpTree turns a string value into a leaf section with a body and no children', () => {
  const tree = buildHelpTree({ Articles: 'Some help text.' })

  assert.deepEqual(tree, [{ key: 'Articles', body: 'Some help text.', children: [] }])
})

test('buildHelpTree turns an object value into a section with recursively-built children', () => {
  const tree = buildHelpTree({
    'Site Settings': {
      Overview: 'Overview text.',
      'System Settings': {
        seo: 'SEO text.',
        footer: 'Footer text.',
      },
    },
  })

  assert.deepEqual(tree, [
    {
      key: 'Site Settings',
      children: [
        { key: 'Overview', body: 'Overview text.', children: [] },
        {
          key: 'System Settings',
          children: [
            { key: 'seo', body: 'SEO text.', children: [] },
            { key: 'footer', body: 'Footer text.', children: [] },
          ],
        },
      ],
    },
  ])
})

test('buildHelpTree preserves key order and handles multiple top-level entries', () => {
  const tree = buildHelpTree({ First: 'one', Second: 'two' })

  assert.deepEqual(
    tree.map((section) => section.key),
    ['First', 'Second'],
  )
})

test('buildHelpTree handles an empty object', () => {
  assert.deepEqual(buildHelpTree({}), [])
})
