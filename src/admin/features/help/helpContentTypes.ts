export type HelpNode = string | { [key: string]: HelpNode }

export type HelpSection = {
  key: string
  body?: string
  children: HelpSection[]
}

function buildHelpSection(key: string, value: HelpNode): HelpSection {
  if (typeof value === 'string') {
    return { key, body: value, children: [] }
  }

  return {
    key,
    children: Object.entries(value).map(([childKey, childValue]) =>
      buildHelpSection(childKey, childValue),
    ),
  }
}

/** A string value is a leaf's body text; an object value is a nested sub-section, recursed into at any depth. */
export function buildHelpTree(raw: Record<string, HelpNode>): HelpSection[] {
  return Object.entries(raw).map(([key, value]) => buildHelpSection(key, value))
}
