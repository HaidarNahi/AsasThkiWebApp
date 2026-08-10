/**
 * Header, primary nav and mobile menu.
 *
 * The nav's "ink" pill slides between links: it follows the pointer on hover
 * and falls back to whichever section is currently on screen. The header itself
 * hides on downward scroll and returns the moment the user scrolls up.
 */

import { onTick } from '../lib/raf.js';
import { $, $$ } from '../lib/utils.js';

export function initNav() {
  const header = $('#header');
  const nav = $('#nav');
  const links = $$('.nav__link', nav || document);
  const burger = $('#burger');
  const menu = $('#mobileMenu');
  const toTop = $('#toTop');

  /* ---- header height as a CSS variable (used for scroll-padding) ---- */
  const syncHeight = () => {
    if (!header) return;
    document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  };
  window.addEventListener('resize', syncHeight);

  /* ---- ink ---- */

  let activeLink = null;

  function moveInk(link) {
    if (!nav || !link) {
      nav?.classList.remove('is-inked');
      return;
    }
    nav.classList.add('is-inked');
    nav.style.setProperty('--ink-x', `${link.offsetLeft}px`);
    nav.style.setProperty('--ink-w', `${link.offsetWidth}px`);
  }

  for (const link of links) {
    link.addEventListener('pointerenter', () => moveInk(link));
    link.addEventListener('focus', () => moveInk(link));
  }
  nav?.addEventListener('pointerleave', () => moveInk(activeLink));

  /* ---- active section ---- */

  const sections = $$('main [data-section]');
  if (sections.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          const link = links.find((l) => l.getAttribute('href') === `#${id}`);
          for (const l of links) l.classList.toggle('is-active', l === link);
          activeLink = link || null;
          if (!nav?.matches(':hover')) moveInk(activeLink);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const s of sections) io.observe(s);
  }

  /* ---- sticky / auto-hide ---- */

  let lastY = window.scrollY;
  onTick(() => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 2) return;

    header?.classList.toggle('is-stuck', y > 24);

    const goingDown = y > lastY;
    const past = y > 260;
    header?.classList.toggle('is-hidden', goingDown && past && !menu?.classList.contains('is-open'));

    toTop?.classList.toggle('is-visible', y > window.innerHeight);
    lastY = y;
  });

  /* ---- mobile menu ---- */

  let open = false;

  function setMenu(next) {
    if (!menu || !burger || next === open) return;
    open = next;
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('is-locked', open);

    if (open) {
      menu.hidden = false;
      // Next frame so the transition has a starting state to animate from.
      requestAnimationFrame(() => menu.classList.add('is-open'));
      $$('.mmenu__link', menu).forEach((l, i) => l.style.setProperty('--d', `${80 + i * 55}ms`));
      header?.classList.remove('is-hidden');
    } else {
      menu.classList.remove('is-open');
      setTimeout(() => {
        if (!open) menu.hidden = true;
      }, 450);
    }
  }

  burger?.addEventListener('click', () => setMenu(!open));
  menu?.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) setMenu(false);
  });

  /* ---- back to top ---- */

  toTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  syncHeight();

  return { syncInk: () => moveInk(activeLink), syncHeight, closeMenu: () => setMenu(false) };
}
