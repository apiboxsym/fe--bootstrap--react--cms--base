import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEffectiveParentChain,
  parseSkinsConfig,
  resolveAutoAssignedSkin,
} from '../src/admin/features/articles/articleSkinAutoAssign.ts'

test('resolveAutoAssignedSkin matches a parent chain slug against a skins config key', () => {
  const skinsConfig = { news: { name: 'news' } }
  const parentChain = [{ id: '019f414f-57d9-7d4d-806a-89cb64851c65', slug: 'news', title: 'news' }]

  assert.equal(resolveAutoAssignedSkin(skinsConfig, parentChain), 'news')
})

test('resolveAutoAssignedSkin falls back to "default" when no parent chain entry matches', () => {
  const skinsConfig = { news: { name: 'news' } }
  const parentChain = [{ slug: 'sports' }]

  assert.equal(resolveAutoAssignedSkin(skinsConfig, parentChain), 'default')
})

test('resolveAutoAssignedSkin falls back to "default" when the parent chain is empty (root-level article)', () => {
  assert.equal(resolveAutoAssignedSkin({ news: { name: 'news' } }, []), 'default')
})

test('resolveAutoAssignedSkin falls back to "default" when the skins config is missing/empty', () => {
  assert.equal(resolveAutoAssignedSkin(undefined, [{ slug: 'news' }]), 'default')
  assert.equal(resolveAutoAssignedSkin(null, [{ slug: 'news' }]), 'default')
  assert.equal(resolveAutoAssignedSkin({}, [{ slug: 'news' }]), 'default')
})

test('resolveAutoAssignedSkin falls back to "default" when a matched entry has no usable name', () => {
  assert.equal(resolveAutoAssignedSkin({ news: {} }, [{ slug: 'news' }]), 'default')
  assert.equal(resolveAutoAssignedSkin({ news: { name: '' } }, [{ slug: 'news' }]), 'default')
  assert.equal(resolveAutoAssignedSkin({ news: null }, [{ slug: 'news' }]), 'default')
})

test('resolveAutoAssignedSkin takes the first matching skins config key in object order', () => {
  const skinsConfig = { sports: { name: 'sports-skin' }, news: { name: 'news-skin' } }
  const parentChain = [{ slug: 'news' }, { slug: 'sports' }]

  // "sports" is iterated first (object key order), even though "news" is
  // closer to the article in the parent chain — matches the literal
  // "walk skins keys, search parentChain" algorithm as described.
  assert.equal(resolveAutoAssignedSkin(skinsConfig, parentChain), 'sports-skin')
})

test('buildEffectiveParentChain appends the parent to its own chain', () => {
  const parent = {
    slug: 'news',
    parentChain: [{ slug: 'root-section' }],
  }

  assert.deepEqual(buildEffectiveParentChain(parent), [{ slug: 'root-section' }, { slug: 'news' }])
})

test('buildEffectiveParentChain handles a root-level parent with no chain of its own', () => {
  const parent = { slug: 'news', parentChain: [] }
  assert.deepEqual(buildEffectiveParentChain(parent), [{ slug: 'news' }])

  const parentWithNullChain = { slug: 'news', parentChain: null }
  assert.deepEqual(buildEffectiveParentChain(parentWithNullChain), [{ slug: 'news' }])
})

test('parseSkinsConfig treats the whole "skins" record\'s data as the config map', () => {
  assert.deepEqual(parseSkinsConfig({ news: { name: 'news' } }), {
    news: { name: 'news' },
  })
})

test('parseSkinsConfig returns undefined for missing/malformed data', () => {
  assert.equal(parseSkinsConfig(undefined), undefined)
  assert.equal(parseSkinsConfig(null), undefined)
  assert.equal(parseSkinsConfig([]), undefined)
  assert.equal(parseSkinsConfig('not-an-object'), undefined)
})
