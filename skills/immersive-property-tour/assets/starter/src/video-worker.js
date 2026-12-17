// Serve the two film files with single byte ranges for mobile media players.
// Other requests keep the static asset router's normal headers and 404 behavior.
function parseRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value.trim())
  if (!match || (!match[1] && !match[2])) return null
  if (!match[1]) return [Math.max(0, size - Number(match[2])), size - 1]
  const start = Number(match[1])
  const end = match[2] ? Number(match[2]) : size - 1
  if (match[2] && end < start) return null
  return [start, Math.min(end, size - 1)]
}

// Forward only the requested bytes and release the upstream stream at the end.
async function transfer(body, writable, start, end) {
  const reader = body.getReader()
  const writer = writable.getWriter()
  let offset = 0
  try {
    while (offset <= end) {
      const { value, done } = await reader.read()
      if (done) throw new Error('Unexpected end of film')
      if (offset + value.length > start) {
        await writer.write(value.subarray(Math.max(0, start - offset), end + 1 - offset))
      }
      offset += value.length
    }
    await writer.close()
  } catch (error) {
    await writer.abort(error).catch(() => {})
  } finally {
    await reader.cancel().catch(() => {})
  }
}

export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request)
    if (asset.status !== 200 || !asset.headers.get('Content-Type')?.startsWith('video/mp4'))
      return asset

    const headers = new Headers(asset.headers)
    headers.set('Accept-Ranges', 'bytes')
    const range = request.headers.get('Range')
    const validator = request.headers.get('If-Range')
    if (!range || request.method !== 'GET' || (validator && validator !== headers.get('ETag'))) {
      return new Response(asset.body, { headers })
    }

    // Some local asset servers omit Content-Length.
    let size = Number(headers.get('Content-Length'))
    let bytes
    if (!size) {
      bytes = new Uint8Array(await asset.arrayBuffer())
      size = bytes.length
    }
    const bounds = parseRange(range, size)
    if (!bounds) return new Response(bytes ?? asset.body, { headers })
    const [start, end] = bounds
    if (start >= size) {
      if (!bytes) await asset.body.cancel()
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + size, 'Accept-Ranges': 'bytes' },
      })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
    headers.set('Content-Length', String(end - start + 1))
    const options = { status: 206, headers }
    if (bytes) return new Response(bytes.subarray(start, end + 1), options)
    if (!start && end === size - 1) return new Response(asset.body, options)
    const { readable, writable } = new FixedLengthStream(end - start + 1)
    void transfer(asset.body, writable, start, end)
    return new Response(readable, options)
  },
}
