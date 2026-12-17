import { attachLook } from './look'
import { exposure, lightResidence } from './lighting'
import { load, type Assets } from './assets'
import { chapters, chapterAt, last } from './chapters'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { useEffect, useRef, useState, type RefObject } from 'react'
import * as T from 'three'

type Props = {
  capture: RefObject<(() => HTMLCanvasElement) | null>
  marker: RefObject<HTMLButtonElement | null>
  progress: RefObject<number>
  report: (n: number) => void
  fail: () => void
}
function Interior({
  capture,
  house,
  sky,
  rail,
  pool,
  progress,
  report,
  fail,
  marker,
}: Assets & Props) {
  const { scene, camera, gl, size, invalidate } = useThree()
  const look = useRef<ReturnType<typeof attachLook> | null>(null)
  const pin = useRef(new T.Vector3())
  const stats = useRef({ elapsed: 0, count: 0, prev: -1, slide: -1 })
  const entry = house.getObjectByName('EntryPivot')
  const left = house.getObjectByName('SlideL')
  const right = house.getObjectByName('SlideR')
  useEffect(() => {
    // Render and copy in the same task. Between frames the WebGL drawing
    // buffer may already have been discarded, especially at an idle pose.
    capture.current = () => {
      gl.render(scene, camera)
      return gl.domElement
    }
    look.current = attachLook(gl.domElement, progress, invalidate)
    const disposeLighting = lightResidence(scene, sky)
    const redraw = () => invalidate(2)
    window.addEventListener('scroll', redraw, { passive: true })
    redraw()
    gl.domElement.addEventListener('webglcontextlost', fail)
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    performance.mark('tour-compile')
    gl.compileAsync(scene, camera)
      .then(() => {
        performance.mark('tour-compiled')
        requestAnimationFrame(() => report(100))
      })
      .catch(fail)
    return () => {
      look.current?.dispose()
      look.current = null
      capture.current = null
      window.removeEventListener('scroll', redraw)
      disposeLighting()
      gl.domElement.removeEventListener('webglcontextlost', fail)
    }
  }, [])
  useFrame((state, dt) => {
    const stat = stats.current
    // Ignore pauses in the demand loop. Preserve full resolution at a stable 30 Hz.
    if (dt > 0.2) stat.elapsed = stat.count = 0
    stat.count++
    stat.elapsed += dt > 0.2 ? 0 : dt
    if (stat.count === 36) {
      if (stat.elapsed > 36 / 27) state.performance.regress()
      const data = gl.domElement.dataset
      data.calls = String(gl.info.render.calls)
      data.triangles = String(gl.info.render.triangles)
      stat.elapsed = stat.count = 0
    }
    if (pool.userData.animated) invalidate()
    pool.uniforms.time.value += Math.min(dt, 0.08)
    const t = T.MathUtils.clamp(progress.current, 0, 1) * (rail.length - 1)
    const a = rail[Math.floor(t)],
      b = rail[Math.ceil(t)]
    const v = (i: number) => T.MathUtils.lerp(a[i], b[i], t % 1)
    camera.position.set(v(0), v(1), v(2))
    const offset = look.current?.sample(dt)
    camera.rotation.set(v(4) + (offset?.pitch ?? 0), v(3) + (offset?.yaw ?? 0), 0, 'YXZ')
    const cam = camera as T.PerspectiveCamera
    cam.fov = v(5) + Math.max(0, 1.45 - size.width / size.height) * 21
    cam.updateProjectionMatrix()
    const button = marker.current
    if (button) {
      const percent = progress.current * 100
      const i = chapterAt(percent)
      const {
        point: [x, y, z],
        shot,
      } = chapters[i]
      cam.updateMatrixWorld()
      const projected = pin.current.set(x, z, -y).project(cam)
      const show =
        i !== last &&
        Math.abs(percent - shot) < 3.8 &&
        Math.abs(projected.z) < 1 &&
        Math.abs(projected.x) < 1.25 &&
        Math.abs(projected.y) < 0.92
      button.dataset.visible = String(show)
      if (show) {
        const u = T.MathUtils.clamp(0.5 + projected.x * 0.5, 0.1, 0.9)
        const v = T.MathUtils.clamp(0.5 - projected.y * 0.5, 0.23, size.height > size.width ? 0.52 : 0.56)
        button.style.setProperty('--mx', u * 100 + '%')
        button.style.setProperty('--my', v * 100 + '%')
        button.dataset.flip = String(u > 0.66)
      }
    }
    if (stat.prev !== v(6) || stat.slide !== v(7)) {
      gl.shadowMap.needsUpdate = true
      stat.prev = v(6)
      stat.slide = v(7)
    }
    if (entry) entry.rotation.y = v(6)
    if (left && right) {
      left.position.x = -0.9 - v(7)
      right.position.x = 0.9 + v(7)
    }
  })
  return (
    <>
      <primitive object={house} />
      <AdaptiveDpr />
    </>
  )
}

export default function World(props: Props) {
  const [assets, set] = useState<Assets>()
  useEffect(() => {
    let live = true
    let owned: Assets | undefined
    const release = (assets: Assets) => {
      const materials = new Set<T.Material>()
      assets.house.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          materials.add(obj.material)
        }
      })
      for (const material of materials) {
        for (const value of Object.values(material)) if (value instanceof T.Texture) value.dispose()
        material.dispose()
      }
      assets.sky.dispose()
    }
    load((n) => {
      if (live) props.report(n)
    })
      .then((a) => {
        if (!live) {
          release(a)
          return
        }
        owned = a
        set(a)
      })
      .catch(() => {
        if (live) props.fail()
      })
    return () => {
      live = false
      if (owned) release(owned)
    }
  }, [])
  return (
    <div className="scene fixed inset-0">
      {assets && (
        <Canvas
          frameloop="demand"
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{ near: 0.035, far: 180 }}
          gl={{
            antialias: true,
            toneMapping: T.ACESFilmicToneMapping,
            toneMappingExposure: exposure,
          }}
        >
          <Interior {...assets} {...props} />
        </Canvas>
      )}
    </div>
  )
}
