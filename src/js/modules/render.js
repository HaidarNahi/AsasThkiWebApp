/**
 * Builds the repeating sections from data/content.js.
 *
 * Markup is generated once with `data-i18n` keys attached, so the language
 * toggle rewrites these cards through the same path as the hand-written HTML
 * — no re-rendering, no duplicated string tables.
 */

import { capabilities, process, stack, work } from '../data/content.js';

/* ---------- iconography ---------- */

const ICONS = {
  web: '<path d="M3 5.5h13a1.5 1.5 0 0 1 1.5 1.5v7"/><path d="M3 5.5v9A1.5 1.5 0 0 0 4.5 16h7"/><rect x="15" y="12" width="6" height="9" rx="1.5"/><path d="M17.6 19h.8"/>',
  ai: '<circle cx="12" cy="12" r="2.4"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="6" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="18" r="1.6"/><path d="M6.4 7 10 10.4M17.6 7 14 10.4M6.4 17 10 13.6M17.6 17 14 13.6"/>',
  erp: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.4"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.4"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.4"/><path d="M17.25 13.5v7.5M13.5 17.25h7.5"/>',
  cloud: '<path d="M7 18h10a3.5 3.5 0 0 0 .4-6.98A5.5 5.5 0 0 0 6.6 10.2 3.9 3.9 0 0 0 7 18Z"/><path d="M12 15.5V9.8M9.8 11.8 12 9.6l2.2 2.2"/>',
  data: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6"/><path d="M4.5 12v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6"/>',
  security:
    '<path d="M12 3 4.8 6v6c0 4.2 2.9 7.9 7.2 9 4.3-1.1 7.2-4.8 7.2-9V6L12 3Z"/><path d="m9.2 12 2 2 3.6-3.8"/>',
};

const PLUS = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>';

const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12 12 4M6 4h6v6"/></svg>';

const STAR_PATH =
  'M3673.61 2692.27C3559.66 2636.91 3559.91 2465.62 3674.01 2410.57C4062.14 2223.32 4726 1872.53 5093.41 1505.12C5460.82 1137.71 5811.6 473.856 5998.86 85.7193C6053.91 -28.382 6225.2 -28.6312 6280.55 85.3217C6468.71 472.645 6820.73 1134.91 7188.05 1502.23C7555.75 1869.93 8219.02 2222.31 8606.17 2410.31C8719.95 2465.56 8719.95 2636.43 8606.17 2691.68C8219.02 2879.68 7555.75 3232.06 7188.05 3599.76C6820.35 3967.46 6467.97 4630.73 6279.97 5017.88C6224.72 5131.66 6053.85 5131.66 5998.6 5017.88C5810.6 4630.73 5458.22 3967.46 5090.52 3599.76C4723.2 3232.45 4060.93 2880.42 3673.61 2692.27Z';

/* ---------- capabilities ---------- */

export function renderCapabilities(mount) {
  if (!mount) return;

  mount.innerHTML = capabilities
    .map(
      (cap, i) => `
    <article class="cap reveal" data-tilt data-spotlight data-cap="${cap.id}" style="--d:${i * 70}ms">
      <div class="cap__top">
        <span class="cap__num">${cap.num}</span>
        <span class="cap__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">${ICONS[cap.id] || ''}</svg>
        </span>
      </div>

      <h3 class="cap__name" data-i18n="cap.${cap.id}.name">${cap.en.name}</h3>
      <p class="cap__desc" data-i18n="cap.${cap.id}.desc">${cap.en.desc}</p>

      <div class="cap__tags">
        ${cap.tags.map((tg) => `<span class="cap__tag">${tg}</span>`).join('')}
      </div>

      <button class="cap__more" type="button" aria-expanded="false" aria-controls="capPanel-${cap.id}" data-cursor="link">
        <span data-i18n="cap.explore">Details</span>
        ${PLUS}
      </button>

      <div class="cap__panel" id="capPanel-${cap.id}">
        <div>
          <p class="cap__detail" data-i18n="cap.${cap.id}.detail">${cap.en.detail}</p>
          <ul class="cap__points">
            ${cap.en.points
              .map((p, pi) => `<li data-i18n="cap.${cap.id}.point.${pi}">${p}</li>`)
              .join('')}
          </ul>
        </div>
      </div>
    </article>`,
    )
    .join('');

  // Accordion — one card at a time keeps the grid from jumping around.
  mount.addEventListener('click', (e) => {
    const btn = e.target.closest('.cap__more');
    if (!btn) return;
    const card = btn.closest('.cap');
    const isOpen = card.classList.contains('is-open');

    for (const other of mount.querySelectorAll('.cap.is-open')) {
      other.classList.remove('is-open');
      other.querySelector('.cap__more')?.setAttribute('aria-expanded', 'false');
    }
    if (!isOpen) {
      card.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
    }
  });
}

