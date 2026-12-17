import fs from 'node:fs'
import { createHash } from 'node:crypto'
const read = (name) => JSON.parse(fs.readFileSync(name, 'utf8'))
const rows = read('dist/data/rail.json')
const chapters = read('src/chapters.json')
if (rows.length !== 2001 || rows.some((r) => r.length !== 8 || !r.every(Number.isFinite)))
  throw Error('Invalid camera data')
for (const room of chapters) fs.accessSync('dist/images/' + room.shot + '.webp')
const protectedFiles = new Set(read('private/sources.json').map((source) => source.sha256))
for (const name of ['sources', 'property'])
  protectedFiles.add(
    createHash('sha256')
      .update(fs.readFileSync('private/' + name + '.json'))
      .digest('hex'),
  )
const files = fs
  .readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
for (const file of files) {
  const path = file.parentPath + '/' + file.name
  if (protectedFiles.has(createHash('sha256').update(fs.readFileSync(path)).digest('hex')))
    throw Error('Remove private source from ' + path)
  if (
    file.parentPath.split(/[\\/]/).some((d) => ['private', 'inputs'].includes(d)) ||
    /\.(blend|pdf|ifc|dxf|dwg|env|py|zip)$/i.test(path) ||
    fs.statSync(path).size > 25 * 1024 ** 2
  )
    throw Error('Review ' + path)
}
// The opening is optional. A partial film set would silently disable it.
const opening = ['orbit', 'orbit-portrait'].flatMap((stem) =>
  ['mp4', 'webp'].map((ext) => 'dist/video/' + stem + '.' + ext),
)
if (opening.some((file) => fs.existsSync(file))) {
  for (const file of opening) {
    if (!fs.existsSync(file) || !fs.statSync(file).size) throw Error('Missing or empty ' + file)
  }
}
const size = ['models/house.glb', 'data/rail.json', 'textures/alpine.jpg'].reduce(
  (n, p) => n + fs.statSync('dist/' + p).size,
  0,
)
console.log(files.length, 'site files and', size, 'scene bytes')
if (size > 15e6) console.warn('Review the 15 MB scene target before deployment.')
