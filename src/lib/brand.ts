/**
 * Single source of truth for the Asas Thaki identity.
 *
 * Everything visual keys off this file: the CSS custom properties in
 * `styles/tokens.css` mirror these values, and the WebGL layer imports them
 * directly so the 3D scene and the DOM never drift apart. Swapping the brand
 * palette is a one-file edit.
 */

export const brand = {
  name: 'Asas Thaki',
  nameArabic: 'أساس ذكي',
  /** Wordmark split for the staggered logotype animation. */
  wordmark: ['ASAS', 'THAKI'] as const,
  domain: 'asasthaki.dev',
  url: 'https://asasthaki.dev',
  email: 'hello@asasthaki.dev',
  tagline: 'The Intelligent Foundation',
  description:
    'Asas Thaki is a software solutions company engineering cloud platforms, custom software and intelligent systems — built on foundations that hold.',
} as const

/**
 * Palette. `base` is the void the monolith sits in; `primary` is the
 * signal colour that runs through the crystal lattice.
 */
export const palette = {
  /** Deep space background — the void. */
  base: '#05070a',
  baseElevated: '#0a0e14',
  baseSoft: '#111823',

  /** Primary signal — electric cyan. */
  primary: '#4de8ff',
  primaryDeep: '#12a7c9',

  /** Secondary — deep azure, used for depth and rim light. */
  secondary: '#1e6bff',
  secondaryDeep: '#0b2f7a',

  /** Accent — warm amber, used sparingly for contrast punctuation. */
  accent: '#ffb65c',

  /** Type. */
  text: '#eaf4ff',
  textMuted: '#8ea3bd',
  textFaint: '#4a5a70',

  line: 'rgba(234, 244, 255, 0.12)',
} as const

/** Numeric triplets (0..1) for direct use in three.js / shader uniforms. */
export const glColors = {
  base: [0.02, 0.027, 0.039],
  primary: [0.302, 0.91, 1.0],
  secondary: [0.118, 0.42, 1.0],
  accent: [1.0, 0.714, 0.361],
} as const

export type Palette = typeof palette
