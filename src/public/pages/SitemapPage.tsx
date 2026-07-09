import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { createPublicSitemapApi, type PublicSitemapEntry } from '../features/sitemap/publicSitemapApi'
import {
  findGeneratedAt,
  formatGeneratedAt,
  sitemapIndentPx,
} from '../features/sitemap/publicSitemapHelpers'
import { LoadingModal } from '../components/LoadingModal'
import type { PublicLayoutOutletContext } from '../components/PublicLayout'
import { getShowPageLoadingModal } from '../../shared/config/siteSettings'

export function SitemapPage() {
  const { setBreadcrumbTail, setPageTitle } = useOutletContext<PublicLayoutOutletContext>()
  const sitemapApi = useMemo(() => createPublicSitemapApi(), [])
  const [entries, setEntries] = useState<PublicSitemapEntry[] | null>(null)

  useEffect(() => {
    setBreadcrumbTail([{ id: 'sitemap', title: 'Sitemap', href: '/sitemap.html', isActive: true }])
    setPageTitle('Sitemap')

    return () => {
      setBreadcrumbTail([])
      setPageTitle('')
    }
  }, [setBreadcrumbTail, setPageTitle])

  useEffect(() => {
    let cancelled = false

    sitemapApi
      .getSitemapEntries()
      .then((data) => {
        if (!cancelled) {
          setEntries(data)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEntries([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [sitemapApi])

  if (entries === null) {
    return <LoadingModal open={getShowPageLoadingModal()} />
  }

  const generatedAt = formatGeneratedAt(findGeneratedAt(entries))

  return (
    <div className="public-card p-4 p-lg-5">
      {generatedAt ? <p className="text-secondary mb-4">Last generated: {generatedAt}</p> : null}

      {entries.length > 0 ? (
        <ul className="list-unstyled mb-0">
          {entries.map((entry) => (
            <li key={entry.id} style={{ paddingLeft: sitemapIndentPx(entry.lvl) }}>
              <a href={entry.loc}>{entry.title}</a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-secondary mb-0">Sitemap has not been generated yet.</p>
      )}
    </div>
  )
}
