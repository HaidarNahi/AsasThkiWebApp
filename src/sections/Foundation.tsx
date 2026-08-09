import { descent } from '../data/content'
import { RiseLines, Reveal, CountUp } from '../components/Type'

/**
 * Act I — the foundation.
 *
 * The narrative pivot: what you see is the surface, the work is underneath.
 * Laid out as an asymmetric two-column block so the monolith stays visible in
 * the gutter rather than being covered by a full-width slab of text.
 */
export function Foundation() {
  return (
    <section className="act act--foundation" id="foundation">
      <div className="u-shell">
        <header className="act__head">
          <span className="act__chapter">{descent.chapter}</span>
          <span className="u-label">{descent.label}</span>
        </header>

        <div className="act__grid">
          <RiseLines
            as="h2"
            lines={[descent.heading]}
            className="act__heading"
            lineClassName="act__heading-line"
          />

          <div className="act__body">
            {descent.body.map((para, i) => (
              <Reveal key={i} delay={i * 0.12}>
                <p>{para}</p>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="stats" delay={0.1}>
          <dl className="stats__list">
            {descent.stats.map((stat) => (
              <div className="stats__item" key={stat.label}>
                <dt className="stats__value">
                  <CountUp value={stat.value} />
                </dt>
                <dd className="stats__label">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  )
}
