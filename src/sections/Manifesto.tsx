import { useEffect, useRef } from 'react'
import { manifesto } from '../data/content'
import { gsap } from '../lib/scroll'
import { brand } from '../lib/brand'

/**
 * Act IV — manifesto.
 *
 * Three declarative lines, revealed word by word against the darkest part of
 * the descent. The camera is directly under the monolith here, so the copy is
 * deliberately sparse — the scene is doing the talking.
 */
export function Manifesto() {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.manifesto__line').forEach((line) => {
        const words = line.querySelectorAll('.manifesto__word-inner')
        gsap.fromTo(
          words,
          { yPercent: 108, opacity: 0, rotateX: -55 },
          {
            yPercent: 0,
            opacity: 1,
            rotateX: 0,
            duration: 1.2,
            stagger: 0.055,
            ease: 'expo.out',
            scrollTrigger: { trigger: line, start: 'top 80%', once: true },
          },
        )
      })

      gsap.fromTo(
        '.manifesto__sig',
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.manifesto__sig', start: 'top 88%', once: true },
        },
      )
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="act act--manifesto" id="manifesto">
      <div className="u-shell">
        <header className="act__head">
          <span className="act__chapter">{manifesto.chapter}</span>
          <span className="u-label">{manifesto.label}</span>
        </header>

        <blockquote className="manifesto">
          {manifesto.lines.map((line, i) => (
            <p className="manifesto__line" key={i}>
              {line.split(' ').map((word, j) => (
                <span className="manifesto__word" key={j}>
                  <span className="manifesto__word-inner">{word}</span>
                </span>
              ))}
            </p>
          ))}
        </blockquote>

        <p className="manifesto__sig">
          <span>{brand.name}</span>
          <span className="ar manifesto__sig-ar">{brand.nameArabic}</span>
        </p>
      </div>
    </section>
  )
}
