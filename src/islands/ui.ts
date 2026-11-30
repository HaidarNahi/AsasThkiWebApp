type Prefs = { theme?: 'dark' | 'light'; text?: number; contrast?: boolean; motion?: boolean; links?: boolean; spacing?: boolean; font?: boolean };
const root = document.documentElement;
const KEY = 'at:prefs';
let prefs: Prefs = {};
try { prefs = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* storage is blocked; settings last for this page only */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* see above */ } };
const $ = <T extends Element>(s: string, from: ParentNode = document) => from.querySelector<T>(s);

/* Theme */
const toggle = $<HTMLButtonElement>('[data-theme-toggle]');
const announce = $('[data-announce]');
const labelTheme = () => {
  const label = toggle && $('[data-label]', toggle);
  if (toggle && label) label.textContent = (root.dataset.theme === 'light' ? toggle.dataset.dark : toggle.dataset.light) ?? '';
};
labelTheme();
toggle?.addEventListener('click', () => {
  prefs.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = prefs.theme;
  $('meta[name="theme-color"]')?.setAttribute('content', prefs.theme === 'light' ? '#F7FCEC' : '#0B1533');
  save();
  labelTheme();
  if (announce) announce.textContent = (prefs.theme === 'light' ? toggle.dataset.nowLight : toggle.dataset.nowDark) ?? '';
});

/* Menu */
const menuBtn = $<HTMLButtonElement>('[data-menu]');
const nav = $<HTMLElement>('#nav');
const setMenu = (open: boolean) => {
  if (!menuBtn || !nav) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  nav.toggleAttribute('data-open', open);
  const label = $('[data-label]', menuBtn);
  if (label) label.textContent = (open ? menuBtn.dataset.close : menuBtn.dataset.open) ?? '';
};
menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) setMenu(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuBtn?.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
});

/* Display settings */
const dialog = $<HTMLDialogElement>('#settings');
const attr = { contrast: 'more', motion: 'reduce', links: 'underline', spacing: 'wide', font: 'simple' } as const;
type Flag = keyof typeof attr;
const flags = Object.keys(attr) as Flag[];
const apply = () => {
  if (prefs.text && prefs.text !== 100) root.dataset.text = String(prefs.text); else delete root.dataset.text;
  for (const f of flags) if (prefs[f]) root.dataset[f] = attr[f]; else delete root.dataset[f];
};
if (dialog) {
  const sync = () => {
    for (const r of dialog.querySelectorAll<HTMLInputElement>('[name="text"]')) r.checked = Number(r.value) === (prefs.text ?? 100);
    for (const f of flags) { const box = $<HTMLInputElement>(`[name="${f}"]`, dialog); if (box) box.checked = prefs[f] === true; }
  };
  for (const open of document.querySelectorAll<HTMLButtonElement>('[data-settings-open]')) {
    open.addEventListener('click', () => { sync(); dialog.showModal(); });
  }
  $('[data-settings-close]', dialog)?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.name === 'text') prefs.text = Number(input.value); else prefs[input.name as Flag] = input.checked;
    apply(); save();
  });
  $('[data-settings-reset]', dialog)?.addEventListener('click', () => {
    prefs = prefs.theme ? { theme: prefs.theme } : {};
    apply(); save(); sync();
    const status = $('[data-settings-status]', dialog);
    if (status) status.textContent = dialog.dataset.resetDone ?? '';
  });
}

export {};
