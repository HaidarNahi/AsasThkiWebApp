import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Intro } from './components/Intro'
import { Nav } from './components/Nav'
import { Cursor, SoundToggle, ProgressRail, Marquee } from './components/Chrome'
import { Hero } from './sections/Hero'
import { Foundation } from './sections/Foundation'
import { Capabilities } from './sections/Capabilities'
import { Method } from './sections/Method'
import { Manifesto } from './sections/Manifesto'
import { Contact } from './sections/Contact'
import { detectDevice } from './lib/perf'
import {
  initScroll,
  onScroll,
  startScroll,
  stopScroll,
  ScrollTrigger,
} from './lib/scroll'
import { stage } from './lib/stage'
import { brand } from './lib/brand'

// The whole WebGL layer is a lazy chunk: devices that cannot run it, and
// users who never make it past the intro, never pay to download it.
const Scene = lazy(() => import('./gl/Scene').then((m) => ({ default: m.Scene })))

const ACTS = ['Foundation', 'Capabilities', 'Method', 'Manifesto', 'Contact'] as const

const STACK = [
  'AWS', 'Kubernetes', 'Terraform', 'TypeScript', 'Go', 'Python', 'PostgreSQL',
  'React', 'Node', 'Rust', 'Kafka', 'Redis', 'GraphQL', 'Docker', 'Azure',
  'GCP', 'Swift', 'Kotlin', 'gRPC', 'OpenTelemetry',
] as const

export default function App() {
  const profile = useMemo(() => detectDevice(), [])
  const [entered, setEntered] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const mainRef = useRef<HTMLElement>(null)

  // --- scroll spine ------------------------------------------------------
  useEffect(() => {
    initScroll(profile.reducedMotion)
    stopScroll()
    document.body.dataset.locked = 'true'

    const off = onScroll(({ progress, velocity }) => {
      stage.progress = progress
      stage.velocity = velocity
    })

    return () => {
      off()
    }
  }, [profile.reducedMotion])

  // --- scene readiness ---------------------------------------------------
  // The intro counter waits on this. For devices with no WebGL there is
  // nothing to wait for, so it resolves on the next frame.
  useEffect(() => {
    if (profile.tier === 'none') {
      const id = window.setTimeout(() => setSceneReady(true), 400)
      return () => window.clearTimeout(id)
    }
    // Two rAFs after mount gives the canvas a chance to compile shaders and
    // bake the environment before we claim readiness.
    let raf1 = 0
    let raf2 = 0
    const id = window.setTimeout(() => {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setSceneReady(true))
      })
    }, 900)
    return () => {
      window.clearTimeout(id)
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [profile.tier])

  const handleEnter = (withSound: boolean) => {
    setEntered(true)
    setSoundOn(withSound)
    delete document.body.dataset.locked
    startScroll()
    // Layout shifted when the body unlocked; re-measure every trigger.
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }

  // Keep triggers honest across resizes and font loads.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('resize', refresh)
    document.fonts?.ready.then(refresh).catch(() => {})
    return () => window.removeEventListener('resize', refresh)
  }, [])

  return (
    <>
      <a className="u-skip" href="#foundation">
        Skip to content
      </a>

      {/* WebGL backdrop. Absent entirely on devices without a GL context —
          the CSS backdrop below stands in. */}
      {profile.tier !== 'none' && (
        <Suspense fallback={null}>
          <Scene profile={profile} />
        </Suspense>
      )}
      {profile.tier === 'none' && <div className="scene-fallback" aria-hidden="true" />}

      {!entered && <Intro onEnter={handleEnter} sceneReady={sceneReady} />}

      <Nav visible={entered} />
      <Cursor enabled={!profile.touch && !profile.reducedMotion} />

      <div className={`chrome ${entered ? 'is-visible' : ''}`}>
        <ProgressRail acts={ACTS} />
        <div className="chrome__sound">
          <SoundToggle initial={soundOn} />
        </div>
      </div>

      <main ref={mainRef} className={`main ${entered ? 'is-entered' : ''}`}>
        <Hero entered={entered} />
        <Foundation />
        <Marquee items={STACK} />
        <Capabilities />
        <Method />
        <Marquee items={STACK} reverse />
        <Manifesto />
        <Contact />
      </main>

      {/* Structured data for the domain deploy. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: brand.name,
            alternateName: brand.nameArabic,
            url: brand.url,
            email: brand.email,
            description: brand.description,
            slogan: brand.tagline,
          }),
        }}
      />
    </>
  )
}
