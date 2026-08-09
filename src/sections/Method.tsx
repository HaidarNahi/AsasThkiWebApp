import { useEffect, useRef } from 'react'
import { process } from '../data/content'
import { gsap, ScrollTrigger } from '../lib/scroll'
import { RiseLines } from '../components/Type'

/**
 * Act III — method.
 *
 * A vertical spine with the five stages hung off it. The spine draws itself
 * as the viewer scrolls, and each stage lights up as its node is passed —
 * the same waypoint logic the audio uses, expressed visually.
 */
export function Method() {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return

    const ctx = gsap.context(() => {
      // Spine draw.
      gsap.fromTo(
        '.method__spine-fill',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          transformOrigin: 'top',
          scrollTrigger: {
            trigger: '.method__list',
            start: 'top 70%',
            end: 'bottom 78%',
            scrub: 0.6,
          },
        },
      )

      // Stage reveals.
      gsap.utils.toArray<HTMLElement>('.method__step').forEach((step, i) => {
        gsap.fromTo(
          step,
          { opacity: 0, x: -28, filter: 'blur(8px)' },
          {
            opacity: 1,
            x: 0,
            filter: 'blur(0px)',
            duration: 1,
            ease: 'expo.out',
            scrollTrigger: { trigger: step, start: 'top 82%', once: true },
          },
        )
        ScrollTrigger.create({
          trigger: step,
          start: 'top 62%',
          end: 'bottom 42%',
          onToggle: ({ isActive }) => step.classList.toggle('is-live', isActive),
          onEnter: () => step.classList.add('is-passed'),
        })
        // Nodes pop with a slight delay behind their text.
        gsap.fromTo(
          step.querySelector('.method__node'),
          { scale: 0 },
          {
            scale: 1,
            duration: 0.7,
            ease: 'back.out(2.2)',
            delay: 0.12,
            scrollTrigger: { trigger: step, start: 'top 82%', once: true },
          },
        )
        void i
      })
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} className="act act--method" id="method">
      <div className="u-shell">
        <header className="act__head">
          <span className="act__chapter">{process.chapter}</span>
          <span className="u-label">{process.label}</span>
        </header>

        <RiseLines
          as="h2"
          lines={[process.heading]}
          className="act__heading"
          lineClassName="act__heading-line"
        />

        <ol className="method__list">
          <span className="method__spine" aria-hidden="true">
            <span className="method__spine-fill" />
          </span>

          {process.steps.map((step) => (
            <li className="method__step" key={step.index}>
              <span className="method__node" aria-hidden="true" />
              <span className="method__index u-label">{step.index}</span>
              <div className="method__content">
                <h3 className="method__title">{step.title}</h3>
                <p className="method__text">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
