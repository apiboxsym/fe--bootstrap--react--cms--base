import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { BoxArrowInRight } from 'react-bootstrap-icons'
import { useAdminAuth } from '../auth/useAdminAuth'
import { getAppEnv } from '../../shared/config/env'
import { Feedback } from '../components/Feedback'
import { IconButton } from '../components/IconButton'

export function LoginPage() {
  const env = getAppEnv()
  const navigate = useNavigate()
  const { login } = useAdminAuth()
  const [email, setEmail] = useState('admin@user.loc')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setSubmitting(true)

    try {
      await login({ email, password })
      navigate('/', { replace: true })
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to sign in with the current configuration.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-app-shell d-flex min-vh-100 align-items-center justify-content-center p-4">
      <div className="admin-login-card rounded-4 p-4 p-md-5">
        <p className="text-uppercase small text-secondary mb-2">CMS Admin</p>
        <h1 className="h2 mb-3">Sign in</h1>

        {!env.backendBaseUrl ? (
          <div className="alert alert-warning" role="alert">
            `VITE_CMS_API_BASE_URL` or `VITE_BACKEND_BASE_URL` is not configured
            yet.
          </div>
        ) : null}

        <form className="d-grid gap-3" onSubmit={handleSubmit}>
          <label className="form-label">
            Email
            <input
              className="form-control mt-2"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="form-label">
            Password
            <input
              className="form-control mt-2"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <Feedback
            message={error ? { type: 'error', text: error } : null}
            onClose={() => setError(undefined)}
          />

          <IconButton
            icon={BoxArrowInRight}
            label={submitting ? 'Signing in…' : 'Sign in'}
            className="btn btn-dark btn-lg"
            type="submit"
            disabled={submitting}
            loading={submitting}
          />
        </form>
      </div>
    </div>
  )
}
