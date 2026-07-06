import { useEffect } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { setMetaDescription } from '../utils/pageMeta'
import {
  getHomeMetaDescription,
  getHomeMetaTitle,
  getHomeTitle,
} from '../../shared/config/settings'

export function HomePage() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = getHomeMetaTitle() || getHomeTitle()
    setMetaDescription(getHomeMetaDescription())

    return () => {
      document.title = previousTitle
      setMetaDescription('')
    }
  }, [])

  return (
    <>
      <Breadcrumbs items={[]} />

      <h1 className="mb-0">{getHomeTitle()}</h1>

      <article className="public-card p-4 p-lg-5">
        <p className="text-secondary mb-0">
          Home page content composition is defined in a follow-up task.
        </p>
      </article>
    </>
  )
}
