import { readdir, writeFile, mkdir, stat } from 'node:fs/promises'
import path from 'node:path'

/**
 * 扫描 public/photos 下的图片，生成相片清单。
 * 站主只需把图片拖进这个目录，构建时会自动收录。
 */
const dir = path.resolve('public/photos')
const out = path.resolve('public/photos.json')
const EXTS = /\.(jpe?g|png|webp|avif|gif)$/i

await mkdir(dir, { recursive: true })

const files = (await readdir(dir, { withFileTypes: true }))
  .filter((e) => e.isFile() && EXTS.test(e.name))
  .map((e) => e.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

const photos = []
for (const name of files) {
  const file = path.join(dir, name)
  const info = await stat(file)
  const base = name.replace(EXTS, '')
  photos.push({
    id: base,
    name: base,
    src: `/photos/${encodeURI(name).replace(/#/g, '%23').replace(/\?/g, '%3F')}`,
    size: info.size
  })
}

await writeFile(out, JSON.stringify(photos, null, 2), 'utf8')
console.log(`[build-photos] ${photos.length} 张相片 -> ${out}`)
