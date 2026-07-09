import { useState } from 'react'
import type { HelpSection } from '../features/help/helpContentTypes'

function HelpAccordionItem({ section }: { section: HelpSection }) {
  const [collapsed, setCollapsed] = useState(true)
  const hasChildren = section.children.length > 0

  return (
    <div className="admin-help-accordion-item">
      <button
        type="button"
        className="admin-help-accordion-item__header"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((current) => !current)}
      >
        <span className="admin-help-accordion-item__toggle" aria-hidden="true">
          {collapsed ? '▸' : '▾'}
        </span>
        <span className="admin-help-accordion-item__title">{section.key}</span>
      </button>

      {!collapsed ? (
        <div className="admin-help-accordion-item__body">
          {section.body ? <p className="text-secondary mb-0">{section.body}</p> : null}
          {hasChildren ? <HelpAccordion sections={section.children} /> : null}
        </div>
      ) : null}
    </div>
  )
}

export function HelpAccordion({ sections }: { sections: HelpSection[] }) {
  return (
    <div className="admin-help-accordion">
      {sections.map((section) => (
        <HelpAccordionItem key={section.key} section={section} />
      ))}
    </div>
  )
}
