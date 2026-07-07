import { useState, type FormEvent } from 'react'

export function PublicSearchForm() {
  const [query, setQuery] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      <button className="btn btn-dark" type="submit">
        Go
      </button>
    </form>
  )
}
