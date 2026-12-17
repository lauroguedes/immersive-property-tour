import { finish } from './finishes'
import { water } from './water'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export type Assets = {
  rail: number[][]
  house: T.Group
  sky: T.Texture
  pool: ReturnType<typeof water>
}

export async function load(report: (n: number) => void) {
  performance.mark('tour-load')
  const loaded = [0, 0, 0]
  const weights = [79, 15, 1]
  function tick(i: number, n: number) {
    loaded[i] = Math.max(loaded[i], Math.min(1, n))
    report(Math.floor(loaded.reduce((sum, v, j) => sum + v * weights[j], 0)))
  }
  const onProgress = (i: number) => (e: ProgressEvent) => {
    if (e.total) tick(i, e.loaded / e.total)
  }
  const [model, sky, rail] = await Promise.all([
    new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('/models/house.glb', onProgress(0)),
    new T.TextureLoader().loadAsync('/textures/alpine.jpg').then((s) => {
      tick(1, 1)
      return s
    }),
    fetch('/data/rail.json')
      .then((r) => r.json())
      .then((data) => {
        tick(2, 1)
        return data
      }),
  ])
  performance.mark('tour-decoded')
  report(95)
  const pool = water(sky)
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.SRGBColorSpace
  const normals = new Map<string, T.Texture>()
  model.scene.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material.normalMap)
      normals.set(obj.material.name, obj.material.normalMap)
  })
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  model.scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const source = obj.material as T.MeshStandardMaterial
    const m = materials.get(source) ?? finish(source)
    if (obj.geometry.hasAttribute('uv') && (m.name === 'Moss wool' || m.name === 'Flax')) {
      m.normalMap = normals.get(m.name === 'Flax' ? 'Fabric' : 'Wool') ?? null
      m.normalScale.setScalar(0.58)
    }
    materials.set(source, m)
    obj.material = m
    if (m.name === 'Water') {
      pool.userData.animated = true
      obj.material = pool
      m.dispose()
      return
    }
    if (m.aoMap) {
      m.lightMap = m.aoMap
      m.lightMap.colorSpace = T.SRGBColorSpace
      m.lightMapIntensity = 7.8
      m.aoMap = null
    }
    if (m.name.startsWith('Botanical')) {
      m.color.multiplyScalar(0.52)
      m.transparent = false
      m.depthWrite = true
      m.alphaTest = 0.29
      m.alphaToCoverage = true
      m.side = T.DoubleSide
    }
    if (m.name === 'Glass') {
      m.transparent = true
      m.opacity = 0.205
      m.depthWrite = false
      m.envMapIntensity = 2.4
      m.metalness = 0.7
      m.roughness = 0.11
    }
    obj.castShadow = m.name !== 'Glass'
    obj.receiveShadow = true
  })
  return { house: model.scene, sky, rail, pool }
}
