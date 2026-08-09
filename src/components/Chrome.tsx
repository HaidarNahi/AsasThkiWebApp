import { useEffect, useRef, useState } from 'react'
import { onScroll, gsap } from '../lib/scroll'
import { sound } from '../lib/audio'
import { stage } from '../lib/stage'

/**
 * Custom cursor: a small dot that tracks the pointer immediately, and a ring
 * that lags behind it and swells over interactive elements. Disabled outright
 * on touch and for reduced-motion users, where a lagging ring is noise.
 */
export function Cursor({ enabled }: { enabled: boolean }) {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!enabled) return

    const dotEl = dot.current
    const ringEl = ring.current
    if (!dotEl || !ringEl) return

    // quickTo gives a GPU-friendly, interruption-safe follow without a
    // hand-rolled rAF loop.
    const dx = gsap.quickTo(dotEl, 'x', { duration: 0.12, ease: 'power3' })
    const dy = gsap.quickTo(dotEl, 'y', { duration: 0.12, ease: 'power3' })
    const rx = gsap.quickTo(ringEl, 'x', { duration: 0.55, ease: 'power3' })
    const ry = gsap.quickTo(ringEl, 'y', { duration: 0.55, ease: 'power3' })

    // Both elements start invisible at the origin. Without this they park in
    // the top-left corner until the pointer first moves, which is visible on
    // the intro plate before the viewer has touched anything.
    let revealed = false
    const move = (e: PointerEvent) => {
      if (!revealed) {
        revealed = true
        gsap.set([dotEl, ringEl], { x: e.clientX, y: e.clientY })
        gsap.to([dotEl, ringEl], { opacity: 1, duration: 0.3 })
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
    }

    const INTERACTIVE = 'a, button, [role="button"], input, textarea, summary'

    const over = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest(INTERACTIVE)) {
        ringEl.classList.add('is-active')
      }
    }
    const out = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest(INTERACTIVE)) {
        ringEl.classList.remove('is-active')
      }
    }
    const down = () => ringEl.classList.add('is-down')
    const up = () => ringEl.classList.remove('is-down')
    const leave = () => {
      gsap.to([dotEl, ringEl], { opacity: 0, duration: 0.2 })
    }
    const enter = () => {
      gsap.to([dotEl, ringEl], { opacity: 1, duration: 0.2 })
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerout', out, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    document.addEventListener('pointerleave', leave)
    document.addEventListener('pointerenter', enter)

    document.documentElement.classList.add('has-custom-cursor')

    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerout', out)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerenter', enter)
      document.documentElement.classList.remove('has-custom-cursor')
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      <div ref={ring} className="cursor cursor--ring" aria-hidden="true" />
      <div ref={dot} className="cursor cursor--dot" aria-hidden="true" />
    </>
  )
}

/** Sound toggle — mirrors the choice made at the intro gate. */
export function SoundToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)

  useEffect(() => setOn(initial), [initial])

  const toggle = async () => {
    const next = !on
    setOn(next)
    if (next) await sound.arm()
    sound.setEnabled(next)
  }

  return (
    <button
      type="button"
      className={`sound ${on ? 'is-on' : ''}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Mute ambient sound' : 'Unmute ambient sound'}
      title={on ? 'Sound on' : 'Sound off'}
    >
      <span className="sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="sound__label">{on ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}

/**
 * Fixed side rail: scroll progress and the current act. Chimes on each act
 * boundary, which is how the reference locks its audio to waypoints.
 */
export function ProgressRail({ acts }: { acts: readonly string[] }) {
  const fill = useRef<HTMLDivElement>(null)
  const [act, setAct] = useState(0)
  const lastAct = useRef(0)

  useEffect(() => {
    return onScroll(({ progress }) => {
      if (fill.current) fill.current.style.transform = `scaleY(${progress})`

      const index = Math.min(acts.length - 1, Math.floor(progress * acts.length))
      if (index !== lastAct.current) {
        lastAct.current = index
        stage.act = index
        setAct(index)
        sound.chime(index)
      }
      sound.setProgress(progress)
    })
  }, [acts.length])

  return (
    <aside className="rail" aria-hidden="true">
      <span className="rail__index">{String(act + 1).padStart(2, '0')}</span>
      <div className="rail__track">
        <div ref={fill} className="rail__fill" />
      </div>
      <span className="rail__label">{acts[act]}</span>
    </aside>
  )
}

/** Marquee strip used between acts — a slow, infinite technology ticker. */
export function Marquee({ items, reverse = false }: { items: readonly string[]; reverse?: boolean }) {
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const half = el.scrollWidth / 2
    const tween = gsap.to(el, {
      x: reverse ? 0 : -half,
      duration: 38,
      ease: 'none',
      repeat: -1,
    })
    gsap.set(el, { x: reverse ? -half : 0 })

    // Scroll velocity nudges the marquee's speed, tying it to the page.
    const off = onScroll(({ velocity }) => {
      tween.timeScale(1 + Math.abs(velocity) * 5)
    })

    return () => {
      tween.kill()
      off()
    }
  }, [reverse])

  const doubled = [...items, ...items]

  return (
    <div className="marquee" aria-hidden="true">
      <div ref={track} className="marquee__track">
        {doubled.map((item, i) => (
          <span key={i} className="marquee__item">
            {item}
            <i>◆</i>
          </span>
        ))}
      </div>
    </div>
  )
}
