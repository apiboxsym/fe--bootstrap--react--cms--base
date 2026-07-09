import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Search } from 'react-bootstrap-icons'
import { IconButton } from './IconButton'

export function PublicSearchForm() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const { t } = useTranslation()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = query.trim()
    if (!trimmed) {
      return
    }

    navigate(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form className="input-group" role="search" onSubmit={handleSubmit}>
      <input
        type="search"
        className="form-control"
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <IconButton icon={Search} label={t('search.go')} className="btn btn-dark" type="submit" />
    </form>
  )
}