/* ---------- process ---------- */

export function renderProcess(mount) {
  if (!mount) return;
  const rail = mount.querySelector('.steps__rail');

  mount.innerHTML =
    (rail ? rail.outerHTML : '') +
    process
      .map(
        (step, i) => `
    <li class="step reveal" data-step="${i}" style="--d:${i * 90}ms">
      <span class="step__num">${step.num}</span>
      <h3 class="step__name" data-i18n="process.${step.num}.name">${step.en.name}</h3>
      <p class="step__desc" data-i18n="process.${step.num}.desc">${step.en.desc}</p>
    </li>`,
      )
      .join('');
}

/* ---------- stack ---------- */

export function renderStack(mount) {
  if (!mount) return;

  mount.innerHTML = stack
    .map(
      (col, i) => `
    <section class="stackcol reveal" data-spotlight style="--d:${i * 90}ms">
      <header class="stackcol__head">
        <h3 class="stackcol__title" data-i18n="stack.${col.key}.title">${col.en}</h3>
        <span class="stackcol__count">${String(col.items.length).padStart(2, '0')}</span>
      </header>
      <div class="stackcol__items">
        ${col.items.map((it) => `<span class="chip" data-cursor="link">${it}</span>`).join('')}
      </div>
    </section>`,
    )
    .join('');
}

/* ---------- work ---------- */

/** Abstract, on-brand preview art — no stock photography, nothing to load. */
function workArt(kind) {
  const defs = `
    <defs>
      <linearGradient id="wg-${kind}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#00AEFF"/>
        <stop offset="1" stop-color="#1E3A8A"/>
      </linearGradient>
    </defs>`;

  const shapes = {
    grid: Array.from({ length: 40 }, (_, i) => {
      const x = 26 + (i % 8) * 32;
      const y = 34 + Math.floor(i / 8) * 30;
      const hot = [9, 10, 18, 27, 28, 35].includes(i);
      return `<rect x="${x}" y="${y}" width="20" height="18" rx="4" fill="${
        hot ? 'url(#wg-grid)' : 'rgba(255,255,255,0.07)'
      }"/>`;
    }).join(''),

    orbit: `
      <circle cx="150" cy="105" r="72" fill="none" stroke="rgba(255,255,255,0.09)"/>
      <circle cx="150" cy="105" r="48" fill="none" stroke="rgba(255,255,255,0.12)"/>
      <circle cx="150" cy="105" r="24" fill="none" stroke="rgba(0,174,255,0.4)"/>
      <circle cx="150" cy="105" r="9" fill="url(#wg-orbit)"/>
      <circle cx="222" cy="105" r="6" fill="#00AEFF"/>
      <circle cx="150" cy="57" r="5" fill="#67D3FF"/>
      <circle cx="112" cy="138" r="4" fill="#1E3A8A"/>
      <path d="M150 105 222 105M150 105 150 57M150 105 112 138" stroke="rgba(0,174,255,0.35)"/>`,

    wave: Array.from({ length: 7 }, (_, i) => {
      const y = 40 + i * 21;
      const o = 0.1 + i * 0.1;
      return `<path d="M18 ${y} C 66 ${y - 20}, 114 ${y + 20}, 162 ${y} S 258 ${y - 18}, 282 ${y}"
        fill="none" stroke="${i === 3 ? 'url(#wg-wave)' : 'rgba(0,174,255,' + o * 0.4 + ')'}" stroke-width="${
        i === 3 ? 2.4 : 1.2
      }"/>`;
    }).join(''),

    pulse: Array.from({ length: 16 }, (_, i) => {
      const h = 12 + Math.abs(Math.sin(i * 0.9)) * 96;
      const x = 24 + i * 16.5;
      return `<rect x="${x}" y="${168 - h}" width="8" height="${h}" rx="4" fill="${
        i % 4 === 1 ? 'url(#wg-pulse)' : 'rgba(255,255,255,0.1)'
      }"/>`;
    }).join(''),
  };

  return `<svg viewBox="0 0 300 210" xmlns="http://www.w3.org/2000/svg">
    ${defs}
    <rect width="300" height="210" fill="#070c18"/>
    <g>${shapes[kind] || shapes.grid}</g>
    <svg x="248" y="18" width="34" height="34" viewBox="0 0 12279 12447" opacity="0.5">
      <path d="${STAR_PATH}" fill="#00AEFF"/>
    </svg>
  </svg>`;
}

