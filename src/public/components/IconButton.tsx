import type { ButtonHTMLAttributes, ComponentType } from 'react'

type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>

type IconButtonProps = {
  icon: IconComponent
  label: string
  loading?: boolean
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'aria-label'>

/**
 * Icon-only action button — the visible label moved into `title`/
 * `aria-label` (a native tooltip) instead of button text, per the
 * icon-button sweep. `loading` swaps the icon for a Bootstrap
 * `spinner-border` (pure CSS, no JS bundle needed) rather than adding a
 * spin animation to the icon itself. Public-only copy of the admin
 * component of the same name — kept separate per the app boundary rather
 * than shared, matching the rest of this codebase's convention (e.g.
 * `LoadingModal.tsx`).
 */
export function IconButton({
  icon: Icon,
  label,
  loading = false,
  type = 'button',
  className = '',
  ...rest
}: IconButtonProps) {
  return (
    <button type={type} title={label} aria-label={label} className={className} {...rest}>
      {loading ? (
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      ) : (
        <Icon aria-hidden={true} />
      )}
    </button>
  )
}
