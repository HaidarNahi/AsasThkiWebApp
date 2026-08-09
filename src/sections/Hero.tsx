import { useEffect, useRef } from 'react'
import { hero } from '../data/content'
import { gsap, onScroll, scrollTo } from '../lib/scroll'
import { ScrambleText } from '../components/Type'

/**
 * Act 0 — the hero.
 *
 * The wordmark is split into two lines that sit either side of the monolith,
 * so the 3D object reads as part of the typography rather than a background
 * image. Both halves drift apart and blur out as the viewer descends.
 */
export function Hero({ entered }: { entered: boolean }) {
  const root = useRef<HTMLElement>(null)

  // Entrance, once the intro gate clears.
  useEffect(() => {
    if (!entered) return
    const el = root.current
    if (!el) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.15 })
      tl.fromTo(
        '.hero__word-inner',
        { yPercent: 116, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 1.5, stagger: 0.11, ease: 'expo.out' },
      )
        .fromTo(
          '.hero__eyebrow',
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' },
          '-=1.05',
        )
        .fromTo(
          '.hero__lede',
          { opacity: 0, y: 22, filter: 'blur(8px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out' },
          '-=0.85',
        )
        .fromTo(
          '.hero__cue',
          { opacity: 0 },
          { opacity: 1, duration: 0.8, ease: 'power2.out' },
          '-=0.6',
        )
    }, el)

    return () => ctx.revert()
  }, [entered])

  // Scroll-linked exit: the two halves separate horizontally and fade.
  useEffect(() => {
    const el = root.current
    if (!el) return

    const left = el.querySelector<HTMLElement>('.hero__word--a')
    const right = el.querySelector<HTMLElement>('.hero__word--b')
    const meta = el.querySelector<HTMLElement>('.hero__meta')

    return onScroll(({ scroll }) => {
      const vh = window.innerHeight
      const p = Math.min(1, scroll / vh)
      if (left) {
        left.style.transform = `translate3d(${-p * 26}vw, ${p * 4}vh, 0)`
        left.style.opacity = String(1 - p * 1.25)
      }
      if (right) {
        right.style.transform = `translate3d(${p * 26}vw, ${p * 4}vh, 0)`
        right.style.opacity = String(1 - p * 1.25)
      }
      if (meta) {
        meta.style.opacity = String(1 - p * 2)
        meta.style.transform = `translate3d(0, ${p * -30}px, 0)`
      }
    })
  }, [])

  return (
    <section ref={root} className="hero" id="top">
      <p className="hero__eyebrow u-label">{hero.eyebrow}</p>

      <div className="hero__inner">
        <h1 className="hero__word-group">
          <span className="u-sr">
            {hero.title[0]} {hero.title[1]} — {hero.subtitle}
          </span>
          <span className="hero__word hero__word--a" aria-hidden="true">
            <span className="hero__word-inner">{hero.title[0]}</span>
          </span>
          <span className="hero__word hero__word--b" aria-hidden="true">
            <span className="hero__word-inner">{hero.title[1]}</span>
          </span>
        </h1>

        <div className="hero__meta">
          <ScrambleText
            text={hero.subtitle}
            className="hero__subtitle"
            trigger={false}
            delay={1.5}
            duration={1.4}
          />
          <p className="hero__lede">{hero.lede}</p>
        </div>
      </div>

      <button
        type="button"
        className="hero__cue"
        onClick={() => scrollTo('#foundation', -20)}
      >
        <span className="u-label">{hero.scrollCue}</span>
        <span className="hero__cue-line" aria-hidden="true" />
      </button>
    </section>
  )
}
