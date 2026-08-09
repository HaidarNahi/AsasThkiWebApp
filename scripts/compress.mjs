/**
 * Pre-compresses the build output.
 *
 * Static hosts that serve pre-compressed files (nginx `gzip_static` /
 * `brotli_static`, Apache with MultiViews) can then ship the smaller payload
 * without spending CPU per request. Hosts that do their own compression
 * simply ignore the extra files.
 *
 *   node scripts/compress.mjs [dir=dist]
 */
import { readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { gzip, brotliCompress, constants } from 'node:zlib'
import { promisify } from 'node:util'

const gz = promisify(gzip)
const br = promisify(brotliCompress)

const DIR = process.argv[2] ?? 'dist'
const EXTS = new Set(['.js', '.css', '.html', '.svg', '.json', '.xml', '.txt', '.webmanifest'])
/** Below this, compression headers cost more than the bytes saved. */
const MIN_BYTES = 1024

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(path)
    else yield path
  }
}

let files = 0
let raw = 0
let gzipped = 0
let brotlied = 0

for await (const path of walk(DIR)) {
  if (!EXTS.has(extname(path))) continue
  const { size } = await stat(path)
  if (size < MIN_BYTES) continue

  const buf = await readFile(path)

  const [g, b] = await Promise.all([
    gz(buf, { level: 9 }),
    br(buf, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 11,
        [constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
      },
    }),
  ])

  await Promise.all([writeFile(`${path}.gz`, g), writeFile(`${path}.br`, b)])

  files++
  raw += buf.length
  gzipped += g.length
  brotlied += b.length
}

const mb = (n) => (n / 1024 / 1024).toFixed(2)
console.log(
  `compressed ${files} files — raw ${mb(raw)} MB · gzip ${mb(gzipped)} MB · brotli ${mb(brotlied)} MB`,
)
