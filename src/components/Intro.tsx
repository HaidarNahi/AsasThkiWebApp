import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/scroll'
import { intro, hero } from '../data/content'
import { brand } from '../lib/brand'
import { stage, notifyStage } from '../lib/stage'
import { sound } from '../lib/audio'
import { Logo } from './Logo'

/**
 * Intro sequence.
 *
 * Three beats, matching the reference's real-time opener:
 *   1. Boot — the counter runs while the scene compiles shaders and bakes the
 *      environment cubemap. The number is tied to real readiness, padded to a
 *      minimum duration so it never flickers past on a fast connection.
 *   2. Crawl — the manifesto lines resolve one at a time over the live scene,
 *      which is already rendering behind the overlay.
 *   3. Gate — the Enter control. This is the user gesture that arms WebAudio,
 *      which is why the sound choice lives here rather than in the nav.
 *
 * On enter the overlay wipes, the monolith's growth uniform is driven 0→1,
 * and scrolling is released.
 */

interface Props {
  onEnter: (withSound: boolean) => void
  /** True once the WebGL scene has finished its first real frames. */
  sceneReady: boolean
}

export function Intro({ onEnter, sceneReady }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const counterRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<'boot' | 'crawl' | 'gate' | 'out'>('boot')
  /** True once the 0→92 run has finished; the last 8% waits on the scene. */
  const [bootSettled, setBootSettled] = useState(false)
  const counterValue = useRef(0)

  const paint = (n: number) => {
    counterValue.current = n
    if (counterRef.current) {
      counterRef.current.textContent = String(Math.floor(n)).padStart(3, '0')
    }
    if (barRef.current) barRef.current.style.transform = `scaleX(${n / 100})`
  }

  // --- beat 1: loading counter -----------------------------------------
  useEffect(() => {
    const state = { n: 0 }
    // Ease toward 92% on a fixed curve so the number always moves, then hand
    // over to the readiness effect below for the final stretch.
    const tween = gsap.to(state, {
      n: 92,
      duration: 2.6,
      ease: 'power2.inOut',
      onUpdate: () => paint(state.n),
      onComplete: () => setBootSettled(true),
    })
    return () => {
      tween.kill()
    }
  }, [])

  // The run to 100 needs *both* gates. Keying it on readiness alone raced:
  // when the scene reported ready before the counter reached 92 the effect
  // bailed out and, with no dependency on the counter, never ran again —
  // leaving the intro stuck at 092 forever.
  useEffect(() => {
    if (!sceneReady || !bootSettled) return
    const state = { n: counterValue.current }
    const tween = gsap.to(state, {
      n: 100,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: () => paint(state.n),
      onComplete: () => setPhase('crawl'),
    })
    return () => {
      tween.kill()
    }
  }, [sceneReady, bootSettled])

  // --- beat 2: the crawl -------------------------------------------------
  useEffect(() => {
    if (phase !== 'crawl') return
    const el = root.current
    if (!el) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => setPhase('gate') })

      tl.to('.intro__boot', {
        opacity: 0,
        y: -18,
        duration: 0.6,
        ease: 'power2.in',
      })
        .set('.intro__boot', { display: 'none' })
        .fromTo(
          '.intro__mark',
          { opacity: 0, scale: 0.82, filter: 'blur(14px)' },
          { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out' },
          '-=0.1',
        )

      // Each line rises, holds, then leaves before the next arrives — the
      // title-crawl cadence, not a paragraph fade.
      intro.crawl.forEach((_, i) => {
        tl.fromTo(
          `.intro__line-${i}`,
          { opacity: 0, y: 26, filter: 'blur(10px)' },
          { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.95, ease: 'expo.out' },
          i === 0 ? '-=0.35' : '>-0.05',
        ).to(
          `.intro__line-${i}`,
          {
            opacity: 0,
            y: -22,
            filter: 'blur(8px)',
            duration: 0.7,
            ease: 'power2.in',
          },
          '+=0.85',
        )
      })
    }, el)

    return () => ctx.revert()
  }, [phase])

  // --- beat 3: the gate --------------------------------------------------
  useEffect(() => {
    if (phase !== 'gate') return
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro__gate',
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 1, ease: 'expo.out' },
      )
    }, el)
    return () => ctx.revert()
  }, [phase])

  const handleEnter = (withSound: boolean) => {
    if (phase === 'out') return
    setPhase('out')

    const el = root.current

    // Arm audio inside the gesture — required by autoplay policy.
    if (withSound) {
      void sound.arm().then(() => sound.setEnabled(true))
    }

    // Drive the monolith's growth uniform as the overlay clears, so the
    // slab assembles itself into the space the overlay vacates.
    gsap.to(stage, {
      growth: 1,
      duration: 3.2,
      ease: 'power2.inOut',
    })

    const finish = () => {
      stage.entered = true
      notifyStage()
      onEnter(withSound)
    }

    if (!el) return finish()

    const tl = gsap.timeline({ onComplete: finish })
    tl.to('.intro__gate, .intro__mark', {
      opacity: 0,
      y: -20,
      duration: 0.55,
      ease: 'power2.in',
    })
      .to(
        el,
        {
          // Iris wipe rather than a fade — it reveals the scene as a shutter
          // opening, which reads as cinematic rather than as a loading screen.
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 1.15,
          ease: 'expo.inOut',
        },
        '-=0.2',
      )
      .set(el, { display: 'none' })
  }

  return (
    <div
      ref={root}
      className="intro"
      role="dialog"
      aria-label="Intro sequence"
      aria-live="polite"
    >
      <div className="intro__grain" aria-hidden="true" />

      {/* Beat 1 */}
      <div className="intro__boot">
        <div className="intro__boot-top">
          <span className="u-label">{brand.name}</span>
          <span className="u-label">{intro.loading}</span>
        </div>
        <div className="intro__counter">
          <span ref={counterRef}>000</span>
          <em>%</em>
        </div>
        <div className="intro__bar">
          <div ref={barRef} className="intro__bar-fill" />
        </div>
      </div>

      {/* Beat 2 + 3 */}
      <div className="intro__stage">
        <div className="intro__mark">
          <Logo size={56} />
        </div>

        <div className="intro__crawl" aria-hidden={phase !== 'crawl'}>
          {intro.crawl.map((line, i) => (
            <p key={i} className={`intro__line intro__line-${i}`}>
              {line}
            </p>
          ))}
        </div>

        {phase === 'gate' || phase === 'out' ? (
          <div className="intro__gate">
            <p className="intro__gate-name">
              {brand.wordmark[0]} <span>{brand.wordmark[1]}</span>
            </p>
            <p className="intro__gate-tag">{hero.subtitle}</p>

            <div className="intro__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => handleEnter(true)}
              >
                <span>{intro.enter}</span>
                <em>with sound</em>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => handleEnter(false)}
              >
                <span>{intro.enter}</span>
                <em>silent</em>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
