// Operator-only command. The local build, preview and dry run never call this file.
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { unstable_readConfig } from 'wrangler'

const file = 'wrangler.jsonc'
const { name } = unstable_readConfig({ config: file })
if (typeof name !== 'string' || !name.trim() || process.argv.length !== 2) {
  throw Error('Set the Worker name in wrangler.jsonc and run cf:deploy without extra arguments.')
}

let confirmation = process.env.TOUR_CONFIRM_WORKER
if (confirmation === undefined && process.stdin.isTTY && process.stdout.isTTY) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    confirmation = await terminal.question(
      `Review the Cloudflare account and public files. Type "${name}" to publish this Worker: `,
    )
  } finally {
    terminal.close()
  }
}
if (confirmation !== name) {
  console.error('Publication cancelled. Worker name was not confirmed.')
  process.exit(1)
}

const result = spawnSync(process.execPath, [
  'node_modules/wrangler/bin/wrangler.js', 'deploy', '--config', file, '--name', name,
], { stdio: 'inherit' })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
