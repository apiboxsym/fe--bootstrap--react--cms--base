import { useMemo } from 'react'
import helpContentData from '../features/help/helpContent.json' with { type: 'json' }
import { buildHelpTree, type HelpNode } from '../features/help/helpContentTypes'
import { HelpAccordion } from '../components/HelpAccordion'

export function HelpPage() {
  const sections = useMemo(
    () => buildHelpTree(helpContentData as Record<string, HelpNode>),
    [],
  )

  return (
    <div className="d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <h2 className="h3 mb-0">Help</h2>
      </section>

      <section className="admin-panel p-4">
        <HelpAccordion sections={sections} />
      </section>
    </div>
  )
}
