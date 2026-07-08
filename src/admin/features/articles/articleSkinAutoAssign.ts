export type SkinsConfigValue = { name?: string } | null | undefined
export type SkinsConfig = Record<string, SkinsConfigValue>

export type ParentChainSlugEntry = { slug?: string | null }

export const DEFAULT_AUTO_ASSIGNED_SKIN = 'default'

/** The dedicated `SiteSetting` record whose whole `data` is the skins config map. */
export const SKINS_SITE_SETTING_TITLE = 'skins'

export function isSkinsSiteSetting(title: string): boolean {
  return title.trim() === SKINS_SITE_SETTING_TITLE
}

/**
 * Implements the requested algorithm: walk the `skins` site-setting's own
 * first-level keys (in object order), and for each, check whether any entry
 * in the article's effective parent chain has that exact `slug`. The first
 * key that matches wins; its configured `name` becomes the assigned skin.
 * Falls back to `"default"` when the config is missing/empty, a matched
 * entry has no usable `name`, or nothing in the parent chain matches any
 * configured key.
 */
export function resolveAutoAssignedSkin(
  skinsConfig: SkinsConfig | null | undefined,
  parentChain: ParentChainSlugEntry[],
): string {
  if (skinsConfig) {
    for (const [key, value] of Object.entries(skinsConfig)) {
      const matched = parentChain.some((entry) => entry.slug === key)
      if (matched) {
        return value?.name || DEFAULT_AUTO_ASSIGNED_SKIN
      }
    }
  }

  return DEFAULT_AUTO_ASSIGNED_SKIN
}

/**
 * A new article doesn't have a `parentChain` of its own until it's created
 * — this builds the equivalent shape (the parent's own chain, plus the
 * parent itself) so `resolveAutoAssignedSkin` can be run before the record
 * exists.
 */
export function buildEffectiveParentChain(parent: {
  slug?: string | null
  parentChain?: Array<{ slug?: string | null }> | null
}): ParentChainSlugEntry[] {
  const ownChain = Array.isArray(parent.parentChain) ? parent.parentChain : []
  return [...ownChain, { slug: parent.slug ?? null }]
}

/**
 * Defensively reads a `SiteSetting` record's `data` as a skins config — the
 * config lives in its own dedicated record (`title: "skins"`), so `data`
 * itself is the `{ [sectionSlug]: { name } }` map, not a nested `skins` key.
 */
export function parseSkinsConfig(data: unknown): SkinsConfig | undefined {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return undefined
  }

  return data as SkinsConfig
}
