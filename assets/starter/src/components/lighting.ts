import site from '../site.json'
import * as T from 'three'

export const exposure = 1.08

// The entrance and the orbit see the same sky, glazing, sun and lights.
export function lightResidence(scene: T.Scene, sky: T.Texture) {
  const probe = document.createElement('canvas')
  probe.width = 1024
  probe.height = 512
  probe.getContext('2d')!.drawImage(sky.image as HTMLImageElement, 0, 0, 1024, 512)
  const reflection = new T.CanvasTexture(probe)
  reflection.colorSpace = T.SRGBColorSpace
  reflection.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  scene.environment = reflection
  scene.environmentIntensity = 0.42

  const rig = new T.Group()
  const sun = new T.DirectionalLight(0xffcc91, 2.6)
  sun.position.set(-16, 5.5, 9)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 18,
    top: 14,
    bottom: -13,
    near: 0.2,
    far: 48,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 1.7
  sun.shadow.normalBias = 0.013
  sun.shadow.bias = -0.00012
  rig.add(sun, new T.HemisphereLight(0xfff5e5, 0xcda686, 0.62))
  for (const [x, y, z, watts] of site.lights as number[][]) {
    const light = new T.PointLight(0xffdfb8, watts / 18, 4)
    light.position.set(x, z, -y)
    rig.add(light)
  }
  scene.add(rig)
  return () => {
    scene.remove(rig)
    scene.background = null
    scene.environment = null
    sun.shadow.dispose()
    reflection.dispose()
  }
}
