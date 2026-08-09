import { useEffect, useRef, useState } from 'react'
import { capabilities } from '../data/content'
import { gsap, ScrollTrigger } from '../lib/scroll'
import { sound } from '../lib/audio'
import { RiseLines, Reveal } from '../components/Type'

/**
 * Act II — capabilities, each encased in its own slab.
 *
 * This is the direct analogue of the reference's portfolio pieces frozen
 * inside individual ice blocks: the section pins, and the viewer travels
 * horizontally past a row of glass slabs while the monolith keeps rotating
 * behind them. Each slab has a refraction-ish sheen driven by its distance
 * from the centre of the viewport, so it "focuses" as it passes.
 *
 * On touch and narrow viewports the pin is dropped and the slabs stack — a
 * pinned horizontal rail fights the native scroll gesture on phones.
 */
export function Capabilities() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const section = root.current
    const rail = track.current
    if (!section || !rail) return

    const mm = gsap.matchMedia()

    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const slabs = gsap.utils.toArray<HTMLElement>('.slab', rail)
      // Distance the rail must travel for its last slab to reach the left edge.
      const distance = () => rail.scrollWidth - window.innerWidth + 64

      const tween = gsap.to(rail, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance() + window.innerHeight * 0.4}`,
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const index = Math.round(self.progress * (slabs.length - 1))
            setActive((prev) => {
              if (prev !== index) sound.chime(index + 2, 0.7)
              return index
            })
          },
        },
      })

      // Per-slab focus: scale and brightness peak as a slab crosses centre.
      slabs.forEach((slab) => {
        ScrollTrigger.create({
          trigger: slab,
          containerAnimation: tween,
          start: 'left 78%',
          end: 'right 22%',
          onToggle: ({ isActive }) => slab.classList.toggle('is-focus', isActive),
        })
      })

      return () => {
        tween.kill()
      }
    })

    // Stacked fallback: reveal each slab on entry.
    mm.add('(max-width: 899px), (prefers-reduced-motion: reduce)', () => {
      const slabs = gsap.utils.toArray<HTMLElement>('.slab', rail)
      const triggers = slabs.map((slab, i) =>
        ScrollTrigger.create({
          trigger: slab,
          start: 'top 85%',
          once: true,
          onEnter: () => {
            slab.classList.add('is-focus')
            gsap.fromTo(
              slab,
              { opacity: 0, y: 40, filter: 'blur(10px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: 1.1,
                ease: 'expo.out',
                delay: i === 0 ? 0 : 0.05,
              },
            )
          },
        }),
      )
      return () => triggers.forEach((t) => t.kill())
    })

    return () => mm.revert()
  }, [])

  return (
    <section ref={root} className="act act--capabilities" id="capabilities">
      <div className="cap__head u-shell">
        <header className="act__head">
          <span className="act__chapter">{capabilities.chapter}</span>
          <span className="u-label">{capabilities.label}</span>
        </header>
        <RiseLines
          as="h2"
          lines={[capabilities.heading]}
          className="act__heading"
          lineClassName="act__heading-line"
        />
        <Reveal delay={0.1}>
          <p className="cap__intro">{capabilities.intro}</p>
        </Reveal>
      </div>

      <div className="cap__viewport">
        <div ref={track} className="cap__track">
          {capabilities.items.map((item, i) => (
            <article
              key={item.id}
              className="slab"
              aria-current={active === i ? 'true' : undefined}
            >
              {/* Decorative glass layers: the frozen block the content sits in. */}
              <span className="slab__glass" aria-hidden="true" />
              <span className="slab__sheen" aria-hidden="true" />
              <span className="slab__edge" aria-hidden="true" />

              <div className="slab__body">
                <span className="slab__index">{item.index}</span>
                <h3 className="slab__title">{item.title}</h3>
                <p className="slab__short">{item.short}</p>
                <p className="slab__text">{item.body}</p>
                <ul className="slab__tags">
                  {item.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="cap__counter u-shell" aria-hidden="true">
        <span>{String(active + 1).padStart(2, '0')}</span>
        <span className="cap__counter-rule" />
        <span>{String(capabilities.items.length).padStart(2, '0')}</span>
      </div>
    </section>
  )
}
