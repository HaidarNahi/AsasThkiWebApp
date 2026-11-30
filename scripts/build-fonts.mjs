// Subsets the two OFL fonts. Arabic joining features are kept (hb-subset keeps them by default).
import { readFile, writeFile, copyFile } from 'node:fs/promises';
import subset from 'subset-font';
const A = 'node_modules/@fontsource-variable/alexandria', P = 'node_modules/@fontsource/ibm-plex-sans-arabic';
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
const arabic = ' ،؛؟٪٫٬ـ«»' + range(0x0621, 0x063a) + range(0x0641, 0x0652) + 'ٰٱ' + range(0x0660, 0x0669) + 'پچژگڤ‌‍‎‏';
const latin = range(0x20, 0x7e) + ' ©®·×–—‘’“”…«»°±→←↗↖é₂₄²⁺🡒'.replace('🡒', '');
const jobs = [
  [`${A}/files/alexandria-arabic-wght-normal.woff2`, arabic, 'alexandria-ar'],
  [`${A}/files/alexandria-latin-wght-normal.woff2`, latin, 'alexandria-la'],
  ...[400, 600].flatMap((w) => [
    [`${P}/files/ibm-plex-sans-arabic-arabic-${w}-normal.woff2`, arabic, `plex-ar-${w}`],
    [`${P}/files/ibm-plex-sans-arabic-latin-${w}-normal.woff2`, latin, `plex-la-${w}`],
  ]),
];
for (const [src, text, name] of jobs) {
  const opts = { targetFormat: 'woff2' };
  if (name.startsWith('alexandria')) opts.variationAxes = { wght: { min: 600, max: 800, default: 700 } };
  const out = await subset(await readFile(src), text, opts);
  await writeFile(`src/assets/fonts/${name}.woff2`, out);
  console.log(name, (out.length / 1024).toFixed(1) + ' KB');
}
await copyFile(`${A}/LICENSE`, 'src/assets/fonts/OFL-Alexandria.txt');
await copyFile(`${P}/LICENSE`, 'src/assets/fonts/OFL-IBM-Plex-Sans-Arabic.txt');
