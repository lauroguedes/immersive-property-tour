import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const portrait = process.argv.includes('--portrait')
const draft = process.argv.includes('--draft')
mkdirSync('.astro/flight', { recursive: true })
mkdirSync('deliverables', { recursive: true })
mkdirSync('public/video', { recursive: true })
const server = await createServer({
  configFile: false,
  server: { hmr: false, watch: null, host: '127.0.0.1', port: 5182 },
  optimizeDeps: { entries: ['scripts/flight/index.html'] },
})
await server.listen()
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0] + 'scripts/flight/')
  await page.waitForFunction(() => window.shot !== undefined)
  const frames = draft ? 16 : 840
  const ff = draft
    ? null
    : spawn(
        'ffmpeg',
        [
          '-loglevel',
          'error',
          '-y',
          '-f',
          'image2pipe',
          '-framerate',
          '60',
          '-vcodec',
          'mjpeg',
          '-i',
          '-',
          '-an',
          '-vf',
          'tmix=frames=2,fps=30,scale=' +
            (portrait ? '810:1440' : '1920:1080') +
            ':flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '17',
          '-color_range',
          'tv',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-movflags',
          '+faststart',
          portrait
            ? 'deliverables/property-flight-portrait.mp4'
            : 'deliverables/property-flight.mp4',
        ],
        { stdio: ['pipe', 'inherit', 'inherit'] },
      )
  for (let i = 0; i < frames; i++) {
    const data = Buffer.from(
      await page.evaluate(
        (args) => window.shot(...args),
        [
          i / (draft ? frames : frames - 1),
          ...(portrait ? (draft ? [360, 640] : [1080, 1920]) : draft ? [800, 450] : [2560, 1440]),
          0.97,
        ],
      ),
      'base64',
    )
    if (i === 0 && !draft) {
      const { default: sharp } = await import('sharp')
      await sharp(data)
        .resize(portrait ? 612 : 1280)
        .webp({ quality: 86 })
        .toFile('public/video/orbit' + (portrait ? '-portrait' : '') + '.webp')
    }
    if (draft) writeFileSync('.astro/flight/' + i + '.jpg', data)
    else if (!ff.stdin.write(data)) await once(ff.stdin, 'drain')
    if (i % 30 === 0) console.log(i, frames)
  }
  if (ff) {
    ff.stdin.end()
    const [exitCode] = await once(ff, 'close')
    if (exitCode) throw Error('ffmpeg failed')
  }
} finally {
  await browser.close()
  await server.close()
}
