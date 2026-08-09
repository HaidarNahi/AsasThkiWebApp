import { useEffect, useRef, type ReactNode } from 'react'
import { gsap, ScrollTrigger } from '../lib/scroll'
import { stage } from '../lib/stage'

/**
 * Text primitives.
 *
 * The reference experience renders its UI type through shaders. Doing that
 * here would mean baking an MSDF atlas and giving up selectable, screen-
 * reader-visible text — a bad trade for a company site. Instead the same
 * visual language is reproduced in the DOM: a per-character decode, a masked
 * per-line rise, and a velocity-driven skew, all of which stay real text.
 */

const GLYPHS = '01<>[]{}/\\|=+*#%&$@ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/**
 * Decodes into place, one character at a time, as if resolving from noise.
 * The final text is always present in the DOM for assistive tech — only the
 * visible glyphs are swapped during the animation.
 */
export function ScrambleText({
  text,
  as: Tag = 'span',
  className,
  delay = 0,
  duration = 1.1,
  trigger = true,
}: {
  text: string
  as?: 'span' | 'h1' | 'h2' | 'h3' | 'p' | 'div'
  className?: string
  delay?: number
  duration?: number
  /** When false, runs on mount instead of on scroll. */
  trigger?: boolean
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const visible = el.querySelector<HTMLElement>('[data-scramble-visible]')
    if (!visible) return

    if (stage.degraded) {
      visible.textContent = text
      return
    }

    const chars = text.split('')
    const settled = chars.map(() => false)

    const run = () => {
      const state = { p: 0 }
      return gsap.to(state, {
        p: 1,
        duration,
        delay,
        ease: 'power2.out',
        onUpdate: () => {
          const cutoff = state.p * chars.length
          let out = ''
          for (let i = 0; i < chars.length; i++) {
            if (chars[i] === ' ') {
              out += ' '
              continue
            }
            if (i < cutoff - 1) {
              settled[i] = true
              out += chars[i]
            } else if (i < cutoff + 4) {
              out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
            } else {
              out += ' '
            }
          }
          visible.textContent = out
        },
        onComplete: () => {
          visible.textContent = text
        },
      })
    }

    if (!trigger) {
      const tween = run()
      return () => {
        tween.kill()
      }
    }

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: run,
    })
    return () => st.kill()
  }, [text, delay, duration, trigger])

  return (
    <Tag ref={ref as never} className={className}>
      {/* Real text for assistive tech and search engines. */}
      <span className="u-sr">{text}</span>
      <span data-scramble-visible aria-hidden="true" className="scramble" />
    </Tag>
  )
}

/**
 * Masked line rise. Each child line sits inside an overflow-hidden clip and
 * translates up from below, staggered — the standard editorial reveal, tuned
 * to the same easing curve the camera uses.
 */
export function RiseLines({
  lines,
  as: Tag = 'div',
  className,
  lineClassName,
  stagger = 0.09,
  delay = 0,
  start = 'top 84%',
}: {
  lines: readonly string[]
  as?: 'div' | 'h1' | 'h2' | 'h3' | 'p'
  className?: string
  lineClassName?: string
  stagger?: number
  delay?: number
  start?: string
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const inner = el.querySelectorAll<HTMLElement>('.rise__inner')
    if (!inner.length) return

    gsap.set(inner, { yPercent: 118, opacity: 0 })

    const st = ScrollTrigger.create({
      trigger: el,
      start,
      once: true,
      onEnter: () => {
        gsap.to(inner, {
          yPercent: 0,
          opacity: 1,
          duration: 1.15,
          delay,
          stagger,
          ease: 'expo.out',
        })
      },
    })
    return () => st.kill()
  }, [lines, stagger, delay, start])

  return (
    <Tag ref={ref as never} className={className}>
      {lines.map((line, i) => (
        <span className={`rise ${lineClassName ?? ''}`} key={i}>
          <span className="rise__inner">{line}</span>
        </span>
      ))}
    </Tag>
  )
}

/** Generic scroll-in wrapper: fade, rise, and optional blur. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 34,
  blur = true,
  start = 'top 86%',
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  blur?: boolean
  start?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    gsap.set(el, { opacity: 0, y, filter: blur ? 'blur(9px)' : 'none' })

    const st = ScrollTrigger.create({
      trigger: el,
      start,
      once: true,
      onEnter: () =>
        gsap.to(el, {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 1.25,
          delay,
          ease: 'expo.out',
        }),
    })
    return () => st.kill()
  }, [delay, y, blur, start])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

/**
 * Counts a numeric value up when scrolled into view. Preserves any prefix or
 * suffix in the source string (e.g. "99.98%", "40+").
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const match = value.match(/^([^\d.]*)([\d.]+)(.*)$/)
    if (!match) {
      el.textContent = value
      return
    }
    const [, prefix, numStr, suffix] = match
    const target = parseFloat(numStr)
    const decimals = (numStr.split('.')[1] ?? '').length

    el.textContent = `${prefix}${(0).toFixed(decimals)}${suffix}`

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        const obj = { n: 0 }
        gsap.to(obj, {
          n: target,
          duration: 2,
          ease: 'expo.out',
          onUpdate: () => {
            el.textContent = `${prefix}${obj.n.toFixed(decimals)}${suffix}`
          },
        })
      },
    })
    return () => st.kill()
  }, [value])

  return <span ref={ref} className={className} />
}
