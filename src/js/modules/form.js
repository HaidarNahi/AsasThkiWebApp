/**
 * Contact form.
 *
 * Validates inline, then delivers through the first route that is configured:
 *
 *   1. `data-endpoint="…"` on the <form> — POSTs JSON to your own handler.
 *   2. `data-delivery="netlify"` — POSTs url-encoded back to the site's own
 *      origin, which is how Netlify Forms captures a submission sent over fetch
 *      rather than a native form navigation. `form-name` must be in the body,
 *      so it lives as a hidden input in the markup.
 *
 * If delivery fails the form says so and offers a mailto link, rather than
 * silently showing a success state for a message nobody received.
 */

import { $ } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initForm(i18n) {
  const form = $('#contactForm');
  if (!form) return;

  const fields = [
    { input: $('#fName'), err: $('#errName'), key: 'contact.errName', test: (v) => v.trim().length > 1 },
    { input: $('#fEmail'), err: $('#errEmail'), key: 'contact.errEmail', test: (v) => EMAIL_RE.test(v.trim()) },
    { input: $('#fMessage'), err: $('#errMessage'), key: 'contact.errMessage', test: (v) => v.trim().length > 8 },
  ];

  function validate(field, silent = false) {
    const ok = field.test(field.input.value);
    if (!silent) {
      field.input.closest('.field').classList.toggle('field--err', !ok);
      field.err.textContent = ok ? '' : i18n.t(field.key);
      field.input.setAttribute('aria-invalid', String(!ok));
    }
    return ok;
  }

  for (const field of fields) {
    // Only nag after the first blur — validating while typing is hostile.
    let touched = false;
    field.input.addEventListener('blur', () => {
      touched = true;
      validate(field);
    });
    field.input.addEventListener('input', () => {
      if (touched) validate(field);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    let firstBad = null;
    for (const field of fields) {
      if (!validate(field) && !firstBad) firstBad = field.input;
    }
    if (firstBad) {
      firstBad.focus();
      return;
    }

    const submit = form.querySelector('.form__submit span');
    const restore = submit?.textContent;
    if (submit) submit.textContent = i18n.t('contact.sending');
    form.classList.remove('is-failed');

    try {
      await deliver(form);
      form.classList.add('is-sent');
      $('#formOk')?.focus?.();
    } catch (err) {
      console.warn('[form] delivery failed:', err);
      form.classList.add('is-failed');
      $('#formErr')?.focus?.();
    } finally {
      if (submit && restore) submit.textContent = restore;
    }
  });

  async function deliver(form) {
    const endpoint = form.dataset.endpoint;

    if (endpoint) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      if (!res.ok) throw new Error(`endpoint responded ${res.status}`);
      return;
    }

    // NOT `data-netlify`: Netlify consumes that attribute at deploy time and
    // strips it from the served HTML, so checking for it works locally and
    // silently fails in production. `data-delivery` is ours; the hidden
    // form-name input is the other thing Netlify reliably leaves in place.
    if (
      form.dataset.delivery === 'netlify' ||
      form.querySelector('input[name="form-name"]')
    ) {
      // Same-origin POST — stays within `connect-src 'self'` in the CSP.
      const res = await fetch(form.getAttribute('action') || '/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(`netlify responded ${res.status}`);
      return;
    }

    throw new Error('no delivery route configured');
  }
}
