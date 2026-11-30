// Decides whether this device should get the live wall. Everyone else keeps the still image.
type Nav = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
const el = document.querySelector<HTMLElement>('[data-wall]');
const nav = navigator as Nav;
const canRun = () =>
  matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !matchMedia('(forced-colors: active)').matches &&
  document.documentElement.dataset.motion !== 'reduce' &&
  !nav.connection?.saveData && (nav.deviceMemory ?? 8) >= 4 && (nav.hardwareConcurrency ?? 8) >= 4;

if (el && canRun()) {
  const start = () => {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import('./wall').then((m) => m.mount(el)).catch(() => { /* the still image stays */ });
    });
    io.observe(el);
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 400));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}

export {};
