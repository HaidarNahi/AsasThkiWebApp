import { useState, type FormEvent } from 'react'
import { contact, social, nav } from '../data/content'
import { brand } from '../lib/brand'
import { RiseLines, Reveal } from '../components/Type'
import { Logo } from '../components/Logo'
import { scrollTo } from '../lib/scroll'

/**
 * Act V — contact, and the footer plate.
 *
 * The form posts to whatever endpoint `VITE_CONTACT_ENDPOINT` names. With no
 * endpoint configured it degrades to a pre-filled mailto, so the site is
 * fully functional on a static host from the moment it is uploaded — there is
 * no broken form waiting to silently drop enquiries.
 */

const ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined

type Status = 'idle' | 'sending' | 'sent' | 'error'

export function Contact() {
  const [status, setStatus] = useState<Status>('idle')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)

    // Honeypot — bots fill hidden fields, humans do not.
    if (data.get('company')) return

    if (!ENDPOINT) {
      const subject = encodeURIComponent(`Project enquiry — ${data.get('name') ?? ''}`)
      const body = encodeURIComponent(
        `Name: ${data.get('name') ?? ''}\nEmail: ${data.get('email') ?? ''}\n\n${data.get('message') ?? ''}`,
      )
      window.location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`
      return
    }

    setStatus('sending')
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      })
      setStatus(res.ok ? 'sent' : 'error')
      if (res.ok) form.reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <>
      <section className="act act--contact" id="contact">
        <div className="u-shell">
          <header className="act__head">
            <span className="act__chapter">{contact.chapter}</span>
            <span className="u-label">{contact.label}</span>
          </header>

          <RiseLines
            as="h2"
            lines={[contact.heading]}
            className="act__heading act__heading--xl"
            lineClassName="act__heading-line"
          />

          <div className="contact__grid">
            <Reveal className="contact__aside">
              <p className="contact__body">{contact.body}</p>

              <a className="contact__email" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>

              <p className="contact__location u-label">{contact.location}</p>
            </Reveal>

            <Reveal className="contact__formwrap" delay={0.1}>
              <form className="form" onSubmit={onSubmit} noValidate={false}>
                <div className="form__row">
                  <label className="field">
                    <span className="field__label u-label">Name</span>
                    <input
                      className="field__input"
                      type="text"
                      name="name"
                      required
                      autoComplete="name"
                      placeholder="Your name"
                    />
                  </label>
                  <label className="field">
                    <span className="field__label u-label">Email</span>
                    <input
                      className="field__input"
                      type="email"
                      name="email"
                      required
                      autoComplete="email"
                      placeholder="you@company.com"
                    />
                  </label>
                </div>

                <label className="field">
                  <span className="field__label u-label">What are you building?</span>
                  <textarea
                    className="field__input field__input--area"
                    name="message"
                    rows={5}
                    required
                    placeholder="A sentence or two is plenty to start."
                  />
                </label>

                {/* Honeypot. Hidden from humans and assistive tech alike, but
                    still carries a real label — a nameless input is a landmine
                    for any AT that ignores aria-hidden on form controls. */}
                <label className="field__trap" aria-hidden="true">
                  <span>Company (leave this field empty)</span>
                  <input type="text" name="company" tabIndex={-1} autoComplete="off" />
                </label>

                <button
                  className="btn btn--primary btn--wide"
                  type="submit"
                  disabled={status === 'sending'}
                >
                  <span>
                    {status === 'sending'
                      ? 'Sending…'
                      : status === 'sent'
                        ? 'Received'
                        : contact.cta}
                  </span>
                </button>

                <p className="form__status" role="status" aria-live="polite">
                  {status === 'sent' && 'Thank you — we will reply within one working day.'}
                  {status === 'error' &&
                    `Something went wrong. Email us directly at ${contact.email}.`}
                </p>
              </form>
            </Reveal>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="u-shell">
          <div className="footer__top">
            <div className="footer__brand">
              <Logo size={30} />
              <p className="footer__tagline">{brand.tagline}</p>
            </div>

            <nav className="footer__nav" aria-label="Footer">
              <div>
                <p className="u-label">Sections</p>
                <ul>
                  {nav.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault()
                          scrollTo(`#${item.id}`, -20)
                        }}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="u-label">Elsewhere</p>
                <ul>
                  {social.map((item) => (
                    <li key={item.label}>
                      <a href={item.href} target="_blank" rel="noreferrer noopener">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="u-label">Contact</p>
                <ul>
                  <li>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </li>
                  <li>{contact.location}</li>
                </ul>
              </div>
            </nav>
          </div>

          {/* Oversized logotype, cropped by the viewport — the closing plate. */}
          <div className="footer__logotype" aria-hidden="true">
            <span>{brand.wordmark[0]}</span>
            <span>{brand.wordmark[1]}</span>
          </div>

          <div className="footer__base">
            <p>
              © {new Date().getFullYear()} {brand.name}. All rights reserved.
            </p>
            <p className="ar footer__ar">{brand.nameArabic}</p>
          </div>
        </div>
      </footer>
    </>
  )
}
