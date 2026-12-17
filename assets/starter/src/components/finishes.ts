import * as T from 'three'

// Reuse the glTF weave normals and the baked lighting on the upgraded shaders.
export function finish(source: T.MeshStandardMaterial) {
  let material = source
  const textile = ['Moss wool', 'Fabric', 'Flax', 'Silk', 'Boucle', 'Wool'].includes(source.name)
  if (textile || source.name === 'Chestnut hide') {
    const m = source instanceof T.MeshPhysicalMaterial ? source : new T.MeshPhysicalMaterial()
    if (m !== source) {
      T.MeshStandardMaterial.prototype.copy.call(m, source)
      m.defines = { STANDARD: '', PHYSICAL: '' }
    }
    if (textile) {
      m.sheen = source.name === 'Silk' ? 0.52 : 0.36
      m.sheenColor.copy(source.color).multiplyScalar(0.85)
      m.sheenRoughness = 0.72
    } else {
      m.clearcoat = 0.15
      m.clearcoatRoughness = 0.41
      m.specularIntensity = 0.46
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = .28 + .53 * roughnessFactor;',
        )
      }
      m.clearcoatNormalMap = m.normalMap
      m.clearcoatNormalScale.setScalar(0.34)
    }
    material = m
  }
  if (['Walnut', 'Oak', 'Marble', 'Stone', 'Concrete'].includes(material.name) && material.map) {
    // Dark pores retain less polish. Reuse the linear albedo sample rather
    // than adding a fifth texture fetch on every timber fragment.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float polish = smoothstep(0.045, 0.44, dot(diffuseColor.rgb, vec3(.299,.587,.114)));
        roughnessFactor = clamp(roughnessFactor + .09 - .19 * polish, .26, .84);`,
      )
    }
    material.roughness = (
      { Oak: 0.54, Walnut: 0.37, Marble: 0.36, Stone: 0.57, Concrete: 0.78 } as Record<
        string,
        number
      >
    )[material.name]
    material.normalScale.setScalar(material.name === 'Marble' ? 0.31 : 0.64)
  }
  for (const tex of [material.map, material.normalMap, material.roughnessMap]) {
    if (tex && !material.name.startsWith('Botanical')) tex.anisotropy = 8
  }
  if (material.name === 'Glow') {
    // Edge rolloff gives opal shades a luminous core and a readable silhouette.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float facing=abs(dot(normal,normalize(vViewPosition)));
        outgoingLight=vec3(1.,.755,.48)*(.32+2.9*pow(facing,1.25)) + .12*outgoingLight;
        #include <opaque_fragment>`,
      )
    }
  }
  if (material.name === 'Brass') {
    material.metalness = 0.88
    material.roughness = 0.26
    material.envMapIntensity = 1.15
  }
  if (material.name === 'Porcelain') material.roughness = 0.22
  // Unwrapped architectural faces already carry the Cycles diffuse pass.
  // Restore warm indirect light on the vertex-occluded furniture between them.
  if (material.vertexColors && !material.aoMap && !material.name.startsWith('Botanical')) {
    const patch = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      patch.call(material, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
         reflectedLight.indirectDiffuse *= vec3(1.88, 1.76, 1.62);`,
      )
    }
    material.customProgramCacheKey = () => key + '-bounce'
  }
  return material
}
