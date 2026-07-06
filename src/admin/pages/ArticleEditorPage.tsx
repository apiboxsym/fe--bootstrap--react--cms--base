import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createArticlesApi } from '../features/articles/articlesApi'
import { RichTextEditor } from '../components/RichTextEditor'
import { DateTimePicker } from '../components/DateTimePicker'
import { MediaFileUploader } from '../components/media/MediaFileUploader'
import type { ImagePreset, MediaItem } from '../components/media/mediaTypes'
import {
  buildRestoreFormState,
  buildSoftDeleteFormState,
  createArticleFormState,
  createNewArticleFormState,
  toArticleUpsertPayload,
  validateArticleFormState,
  type ArticleFormState,
} from '../features/articles/articleFormTypes'
import { useAdminAuth } from '../auth/useAdminAuth'
import { HttpError } from '../../shared/types/http'
import {
  buildArticlesGridFallbackPath,
  buildStoredArticlesGridPath,
  type ArticlesGridNavigationState,
} from '../features/articles/articlesGridRoute'
import { readStoredArticlesGridContext } from '../features/articles/articlesGridStorage'

const articleImagePresets: ImagePreset[] = [
  { key: '600x600', width: 600, height: 600 },
  { key: '150x150', width: 150, height: 150 },
]

const articleStatusOptions = [
  { value: '1', label: 'New' },
  { value: '2', label: 'Active' },
  { value: '3', label: 'In review' },
  { value: '4', label: 'Deleted' },
]

const publicationStatusOptions = [
  { value: '1', label: 'Draft' },
  { value: '2', label: 'Published' },
  { value: '3', label: 'Archived' },
]

function resolveRequestedType(requestedType: string | null) {
  return requestedType === 'page' ||
    requestedType === 'external_url' ||
    requestedType === 'section'
    ? requestedType
    : 'section'
}

