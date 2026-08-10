/**
 * Contact form.
 *
 * Validates inline, then delivers. There is no backend in this repo, so the
 * default delivery path composes a mail draft to sales@asasthaki.dev — the
 * message actually reaches someone instead of disappearing into a fake
 * "success" state. Point `data-endpoint` on the <form> at a real POST handler
 * (Formspree, a Lambda, whatever) and it will use that instead.
 */

import { contactInfo } from '../data/content.js';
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

    const data = Object.fromEntries(new FormData(form).entries());
    const endpoint = form.dataset.endpoint;
    const submit = form.querySelector('.form__submit span');
    const restore = submit?.textContent;
    if (submit) submit.textContent = i18n.t('contact.sending');

    if (endpoint) {
      try {
        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
      } catch {
        // Network failure still falls through to the mail draft below.
        openMail(data);
      }
    } else {
      openMail(data);
    }

    if (submit && restore) submit.textContent = restore;
    form.classList.add('is-sent');
    $('#formOk')?.focus?.();
  });

  function openMail(data) {
    const subject = `New project enquiry — ${data.name || ''}`.trim();
    const body = [
      `Name: ${data.name || ''}`,
      `Email: ${data.email || ''}`,
      data.company ? `Company: ${data.company}` : null,
      '',
      data.message || '',
    ]
      .filter((l) => l !== null)
      .join('\n');

    window.location.href =
      `mailto:${contactInfo.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
}
