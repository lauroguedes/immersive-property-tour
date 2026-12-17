import { chapterAt, chapters } from './chapters'

// Maximum view offsets in degrees from the authored camera pose.
const rad = Math.PI / 180
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

function limitsAt(percent: number) {
  const chapter = chapters[chapterAt(percent)]
  const [left, right, up, down] = chapter.look
  // Tighten the range between composed views, including the return down the stairs.
  const scale = clamp(1 - (Math.abs(percent - chapter.shot) - 1.4) / 4, 0.38, 1) * rad
  return { left: left * scale, right: right * scale, up: up * scale, down: down * scale }
}

export function attachLook(
  canvas: HTMLCanvasElement,
  progress: { current: number },
  draw: () => void,
) {
  let pointer: number | null = null
  let x = 0,
    y = 0
  let dragging = false
  let bounds = limitsAt(0)
  const pose = { yaw: 0, pitch: 0 }
  let yaw = 0,
    pitch = 0
  let elapsed = 0
  let duration = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function returnToRail(seconds: number) {
    yaw = pose.yaw
    pitch = pose.pitch
    elapsed = 0
    duration = reduced.matches ? 0 : seconds
    draw()
  }
  function release(seconds = 0.58) {
    if (pointer === null) return
    const id = pointer
    pointer = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    delete canvas.dataset.held
    if (!dragging) return
    dragging = false
    delete canvas.dataset.looking
    returnToRail(seconds)
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || pointer !== null) return
    pointer = e.pointerId
    x = e.clientX
    y = e.clientY
    canvas.setPointerCapture(pointer)
    if (e.pointerType !== 'touch') canvas.dataset.held = ''
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    const dx = e.clientX - x,
      dy = e.clientY - y
    if (!dragging) {
      const touch = e.pointerType === 'touch'
      if (Math.hypot(dx, dy) < (touch ? 9 : 3)) return
      // A vertical touch belongs to the browser for the entire gesture.
      if (touch && Math.abs(dy) >= Math.abs(dx)) return release()
      dragging = true
      duration = 0
      bounds = limitsAt(progress.current * 100)
      yaw = pose.yaw
      pitch = pose.pitch
      canvas.dataset.looking = ''
      canvas.dataset.explored = ''
    }
    x = e.clientX
    y = e.clientY
    // Grab the scene like a panorama. Reverse immediately even at a limit.
    const sensitivity = (rad * 135) / clamp(canvas.clientWidth, 390, 1200)
    yaw = clamp(yaw + dx * sensitivity, -bounds.right, bounds.left)
    pitch = clamp(pitch + dy * sensitivity * 0.8, -bounds.down, bounds.up)
    draw()
  }
  function up(e: PointerEvent) {
    if (pointer === e.pointerId) release()
  }
  function cancel() {
    release()
  }
  function escape(e: KeyboardEvent) {
    if (e.key === 'Escape') release()
  }
  function scroll() {
    release(0.22)
    if (duration - elapsed > 0.22) returnToRail(0.22)
  }
  const events = new AbortController()
  const opts = { signal: events.signal }
  canvas.addEventListener('pointerdown', down, opts)
  canvas.addEventListener('pointermove', move, opts)
  canvas.addEventListener('pointerup', up, opts)
  canvas.addEventListener('pointercancel', up, opts)
  canvas.addEventListener('lostpointercapture', up, opts)
  window.addEventListener('blur', cancel, opts)
  window.addEventListener('resize', cancel, opts)
  window.addEventListener('keydown', escape, opts)
  window.addEventListener('scroll', scroll, { ...opts, passive: true })
  document.addEventListener('visibilitychange', cancel, opts)

  return {
    dispose() {
      events.abort()
      cancel()
    },
    sample(dt: number) {
      if (dragging) {
        const weight = reduced.matches ? 1 : 1 - Math.exp(-24 * Math.min(dt, 0.05))
        pose.yaw += (yaw - pose.yaw) * weight
        pose.pitch += (pitch - pose.pitch) * weight
        if (Math.abs(yaw - pose.yaw) + Math.abs(pitch - pose.pitch) > 0.00005) draw()
        else {
          pose.yaw = yaw
          pose.pitch = pitch
        }
      } else if (duration > 0) {
        elapsed += Math.min(dt, 0.05)
        const t = Math.min(1, elapsed / duration)
        const weight = 1 - t * t * (3 - 2 * t)
        pose.yaw = yaw * weight
        pose.pitch = pitch * weight
        if (t < 1) draw()
        else duration = 0
      } else {
        pose.yaw = pose.pitch = 0
      }
      return pose
    },
  }
}
