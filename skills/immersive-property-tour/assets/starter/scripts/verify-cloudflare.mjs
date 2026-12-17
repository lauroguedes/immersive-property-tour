// Verify the current build against a local Wrangler preview or a deployed origin.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { relative, sep } from 'node:path'

if (!process.argv[2]) throw Error('Usage: npm run cf:verify -- http://127.0.0.1:8787')
const origin = new URL(process.argv[2])
assert.ok(
  ['http:', 'https:'].includes(origin.protocol) && origin.href === origin.origin + '/',
  'Supply the site origin without a path, credentials or query string',
)
const request = (path, options) =>
  fetch(origin.origin + path, { redirect: 'manual', signal: AbortSignal.timeout(30000), ...options })

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((file) => file.isFile() && !['_headers', '_redirects'].includes(file.name))
  .map((file) => relative('dist', file.parentPath + '/' + file.name).split(sep).join('/'))
assert.ok(files.includes('index.html'), 'Run npm run cf:check first')
const pending = [...files]
async function compareFiles() {
  while (pending.length) {
    const file = pending.pop()
    // Match Wrangler's auto-trailing-slash handling for index and standalone pages.
    const parts = file.split('/')
    if (parts.at(-1) === 'index.html') parts[parts.length - 1] = ''
    const url = '/' + parts.map(encodeURIComponent).join('/').replace(/\.html$/, '')
    const res = await request(url)
    assert.equal(res.status, 200, url)
    const bytes = Buffer.from(await res.arrayBuffer())
    assert.ok(bytes.equals(await readFile('dist/' + file)), 'Unexpected content at ' + url)
    if (url.startsWith('/_astro/')) assert.match(res.headers.get('Cache-Control') || '', /immutable/)
  }
}
await Promise.all(Array.from({ length: 4 }, compareFiles))
console.log(files.length, 'files matched at', origin.origin)

for (const name of ['orbit', 'orbit-portrait']) {
  const path = '/video/' + name + '.mp4'
  if (!files.includes(path.slice(1))) continue
  const film = await readFile('dist' + path)
  const size = film.length
  const mid = Math.floor(size / 2)
  const range = (value) => request(path, { headers: { Range: 'bytes=' + value } })
  for (const [value, start, end] of [
    ['0-1', 0, 1],
    [mid + '-' + (mid + 1023), mid, Math.min(mid + 1023, size - 1)],
    ['-1024', Math.max(0, size - 1024), size - 1],
    [Math.max(0, size - 256) + '-', Math.max(0, size - 256), size - 1],
  ]) {
    const res = await range(value)
    assert.equal(res.status, 206, path + ' ' + value)
    assert.match(res.headers.get('Content-Type'), /^video\/mp4/)
    assert.equal(res.headers.get('Content-Range'), 'bytes ' + start + '-' + end + '/' + size)
    assert.equal(res.headers.get('Content-Length'), String(end - start + 1))
    assert.ok(Buffer.from(await res.arrayBuffer()).equals(film.subarray(start, end + 1)))
  }
  const invalid = await range(size + '-')
  assert.equal(invalid.status, 416)
  assert.equal(invalid.headers.get('Content-Range'), 'bytes */' + size)
  console.log(path, 'passed byte-range checks')
}