export function renderWork(mount) {
  if (!mount) return;

  mount.innerHTML = work
    .map(
      (item, i) => `
    <li class="workrow reveal" data-work="${item.id}" data-art="${item.art}" style="--d:${i * 60}ms">
      <button class="workrow__btn" type="button" aria-expanded="false" aria-controls="workPanel-${item.id}" data-cursor="view">
        <span class="workrow__num">${item.num}</span>
        <span class="workrow__name" data-i18n="work.${item.id}.name">${item.en.name}</span>
        <span class="workrow__sector" data-i18n="work.${item.id}.sector">${item.en.sector}</span>
        <span class="workrow__year">${item.year}</span>
        <span class="workrow__go" aria-hidden="true">${ARROW}</span>
      </button>

      <div class="workrow__panel" id="workPanel-${item.id}">
        <div>
          <div class="workrow__body">
            <p class="workrow__desc" data-i18n="work.${item.id}.desc">${item.en.desc}</p>
            <dl class="workrow__facts">
              <div class="workfact">
                <dt data-i18n="work.sector">Sector</dt>
                <dd data-i18n="work.${item.id}.sector">${item.en.sector}</dd>
              </div>
              <div class="workfact">
                <dt data-i18n="work.stack">Stack</dt>
                <dd>${item.stack}</dd>
              </div>
              <div class="workfact">
                <dt data-i18n="work.year">Shipped</dt>
                <dd>${item.year}</dd>
              </div>
              <div class="workfact">
                <dt>Impact</dt>
                <dd class="workrow__metric" data-i18n="work.${item.id}.metric">${item.en.metric}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </li>`,
    )
    .join('');
}

export { workArt };

/* ---------- lab picker ---------- */

/**
 * The lab's object list. Each entry is a capability, so the labels reuse the
 * capability strings rather than introducing a second set to translate.
 */
export function renderLabPicker(mount, shapeIds) {
  if (!mount) return;

  const byId = new Map(capabilities.map((c) => [c.id, c]));

  mount.innerHTML = shapeIds
    .map((id, i) => {
      const cap = byId.get(id);
      if (!cap) return '';
      return `
      <li>
        <button class="labpick${i === 0 ? ' is-active' : ''}" type="button" data-index="${i}"
                aria-pressed="${i === 0}" data-cursor="link">
          <span class="labpick__num mono">${cap.num}</span>
          <span class="labpick__name" data-i18n="cap.${id}.name">${cap.en.name}</span>
          <span class="labpick__bar" aria-hidden="true"></span>
        </button>
      </li>`;
    })
    .join('');
}

/* ---------- ticker ---------- */

export function renderTicker(row, i18n) {
  if (!row) return () => {};

  const words = ['React', 'Next.js', 'Node.js', 'Python', 'AWS', 'Docker', 'PostgreSQL', 'LLMs'];
  const star = `<svg class="ticker__star" viewBox="0 0 12279 12447" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;

  function build() {
    const brand = `<span class="ticker__item is-brand">${i18n.t('ticker.item')}${star}</span>`;
    const chunk =
      brand + words.map((w) => `<span class="ticker__item">${w}${star}</span>`).join('');
    // Two copies side by side so the transform can wrap seamlessly.
    row.innerHTML = chunk + chunk + chunk + chunk;
  }

  build();
  return build;
}
