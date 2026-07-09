import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowCounterclockwise, CheckLg, Trash, XLg } from 'react-bootstrap-icons'
import { createSiteSettingsApi } from '../features/siteSettings/siteSettingsApi'
import {
  buildRestoreFormState,
  buildSoftDeleteFormState,
  createSiteSettingFormState,
  emptySiteSettingFormState,
  isProtectedSiteSetting,
  toSiteSettingUpsertPayload,
  validateSiteSettingFormState,
  type SiteSettingData,
  type SiteSettingFormState,
} from '../features/siteSettings/siteSettingFormTypes'
import { JsonEditorInline } from '../components/jsonEditor'
import { Feedback } from '../components/Feedback'
import { SavingModal } from '../components/SavingModal'
import { IconButton } from '../components/IconButton'
import { useAdminAuth } from '../auth/useAdminAuth'
import { useAdminApiErrorHandler } from '../auth/useAdminApiErrorHandler'

export function SiteSettingEditorPage() {
  const { token } = useAdminAuth()
  const handleApiError = useAdminApiErrorHandler()
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const highlightGroups = (location.state as { highlightGroups?: string[] } | null)?.highlightGroups
  const siteSettingsApi = useMemo(() => createSiteSettingsApi(), [])

  const [formState, setFormState] = useState<SiteSettingFormState>({
    ...emptySiteSettingFormState,
  })
  const [loadedTitle, setLoadedTitle] = useState<string>('')
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [dataValid, setDataValid] = useState(true)

  const isProtected = isEditing && isProtectedSiteSetting(loadedTitle)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      setFormState({ ...emptySiteSettingFormState })
      setLoadedTitle('')
      return
    }

    if (!token) {
      setError('Admin session is missing a bearer token.')
      return
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    siteSettingsApi
      .getOne(token, id)
      .then((record) => {
        if (cancelled) {
          return
        }

        setFormState(createSiteSettingFormState(record))
        setLoadedTitle(record.title)
        setDataValid(true)
      })
      .catch((loadError) => {
        if (!cancelled) {
          const message = handleApiError(loadError, 'Failed to load site setting.')
          if (message) {
            setError(message)
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [handleApiError, id, siteSettingsApi, token])

  function navigateToGrid(notice?: string) {
    navigate('/site-settings', {
      replace: true,
      state: notice ? { notice } : null,
    })
  }

  async function submitForm(nextFormState: SiteSettingFormState) {
    if (!token) {
      setError('Admin session is missing a bearer token.')
      return
    }

    const validationError = validateSiteSettingFormState(nextFormState)
    if (validationError) {
      setError(validationError)
      return
    }

    if (!dataValid) {
      setError('Fix the highlighted problems in Data before saving.')
      return
    }

    setSaving(true)
    setError(undefined)

    try {
      const payload = toSiteSettingUpsertPayload(nextFormState)

      if (nextFormState.siteSettingIri) {
        await siteSettingsApi.update(token, nextFormState.siteSettingIri, payload)
      } else {
        await siteSettingsApi.create(token, payload)
      }

      navigateToGrid('Record saved successfully')
    } catch (submitError) {
      const message = handleApiError(submitError, 'Failed to save site setting.')
      if (message) {
        setError(message)
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmitForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await submitForm(formState)
  }

  async function handleSoftDelete() {
    const nextFormState = buildSoftDeleteFormState(formState, new Date().toISOString())
    setFormState(nextFormState)
    await submitForm(nextFormState)
  }

  async function handleRestore() {
    const nextFormState = buildRestoreFormState(formState)
    setFormState(nextFormState)
    await submitForm(nextFormState)
  }

  return (
    <div className="d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <div>
          <h2 className="h3 mb-2">{id ? 'Edit site setting' : 'Create site setting'}</h2>
        </div>
      </section>

      <SavingModal open={saving} />

      <section className="admin-panel p-4">
        <Feedback
          message={error ? { type: 'error', text: error } : null}
          onClose={() => setError(undefined)}
        />

        {loading ? (
          <p className="text-secondary mb-0">Loading site setting editor...</p>
        ) : (
          <form className="d-grid gap-3" onSubmit={handleSubmitForm}>
            {isProtected ? (
              <div className="alert alert-warning mb-0" role="alert">
                This record&apos;s <code>data</code> feeds every page on the live site — changes
                apply immediately on next load. Renaming its <code>title</code> away from{' '}
                <code>site</code> will break that lookup — edit it carefully.
              </div>
            ) : null}

            {highlightGroups && highlightGroups.length > 0 ? (
              <div className="alert alert-info mb-0" role="alert">
                The following fields were just created with their default values (highlighted
                below):{' '}
                {highlightGroups.map((group, index) => (
                  <span key={group}>
                    <code>{group}</code>
                    {index < highlightGroups.length - 1 ? ', ' : ''}
                  </span>
                ))}
                .
              </div>
            ) : null}

            <label className="form-label">
              Title
              <input
                className="form-control mt-2"
                value={formState.title}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                required
              />
            </label>

            <input type="hidden" value={formState.status} readOnly />

            <div>
              <div className="form-label mb-2">Data</div>
              <JsonEditorInline
                value={formState.data}
                onChange={(next) =>
                  setFormState((current) => ({ ...current, data: next as SiteSettingData }))
                }
                onValidityChange={setDataValid}
                highlightKeys={highlightGroups}
              />
            </div>

            <hr className="my-1" />

            <div className="d-flex flex-column flex-md-row justify-content-between gap-2 align-items-stretch align-items-md-center">
              <div className="d-flex flex-column flex-md-row gap-2">
                <IconButton
                  icon={XLg}
                  label="Cancel"
                  className="btn btn-outline-secondary"
                  disabled={saving}
                  onClick={() => navigateToGrid()}
                />

                {formState.siteSettingIri ? (
                  <IconButton
                    icon={Trash}
                    label="Soft delete"
                    className="btn btn-outline-danger"
                    disabled={saving}
                    onClick={handleSoftDelete}
                  />
                ) : null}

                {formState.siteSettingIri &&
                (formState.status === '4' || !!formState.deletedAt.trim()) ? (
                  <IconButton
                    icon={ArrowCounterclockwise}
                    label="Restore"
                    className="btn btn-outline-success"
                    disabled={saving}
                    onClick={handleRestore}
                  />
                ) : null}
              </div>

              <div className="d-flex justify-content-md-end">
                <IconButton
                  icon={CheckLg}
                  label={saving ? 'Saving...' : 'Save'}
                  className="btn btn-dark"
                  type="submit"
                  disabled={saving || !dataValid}
                  loading={saving}
                />
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
