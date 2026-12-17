# Starter asset register

The packaged alpine panorama is an illustrative backdrop. Replace it with an authorized local panorama or disclose the substitution.

## Materials and landscape

The following third-party source assets were released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [Poly Haven’s asset license](https://polyhaven.com/license) allows commercial use, modification and redistribution. The attribution below records provenance. No sample renders, logos or gallery images were copied from the site.

| Local asset | Original source | Artist | Preparation |
| --- | --- | --- | --- |
| `public/textures/alpine.jpg` | [Pizzo Pernice](https://polyhaven.com/a/pizzo_pernice) | Andreas Mischok | Warm grade from the tonemapped JPEG, rotated to face the lake, horizon raised 14°, lower ground softened for compression |
| `concrete` | [Concrete Wall 009](https://polyhaven.com/a/concrete_wall_009) | Charlotte Baglioni | Lightened pale cast concrete with formwork tie holes |
| `oak` | [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden | Vertical grain |
| `walnut` | [Walnut Veneer](https://polyhaven.com/a/walnut_veneer) | Jenelle van Heerden | Increased grain contrast |
| `stone` | [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) | Rob Tuytel | Reduced ochre saturation |
| `marble` | [Marble 01](https://polyhaven.com/a/marble_01) | Rob Tuytel | Warm grey tiles |
| `fabric` | [Rough Linen](https://polyhaven.com/a/rough_linen) | Rico Cilliers and colormass | Neutralized blue to pale linen |
| `gravel` | [Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02) | Dimitrios Savva and Jenelle van Heerden | Darker neutral gravel |
| `grass` | [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | Tiling ground cover |
| `grass-tuft.png` | [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rico Cilliers and Rob Tuytel | Grouped glTF stems rendered with alpha in Cycles |
| `shrub.png` | [Shrub 04](https://polyhaven.com/a/shrub_04) | Rico Cilliers | Branch variants scattered into a single plant and rendered with alpha in Cycles |
| `pine.png`, `spruce.png` | [High-res tree textures](https://opengameart.org/content/high-res-tree-textures) | rubberduck | Two photographic conifer cutouts cropped from the 1K tree atlas. File names distinguish silhouettes, not botanical species. |

The material library lives in `blender/materials/`. Each material stem has an sRGB `.jpg` colour map and a matching non-colour OpenGL `_normal.jpg` map. The local, prepared files are the inputs for regeneration. They include spare finishes for future variants. Rebuilding does not contact an asset service. To change an input, use the linked original page, check its license and preserve the UV direction and normal convention.


## Interior finishes

These four tileable sets use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) under [Poly Haven's asset terms](https://polyhaven.com/license) and [ambientCG's license](https://docs.ambientcg.com/license/). Each includes a colour map, a tangent-space OpenGL normal map and a linear `_roughness.jpg` map. All twelve 1024 × 1024 JPEGs together occupy 2,245,997 bytes before glTF processing.


| Material | Source | Author | Finish and suggested repeat width |
| --- | --- | --- | --- |
| `leather` | [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel | Warm cognac grade and satin grain, 0.45–0.6 m |
| `boucle` | [Wool Boucle](https://polyhaven.com/a/wool_boucle) | colormass and Rico Cilliers | Ivory yarn using the weave's occlusion map to retain loop detail without the original plaid, 0.4–0.55 m |
| `rug` | [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone) | colormass and Rico Cilliers | Taupe wool blend scaled up for a coarser floor weave, 0.75–1 m |
| `travertine` | [Travertine 009](https://ambientcg.com/a/Travertine009) | ambientCG | Warm horizontal veins with softened gloss and amplified microrelief, 1.5–2.2 m |


## Typefaces

[Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant) by the Cormorant Project Authors and [Figtree](https://github.com/erikdkennedy/figtree) by the Figtree Project Authors are sourced through Fontsource. Both use the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). Keep the [copyright notices and licenses](public/textures/FONT-LICENSES.txt) with the deployed font files.

## Look-around controls

The open-hand and closed-hand cursors in `public/grab.svg` and `public/grabbing.svg` and the drag hint in `Tour.tsx` are original vector drawings for the starter. They may be edited and redistributed with the project. They use no third-party drawings or fonts.
