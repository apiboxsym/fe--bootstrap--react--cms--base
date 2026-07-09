import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowCounterclockwise, CheckLg, PaletteFill, Trash, XLg } from 'react-bootstrap-icons'
import { createArticlesApi } from '../features/articles/articlesApi'
import { createArticleImagesApi } from '../features/articles/articleImagesApi'
import {
  buildArticleImageIriFromId,
  mapArticleImageRecordToMediaItem,
} from '../features/articles/articleImagesApiHelpers'
import {
  buildEffectiveParentChain,
  isSkinsSiteSetting,
  parseSkinsConfig,
  resolveAutoAssignedSkin,
  DEFAULT_AUTO_ASSIGNED_SKIN,
} from '../features/articles/articleSkinAutoAssign'
import { createSiteSettingsApi } from '../features/siteSettings/siteSettingsApi'
import { RichTextEditor } from '../components/RichTextEditor'
import { DateTimePicker } from '../components/DateTimePicker'
import { MediaFileUploader } from '../components/media/MediaFileUploader'
import { Feedback } from '../components/Feedback'
import { SavingModal } from '../components/SavingModal'
import { SkinPickerModal } from '../components/SkinPickerModal'
import { IconButton } from '../components/IconButton'
import { exportMediaItemsWithBase64 } from '../components/media/mediaExport'
import type { MediaItem } from '../components/media/mediaTypes'
import { getImagePresets } from '../../shared/config/siteSettings'
import { getArticleSkinMeta } from '../../shared/config/articleSkins'
import {
  articleStatusOptions,
  buildRestoreFormState,
  buildSoftDeleteFormState,
  createArticleFormState,
  createNewArticleFormState,
  toArticleUpsertPayload,
  validateArticleFormState,
  type ArticleFormState,
} from '../features/articles/articleFormTypes'
import { useAdminAuth } from '../auth/useAdminAuth'
import { useAdminApiErrorHandler } from '../auth/useAdminApiErrorHandler'
import {
  buildArticlesGridFallbackPath,
  buildStoredArticlesGridPath,
  type ArticlesGridNavigationState,
} from '../features/articles/articlesGridRoute'
import { readStoredArticlesGridContext } from '../features/articles/articlesGridStorage'

const articleImagePresets = getImagePresets('article')

const articleTypeLabels: Record<'page' | 'section' | 'external_url', string> = {
  page: 'Page',
  section: 'Section',
  external_url: 'External URL',
}

type AncestorCrumb = { id: string; title: string }

