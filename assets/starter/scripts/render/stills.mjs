import sharp from 'sharp'
import chapters from '../../src/chapters.json' with { type: 'json' }
for (const { shot: p } of chapters) {
  await sharp('blender/renders/view' + p + '.png')
    .resize(1600)
    .webp({ quality: 88 })
    .toFile('public/images/' + p + '.webp')
}
