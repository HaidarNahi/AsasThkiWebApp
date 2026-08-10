/** Small shared helpers. */

export const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

export const lerp = (a, b, t) => a + (b - a) * t;

/** Frame-rate independent lerp factor: `t` is the fraction covered in ~16.6ms. */
export const damp = (a, b, t, dt) => lerp(a, b, 1 - Math.pow(1 - t, dt / 16.667));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motionQuery.matches;

const fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
export const finePointer = () => fineQuery.matches;

/** Scripts whose glyphs join and therefore must not be split letter by letter. */
const CURSIVE_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿ऀ-෿]/;

/** True when splitting this text per character would break glyph shaping. */
export const isCursive = (text) => CURSIVE_SCRIPT.test(text);

/** Split an element's text for staggered reveals, preserving word wrapping. */
export function splitChars(el) {
  const text = el.textContent.trim();
  el.textContent = '';
  const frag = document.createDocumentFragment();
  const words = text.split(/\s+/);
  // Arabic (and other cursive scripts) shape letters according to their
  // neighbours. Wrapping each letter in its own element severs those joins and
  // renders the word as disconnected, mis-ordered glyphs — so for those scripts
  // the whole word is the animated unit instead.
  const cursive = CURSIVE_SCRIPT.test(text);
  let i = 0;

  words.forEach((word, w) => {
    const wrap = document.createElement('span');
    wrap.className = 'word';

    if (cursive) {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = word;
      s.style.setProperty('--cd', `${i * 60}ms`);
      wrap.appendChild(s);
      i += 1;
    } else {
      for (const ch of Array.from(word)) {
        const s = document.createElement('span');
        s.className = 'char';
        s.textContent = ch;
        s.style.setProperty('--cd', `${i * 26}ms`);
        wrap.appendChild(s);
        i += 1;
      }
    }
    frag.appendChild(wrap);

    // A real space between words, not a span: it has to be able to collapse at
    // a line break, or wrapped lines start with a stray indent.
    if (w < words.length - 1) frag.appendChild(document.createTextNode(' '));
  });

  el.appendChild(frag);

  const chars = $$('.char', el);
  // Position of each character across the line, so CSS can rebuild a gradient
  // that a clipped background can no longer paint across these boxes.
  chars.forEach((c, idx) => {
    c.style.setProperty('--ci', chars.length > 1 ? ((idx / (chars.length - 1)) * 100).toFixed(1) : '0');
  });

  return chars;
}
