import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, join, prune, weld, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { statSync } from 'node:fs'

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})
const doc = await io.read('blender/exports/house.glb')
// Blender repacks the scalar roughness maps into lossless RGB. Preserve the
// constant metal channel and full chroma resolution in a smaller delivery copy.
for (const texture of doc.getRoot().listTextures()) {
  if (!texture.getName().endsWith('_roughness')) continue
  const packed = await sharp(texture.getImage())
    .jpeg({ quality: 89, chromaSubsampling: '4:4:4' })
    .toBuffer()
  texture.setImage(packed).setMimeType('image/jpeg')
}
// Store the atlas in the GLB. A zero-strength occlusion slot retains its UV set
// through optimization and supplies the texture to the runtime lighting shader.
const rgb = await sharp('blender/exports/light.png')
  .removeAlpha()
  .blur(1.15)
  .jpeg({ quality: 91 })
  .toBuffer()
const atlas = doc.createTexture('Diffuse irradiance').setImage(rgb).setMimeType('image/jpeg')
const baked = new Map()
for (const mesh of doc.getRoot().listMeshes())
  for (const prim of mesh.listPrimitives()) {
    if (!prim.getAttribute('TEXCOORD_1')) continue
    const source = prim.getMaterial()
    if (!baked.has(source)) {
      const target = source.clone().setOcclusionTexture(atlas).setOcclusionStrength(0)
      target.getOcclusionTextureInfo().setTexCoord(1)
      baked.set(source, target)
    }
    prim.setMaterial(baked.get(source))
  }
if (!baked.size) throw Error('No lightmap UVs. Run the baked export first.')
// Preserve each door parent. Only siblings may be batched together.
await doc.transform(
  prune(),
  dedup(),
  join(),
  weld(),
  meshopt({
    encoder: MeshoptEncoder,
    level: 'medium',
    quantizePosition: 16,
    quantizeTexcoord: 15,
  }),
)
const file = 'public/models/house.glb'
await io.write(file, doc)
const root = (await io.read(file)).getRoot()
console.log(root.listMeshes().length, 'meshes', statSync(file).size, 'bytes')