function getErrorMessage(error: unknown): string {
  if (error instanceof HttpError && error.status === 401) {
    return 'Article editor requires a valid JWT. Log in again and retry.'
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Failed to save article.'
}

function renderBooleanField(
  formState: ArticleFormState,
  setFormState: React.Dispatch<React.SetStateAction<ArticleFormState>>,
  id: keyof Pick<
    ArticleFormState,
    | 'showPreviewOnHome'
    | 'showContentOnHome'
    | 'showInHorizontalMenu'
    | 'showInVerticalMenu'
    | 'showInFooterMenu'
  >,
  label: string,
) {
  return (
    <label className="form-check" htmlFor={id}>
      <input
        id={id}
        className="form-check-input"
        type="checkbox"
        checked={formState[id]}
        onChange={(event) =>
          setFormState((current) => ({
            ...current,
            [id]: event.target.checked,
          }))
        }
      />
      <span className="form-check-label">{label}</span>
    </label>
  )
}

export function ArticleEditorPage() {
  const { token } = useAdminAuth()
  const { articleId } = useParams()
  const isEditing = Boolean(articleId)
  const [searchParams] = useSearchParams()
  const requestedType = searchParams.get('type')
  const requestedParentId =
    searchParams.get('parentId') ?? searchParams.get('parent')
  const navigate = useNavigate()
  const articlesApi = useMemo(() => createArticlesApi(), [])
  const [formState, setFormState] = useState<ArticleFormState>(
    createNewArticleFormState(
      resolveRequestedType(requestedType),
      requestedParentId,
    ),
  )
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  function navigateToArticlesGrid(notice?: string) {
    const storedGridContext = readStoredArticlesGridContext()
    const path = storedGridContext
      ? buildStoredArticlesGridPath(storedGridContext)
      : buildArticlesGridFallbackPath()
    const navigationState: ArticlesGridNavigationState = {
      restoreGridContext: Boolean(storedGridContext),
    }

    if (notice) {
      navigationState.notice = notice
    }

    navigate(path, {
      replace: true,
      state: navigationState,
    })
  }

  useEffect(() => {
    if (!token) {
      setError('Admin session is missing a bearer token.')
      return
    }

    if (!articleId) {
      setLoading(false)
      setFormState(
        createNewArticleFormState(
          resolveRequestedType(requestedType),
          requestedParentId,
        ),
      )
      return
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    void articlesApi
      .getOne(token, articleId)
      .then((article) => {
        if (cancelled) {
          return
        }

        setFormState(createArticleFormState(article))
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(getErrorMessage(loadError))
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
  }, [articleId, articlesApi, requestedParentId, requestedType, token])

  async function submitForm(nextFormState: ArticleFormState) {
    if (!token) {
      setError('Admin session is missing a bearer token.')
      return
    }

    const validationError = validateArticleFormState(
      nextFormState,
      [],
    )
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)
    setError(undefined)

    try {
      const payload = toArticleUpsertPayload(nextFormState)

      if (nextFormState.articleIri) {
        await articlesApi.update(token, nextFormState.articleIri, payload)
        navigateToArticlesGrid('Record saved successfully')
      } else {
        await articlesApi.create(token, payload)
        navigateToArticlesGrid('Record saved successfully')
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await submitForm(formState)
  }

  async function handleSoftDelete() {
    const nextFormState = buildSoftDeleteFormState(
      formState,
      new Date().toISOString(),
    )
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
          <p className="text-uppercase small text-secondary mb-2">
            Article Editor
          </p>
          <h2 className="h3 mb-2">
            {articleId ? 'Edit article' : 'Create article'}
          </h2>
          <p className="text-secondary mb-0">
            Hidden parent field stores UUID. Write payloads convert `parent`
            to IRI automatically. Leave `slug` empty when
            backend generation is desired.
          </p>
        </div>
      </section>

      <section className="admin-panel p-4">
        {error ? (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-secondary mb-0">Loading article editor...</p>
        ) : (
          <form className="d-grid gap-3" onSubmit={handleSubmitForm}>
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

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <div className="form-label mb-2">Type</div>
                <div className="form-control-plaintext fw-semibold text-capitalize">
                  {formState.type}
                </div>
              </div>

              <div className="col-12 col-md-6">
                <label className="form-label">
                  Slug
                  <input
                    className="form-control mt-2"
                    value={formState.slug}
                    onChange={(event) =>
                      setFormState((current) => ({
                        ...current,
                        slug: event.target.value,
                      }))
                    }
                    placeholder="Leave empty for backend generation"
                  />
                </label>
              </div>
            </div>

            <input
              type="hidden"
              value={formState.parent}
              readOnly
            />

            {formState.parent.trim() ? (
              <div className="small text-secondary">
                Parent must reference an article of type `section`.
              </div>
            ) : (
              <div className="small text-secondary">
                Root-level records should use type `section`.
              </div>
            )}

            <label className="form-label">
              External URL
              <input
                className="form-control mt-2"
                value={formState.url}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    url: event.target.value,
                  }))
                }
                placeholder="Required for external_url"
              />
            </label>

            {formState.type === 'external_url' ? (
              <div className="small text-secondary">
                `external_url` requires the `url` field before save.
              </div>
            ) : null}

            <label className="form-label">
              Published At
              <DateTimePicker
                value={formState.publishedAt}
                onChange={(nextValue) =>
                  setFormState((current) => ({
                    ...current,
                    publishedAt: nextValue,
                  }))
                }
                placeholder="2026-07-04T10:00:00+00:00"
              />
            </label>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className="form-label">
                  Publication Status
                  <select
                    className="form-select mt-2"
                    value={formState.publicationStatus}
                    onChange={(event) =>
                      setFormState((current) => ({
                        ...current,
                        publicationStatus: event.target.value,
                      }))
                    }
                  >
                    {publicationStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="col-12 col-md-6">
                <label className="form-label">
                  Status
                  <select
                    className="form-select mt-2"
                    value={formState.status}
                    onChange={(event) =>
                      setFormState((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                  >
                    {articleStatusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <RichTextEditor
              label="Preview"
              value={formState.preview}
              placeholder="Short formatted preview for listings or teasers"
              minHeight="10rem"
              onChange={(nextValue) =>
                setFormState((current) => ({
                  ...current,
                  preview: nextValue,
                }))
              }
            />

            <RichTextEditor
              label="Content"
              value={formState.content}
              placeholder="Main article body"
              minHeight="18rem"
              onChange={(nextValue) =>
                setFormState((current) => ({
                  ...current,
                  content: nextValue,
                }))
              }
            />

            <div>
              <div className="form-label mb-2">Gallery</div>
              <p className="small text-secondary mb-2">
                Images are kept in this form only for now — the backend
                `Article` resource does not yet expose a media field, so the
                gallery is not saved.
              </p>
              <MediaFileUploader
                value={formState.images ?? []}
                onChange={(images: MediaItem[]) =>
                  setFormState((current) => ({
                    ...current,
                    images,
                  }))
                }
                imagePresets={articleImagePresets}
              />
            </div>

            <label className="form-label">
              Meta Title
              <input
                className="form-control mt-2"
                value={formState.metaTitle}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    metaTitle: event.target.value,
                  }))
                }
              />
            </label>

            <label className="form-label">
              Meta Description
              <textarea
                className="form-control mt-2"
                rows={3}
                value={formState.metaDescription}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    metaDescription: event.target.value,
                  }))
                }
              />
            </label>

            <div className="row g-3">
              <div className="col-12 col-lg-4">
                {renderBooleanField(formState, setFormState, 'showPreviewOnHome', 'Show preview on home')}
              </div>
              <div className="col-12 col-lg-4">
                {renderBooleanField(formState, setFormState, 'showContentOnHome', 'Show content on home')}
              </div>
              <div className="col-12 col-lg-4">
                {renderBooleanField(formState, setFormState, 'showInHorizontalMenu', 'Show in horizontal menu')}
              </div>
              <div className="col-12 col-lg-4">
                {renderBooleanField(formState, setFormState, 'showInVerticalMenu', 'Show in vertical menu')}
              </div>
              <div className="col-12 col-lg-4">
                {renderBooleanField(formState, setFormState, 'showInFooterMenu', 'Show in footer menu')}
              </div>
            </div>

            <hr className="my-1" />

            <div className="d-flex flex-column flex-md-row justify-content-between gap-2 align-items-stretch align-items-md-center">
              <div className="d-flex flex-column flex-md-row gap-2">
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  disabled={saving}
                  onClick={() => navigateToArticlesGrid()}
                >
                  Cancel
                </button>

                {formState.articleIri ? (
                  <button
                    className="btn btn-outline-danger"
                    type="button"
                    disabled={saving}
                    onClick={handleSoftDelete}
                  >
                    Soft delete
                  </button>
                ) : null}

                {formState.articleIri &&
                (formState.status === '4' || !!formState.deletedAt.trim()) ? (
                  <button
                    className="btn btn-outline-success"
                    type="button"
                    disabled={saving}
                    onClick={handleRestore}
                  >
                    Restore article
                  </button>
                ) : null}
              </div>

              <div className="d-flex justify-content-md-end">
                <button className="btn btn-dark" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
