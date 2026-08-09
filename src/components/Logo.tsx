/**
 * Asas Thaki mark.
 *
 * ⚠️  PLACEHOLDER — the brand logo referenced in the brief did not reach this
 * environment, so this is a designed stand-in built from the same geometry as
 * the monolith: a hexagonal crystal whose inner facets read as an "A", seated
 * on a foundation rule. It is drawn from the palette tokens, so it inherits
 * any rebrand automatically.
 *
 * To drop in the real logo:
 *   1. Save it as `public/logo.svg` (and `public/logo-mark.svg` for the
 *      square/favicon variant).
 *   2. Set `USE_FILE` below to true.
 * Nothing else needs to change — every surface renders through this component.
 */

const USE_FILE = false

interface Props {
  /** Rendered height in px; width follows the aspect ratio. */
  size?: number
  /** Show the wordmark alongside the mark. */
  withWordmark?: boolean
  className?: string
}

export function Logo({ size = 28, withWordmark = false, className }: Props) {
  if (USE_FILE) {
    return (
      <img
        src={withWordmark ? './logo.svg' : './logo-mark.svg'}
        alt="Asas Thaki"
        height={size}
        style={{ height: size, width: 'auto' }}
        className={className}
      />
    )
  }

  return (
    <span className={`logo ${className ?? ''}`} style={{ ['--logo-size' as string]: `${size}px` }}>
      <svg
        viewBox="0 0 40 44"
        height={size}
        width={(size * 40) / 44}
        role="img"
        aria-label="Asas Thaki"
        fill="none"
      >
        <title>Asas Thaki</title>
        <defs>
          <linearGradient id="at-edge" x1="20" y1="0" x2="20" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--c-primary)" />
            <stop offset="0.55" stopColor="var(--c-primary)" stopOpacity="0.75" />
            <stop offset="1" stopColor="var(--c-secondary)" />
          </linearGradient>
          <linearGradient id="at-face" x1="6" y1="4" x2="34" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--c-primary)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--c-secondary)" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Crystal body — hexagonal prism with a pointed termination. */}
        <path
          d="M20 1.5 34.5 11v22L20 42.5 5.5 33V11L20 1.5Z"
          fill="url(#at-face)"
          stroke="url(#at-edge)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Inner "A": two rising strokes meeting at the apex, crossed by the
            foundation bar. */}
        <path
          d="M13 31 20 12.5 27 31"
          stroke="var(--c-primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 24.5h8"
          stroke="var(--c-accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Lattice node at the apex — the "intelligent" half of the name. */}
        <circle cx="20" cy="12.5" r="2.1" fill="var(--c-primary)" />
      </svg>

      {withWordmark && (
        <span className="logo__word">
          <span>Asas</span>
          <span className="logo__word-thin">Thaki</span>
        </span>
      )}
    </span>
  )
}
