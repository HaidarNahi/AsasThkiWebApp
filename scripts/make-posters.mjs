// Turns the private 16-bit Blender masters into web images. Run after re-rendering the wall.
import sharp from 'sharp';
import { readdir, stat } from 'node:fs/promises';
const src = '../assets-src/wall/final', out = 'src/assets/posters';
const widths = { desktop: [1440, 2560], tablet: [1680], phone: [1080] };
for (const f of (await readdir(src)).filter((f) => f.endsWith('.png'))) {
  const name = f.replace('.png', ''), frame = name.split('-')[0];
  for (const w of widths[frame]) {
    const img = sharp(`${src}/${f}`).resize({ width: w }).toColourspace('srgb');
    await img.clone().avif({ quality: w > 2000 ? 50 : 56, effort: 7 }).toFile(`${out}/${name}-${w}.avif`);
    if (w < 2000) await img.clone().webp({ quality: 76 }).toFile(`${out}/${name}-${w}.webp`);
  }
}
for (const f of await readdir(out)) if (f.includes('-ar-')) console.log(f, Math.round((await stat(`${out}/${f}`)).size / 1024) + ' KB');