function resolveRequestedType(requestedType: string | null) {
  return requestedType === 'page' ||
    requestedType === 'external_url' ||
    requestedType === 'section'
    ? requestedType
    : 'section'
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
  const handleApiError = useAdminApiErrorHandler()
  const { articleId } = useParams()
  const isEditing = Boolean(articleId)
  const [searchParams] = useSearchParams()
  const requestedType = searchParams.get('type')
  const requestedParentId =
    searchParams.get('parentId') ?? searchParams.get('parent')
  const navigate = useNavigate()
  const articlesApi = useMemo(() => createArticlesApi(), [])
  const articleImagesApi = useMemo(() => createArticleImagesApi(), [])
  const siteSettingsApi = useMemo(() => createSiteSettingsApi(), [])
  const [formState, setFormState] = useState<ArticleFormState>(
    createNewArticleFormState(
      resolveRequestedType(requestedType),
      requestedParentId,
    ),
  )
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [skinModalOpen, setSkinModalOpen] = useState(false)
  const [ancestorChain, setAncestorChain] = useState<AncestorCrumb[]>([])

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
      const baseFormState = createNewArticleFormState(
        resolveRequestedType(requestedType),
        requestedParentId,
      )
      const parentId = baseFormState.parent.trim()

      if (!parentId) {
        setLoading(false)
        setFormState({ ...baseFormState, skin: DEFAULT_AUTO_ASSIGNED_SKIN })
        setAncestorChain([])
        return
      }

      let cancelledNew = false
      setLoading(true)
      setFormState(baseFormState)

      Promise.all([articlesApi.getOne(token, parentId), siteSettingsApi.getCollection(token)])
        .then(([parentRecord, siteSettingsCollection]) => {
          if (cancelledNew) {
            return
          }

          const skinsRecord = siteSettingsCollection.member.find((record) =>
            isSkinsSiteSetting(record.title),
          )
          const skinsConfig = parseSkinsConfig(skinsRecord?.data)
          const parentChain = buildEffectiveParentChain(parentRecord)
          const resolvedSkin = resolveAutoAssignedSkin(skinsConfig, parentChain)

          setFormState((current) => ({ ...current, skin: resolvedSkin }))
          setAncestorChain([
            ...(parentRecord.parentChain ?? []).map((ancestor) => ({
              id: ancestor.id,
              title: ancestor.title,
            })),
            {
              id: parentRecord.id ?? parentRecord['@id'].split('/').pop() ?? '',
              title: parentRecord.title,
            },
          ])
        })
        .catch(() => {
          // A convenience default, not a required load — silently fall back
          // rather than blocking the create form with an error banner.
          if (!cancelledNew) {
            setFormState((current) => ({ ...current, skin: DEFAULT_AUTO_ASSIGNED_SKIN }))
            setAncestorChain([])
          }
        })
        .finally(() => {
          if (!cancelledNew) {
            setLoading(false)
          }
        })

      return () => {
        cancelledNew = true
      }
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    void Promise.all([
      articlesApi.getOne(token, articleId),
      articleImagesApi.getCollection(token, articleId),
    ])
      .then(([article, imagesResponse]) => {
        if (cancelled) {
          return
        }

        setFormState({
          ...createArticleFormState(article),
          images: imagesResponse.member.map(mapArticleImageRecordToMediaItem),
        })
        setAncestorChain(
          (article.parentChain ?? []).map((ancestor) => ({
            id: ancestor.id,
            title: ancestor.title,
          })),
        )
      })
      .catch((loadError) => {
        if (!cancelled) {
          const message = handleApiError(loadError, 'Failed to load article.')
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
  }, [
    articleId,
    articleImagesApi,
    articlesApi,
    handleApiError,
    requestedParentId,
    requestedType,
    siteSettingsApi,
    token,
  ])

  async function persistGalleryImages(
    authToken: string,
    articleIri: string,
    items: MediaItem[],
  ): Promise<string | undefined> {
    if (items.length === 0) {
      return undefined
    }

    const exportedItems = await exportMediaItemsWithBase64(items)

    for (const item of exportedItems) {
      try {
        if (item.id) {
          await articleImagesApi.update(
            authToken,
            buildArticleImageIriFromId(item.id),
            item,
          )
        } else {
          await articleImagesApi.create(authToken, articleIri, item)
        }
      } catch (imageError) {
        const message = handleApiError(imageError, 'Failed to save image.')
        if (!message) {
          return 'Session expired while saving the gallery. Please sign in again.'
        }

        return `Article saved, but failed to save image "${item.filename}": ${message}`
      }
    }

    return undefined
  }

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

      const articleIri = nextFormState.articleIri
        ? (await articlesApi.update(token, nextFormState.articleIri, payload))['@id']
        : (await articlesApi.create(token, payload))['@id']

      const galleryError = await persistGalleryImages(
        token,
        articleIri,
        nextFormState.images ?? [],
      )

      if (galleryError) {
        setError(galleryError)
        return
      }

      navigateToArticlesGrid('Record saved successfully')
    } catch (submitError) {
      const message = handleApiError(submitError, 'Failed to save article.')
      if (message) {
        setError(message)
      }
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
          <h2 className="h3 mb-2 d-flex flex-wrap align-items-center gap-2">
            <span>{articleId ? 'Edit' : 'Create'}</span>
            {ancestorChain.map((crumb) => (
              <span className="d-flex align-items-center gap-2" key={crumb.id}>
                <Link className="text-decoration-none" to={`/articles?parentId=${crumb.id}`}>
                  {crumb.title}
                </Link>
                <span className="text-secondary">{'>'}</span>
              </span>
            ))}
            <span>{articleId ? formState.title || 'article' : articleTypeLabels[formState.type]}</span>
          </h2>
        </div>
      </section>

      <SavingModal open={saving} />

      <section className="admin-panel p-4">
        <Feedback
          message={error ? { type: 'error', text: error } : null}
          onClose={() => setError(undefined)}
        />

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

            <div>
              <div className="form-label mb-2">Skin</div>
              <div className="d-flex align-items-center gap-3">
                <span className="fw-semibold">
                  {getArticleSkinMeta(formState.type, formState.skin)?.label ??
                    getArticleSkinMeta(formState.type, 'default')?.label}
                </span>
                <IconButton
                  icon={PaletteFill}
                  label="Choose skin…"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setSkinModalOpen(true)}
                />
              </div>
            </div>

            <SkinPickerModal
              open={skinModalOpen}
              type={formState.type}
              selectedKey={formState.skin || 'default'}
              onSelect={(key) =>
                setFormState((current) => ({
                  ...current,
                  skin: key === 'default' ? '' : key,
                }))
              }
              onClose={() => setSkinModalOpen(false)}
            />

            <input
              type="hidden"
              value={formState.parent}
              readOnly
            />

            {!formState.parent.trim() ? (
              <div className="small text-secondary">
                Root-level records should use type `section`.
              </div>
            ) : null}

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
                New and reordered images are saved when you click Save below.
                Deleting an already-saved image removes it immediately.
              </p>
              <MediaFileUploader
                value={formState.images ?? []}
                onChange={(images: MediaItem[]) =>
                  setFormState((current) => ({
                    ...current,
                    images,
                  }))
                }
                onRemoveRequest={async (item) => {
                  if (!item.id || !token) {
                    return true
                  }

                  try {
                    await articleImagesApi.remove(
                      token,
                      buildArticleImageIriFromId(item.id),
                    )
                    return true
                  } catch (removeError) {
                    const message = handleApiError(removeError, 'Failed to delete image.')
                    if (message) {
                      setError(message)
                    }
                    return false
                  }
                }}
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
                <IconButton
                  icon={XLg}
                  label="Cancel"
                  className="btn btn-outline-secondary"
                  disabled={saving}
                  onClick={() => navigateToArticlesGrid()}
                />

                {formState.articleIri ? (
                  <IconButton
                    icon={Trash}
                    label="Soft delete"
                    className="btn btn-outline-danger"
                    disabled={saving}
                    onClick={handleSoftDelete}
                  />
                ) : null}

                {formState.articleIri &&
                (formState.status === '4' || !!formState.deletedAt.trim()) ? (
                  <IconButton
                    icon={ArrowCounterclockwise}
                    label="Restore article"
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
                  disabled={saving}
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
