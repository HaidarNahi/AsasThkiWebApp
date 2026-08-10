/**
 * Bilingual EN / AR with full RTL.
 *
 * The dictionary in data/content.js is flattened with the structured lists
 * (capabilities, process, stack, work) so every translatable string — static
 * markup or generated card — resolves through one `t(key)` lookup. Switching
 * language flips `lang`/`dir` on <html>, rewrites text nodes in place, and
 * notifies subscribers so canvas-driven pieces can re-measure.
 */

import { strings, LANGS, capabilities, process, stack, work } from '../data/content.js';

const STORE_KEY = 'asasthaki:lang';

/** Merge list content into the flat key space: `cap.web.name`, `work.erp.desc`, … */
function buildDict(lang) {
  const dict = { ...strings[lang] };

  for (const cap of capabilities) {
    const c = cap[lang];
    dict[`cap.${cap.id}.name`] = c.name;
    dict[`cap.${cap.id}.desc`] = c.desc;
    dict[`cap.${cap.id}.detail`] = c.detail;
    c.points.forEach((p, i) => {
      dict[`cap.${cap.id}.point.${i}`] = p;
    });
  }

  for (const step of process) {
    dict[`process.${step.num}.name`] = step[lang].name;
    dict[`process.${step.num}.desc`] = step[lang].desc;
  }

  for (const col of stack) {
    dict[`stack.${col.key}.title`] = col[lang];
  }

  for (const item of work) {
    const w = item[lang];
    dict[`work.${item.id}.name`] = w.name;
    dict[`work.${item.id}.desc`] = w.desc;
    dict[`work.${item.id}.sector`] = w.sector;
    dict[`work.${item.id}.metric`] = w.metric;
  }

  return dict;
}

const dicts = Object.fromEntries(LANGS.map((l) => [l, buildDict(l)]));

function detectLang() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(fromUrl)) return fromUrl;

  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* storage blocked — fall through to the browser preference */
  }

  return (navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function createI18n() {
  let lang = detectLang();
  const subs = new Set();

  const t = (key) => dicts[lang][key] ?? dicts.en[key] ?? key;

  function applyTo(root = document) {
    for (const el of root.querySelectorAll('[data-i18n]')) {
      const value = t(el.dataset.i18n);
      if (el.textContent !== value) el.textContent = value;
    }
    for (const el of root.querySelectorAll('[data-i18n-aria]')) {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    }
    for (const el of root.querySelectorAll('[data-latin]')) {
      el.textContent = t(el.dataset.latin || 'brand.name');
    }
  }

  function applyDocument() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';

    document.title = t('meta.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.desc'));

    applyTo(document);

    const copy = document.getElementById('footerCopy');
    if (copy) copy.textContent = t('footer.copy').replace('{year}', String(new Date().getFullYear()));
  }

  function set(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try {
      localStorage.setItem(STORE_KEY, lang);
    } catch {
      /* non-fatal: the choice just won't persist */
    }
    applyDocument();
    for (const fn of subs) fn(lang);
  }

  return {
    t,
    applyTo,
    applyDocument,
    set,
    toggle: () => set(lang === 'en' ? 'ar' : 'en'),
    get lang() {
      return lang;
    },
    get isRTL() {
      return lang === 'ar';
    },
    onChange(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
