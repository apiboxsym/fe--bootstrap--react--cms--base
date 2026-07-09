import type { ButtonHTMLAttributes, ComponentType } from 'react'
import { Link } from 'react-router-dom'

type IconComponent = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>

type IconButtonProps = {
  icon: IconComponent
  label: string
  loading?: boolean
  badge?: number
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'aria-label'>

/**
 * Icon-only action button — the visible label moved into `title`/
 * `aria-label` (a native tooltip) instead of button text, per the
 * icon-button sweep. `loading` swaps the icon for a Bootstrap
 * `spinner-border` (pure CSS, no JS bundle needed) rather than adding a
 * spin animation to the icon itself.
 */
export function IconButton({
  icon: Icon,
  label,
  loading = false,
  badge,
  type = 'button',
  className = '',
  ...rest
}: IconButtonProps) {
  return (
    <button type={type} title={label} aria-label={label} className={`position-relative ${className}`} {...rest}>
      {loading ? (
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      ) : (
        <Icon aria-hidden={true} />
      )}
      {typeof badge === 'number' && badge > 0 ? (
        <span className="badge rounded-pill bg-danger admin-icon-button__badge">{badge}</span>
      ) : null}
    </button>
  )
}

type IconLinkButtonProps = {
  icon: IconComponent
  label: string
  to: string
  className?: string
}

/** Same visual/tooltip contract as `IconButton`, for `.btn`-styled navigation links instead of actions. */
export function IconLinkButton({ icon: Icon, label, to, className = '' }: IconLinkButtonProps) {
  return (
    <Link to={to} title={label} aria-label={label} className={className}>
      <Icon aria-hidden={true} />
    </Link>
  )
}
