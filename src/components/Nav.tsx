import { useEffect, useRef, useState } from 'react'
import { nav, contact } from '../data/content'
import { brand } from '../lib/brand'
import { scrollTo, onScroll, gsap } from '../lib/scroll'
import { sound } from '../lib/audio'
import { Logo } from './Logo'

/**
 * Header + full-screen menu.
 *
 * The bar stays translucent until the viewer leaves the hero, then gains a
 * blurred plate. The menu is a full-screen overlay with staggered entries —
 * on mobile it is the only navigation, on desktop it supplements the inline
 * links.
 */
export function Nav({ visible }: { visible: boolean }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string>(nav[0].id)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return onScroll(({ scroll }) => {
      setScrolled(scroll > window.innerHeight * 0.45)

      // Cheap active-section resolution: whichever section straddles the
      // upper third of the viewport wins.
      const line = window.innerHeight * 0.34
      let current: string = nav[0].id
      for (const item of nav) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= line) current = item.id
      }
      setActive(current)
    })
  }, [])

  // Close on Escape, and trap the body scroll while open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    const el = menuRef.current
    if (!el) return
    const ctx = gsap.context(() => {
      if (open) {
        gsap.set(el, { display: 'grid' })
        gsap.fromTo(
          el,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.85, ease: 'expo.inOut' },
        )
        gsap.fromTo(
          '.menu__item',
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.06,
            delay: 0.18,
            ease: 'expo.out',
          },
        )
        gsap.fromTo(
          '.menu__aside > *',
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.07, delay: 0.42, ease: 'power2.out' },
        )
      } else {
        gsap.to(el, {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.6,
          ease: 'expo.inOut',
          onComplete: () => gsap.set(el, { display: 'none' }),
        })
      }
    }, el)
    return () => ctx.revert()
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    sound.tick()
    // Wait for the menu wipe before scrolling so the motion reads in order.
    window.setTimeout(() => scrollTo(`#${id}`, -20), open ? 380 : 0)
  }

  return (
    <>
      <header className={`nav ${scrolled ? 'is-scrolled' : ''} ${visible ? 'is-visible' : ''}`}>
        <a
          className="nav__brand"
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            scrollTo(0)
          }}
          aria-label={`${brand.name} — home`}
        >
          <Logo size={26} />
          <span className="nav__brand-text">
            {brand.wordmark[0]}
            <span>{brand.wordmark[1]}</span>
          </span>
        </a>

        <nav className="nav__links" aria-label="Primary">
          {nav.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={active === item.id ? 'is-active' : ''}
              onClick={(e) => {
                e.preventDefault()
                go(item.id)
              }}
              onPointerEnter={() => sound.tick()}
            >
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="nav__end">
          <a className="nav__cta" href={`mailto:${contact.email}`}>
            {contact.cta}
          </a>
          <button
            type="button"
            className={`nav__burger ${open ? 'is-open' : ''}`}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => {
              setOpen((v) => !v)
              sound.tick()
            }}
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <div id="site-menu" ref={menuRef} className="menu" hidden={!open}>
        <ul className="menu__list">
          {nav.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className="menu__item"
                onClick={() => go(item.id)}
                onPointerEnter={() => sound.chime(i)}
              >
                <em>{String(i + 1).padStart(2, '0')}</em>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="menu__aside">
          <div>
            <p className="u-label">Contact</p>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
          <div>
            <p className="u-label">Studios</p>
            <p>{contact.location}</p>
          </div>
        </div>
      </div>
    </>
  )
}
