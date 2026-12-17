import * as T from 'three'
import { load } from '../../src/components/assets'
import { lightResidence, exposure } from '../../src/components/lighting'
const { house, rail, sky, pool } = await load(() => {})
const scene = new T.Scene()
scene.add(house)
lightResidence(scene, sky)
const camera = new T.PerspectiveCamera(50, 1, 0.035, 180)
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = exposure
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
document.body.appendChild(renderer.domElement)
// Adapt this target, orbit radius and elevation after checking the actual site.
const [x, y, z, yaw, pitch, fov] = rail[0]
const centre = new T.Vector3(0, 1.65, -4)
const radius = Math.hypot(x - centre.x, z - centre.z)
const start = Math.atan2(x - centre.x, z - centre.z)
window.shot = (p, w, h, quality) => {
  const phase = p - Math.sin(2 * Math.PI * p) / (2 * Math.PI)
  const angle = start - 2 * Math.PI * phase
  const rise = Math.sin(Math.PI * p) ** 2
  const distance = radius * (1 + rise * 0.22)
  camera.position.set(
    centre.x + distance * Math.sin(angle),
    y + 8 * rise,
    centre.z + distance * Math.cos(angle),
  )
  camera.aspect = w / h
  camera.fov = fov + Math.max(0, 1.45 - camera.aspect) * 21 + 6 * rise
  camera.updateProjectionMatrix()
  camera.lookAt(centre)
  const orbit = camera.quaternion.clone()
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.quaternion.slerp(orbit, T.MathUtils.smoothstep(rise, 0, 0.16))
  pool.uniforms.time.value = 14 * p
  if (renderer.domElement.width !== w) renderer.setSize(w, h)
  renderer.render(scene, camera)
  return renderer.domElement.toDataURL('image/jpeg', quality).split(',')[1]
}
