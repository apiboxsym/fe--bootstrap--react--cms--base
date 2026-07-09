import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'react-bootstrap-icons'
import { IconButton } from './IconButton'

export function PublicSearchForm() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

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
        placeholder="Search"
        aria-label="Search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <IconButton icon={Search} label="Go" className="btn btn-dark" type="submit" />
    </form>
  )
}
