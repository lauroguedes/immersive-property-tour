# Delivery checklist

Run these in the generated project after authoring the plan and details.

```sh
npm run scene
npm run inspect
npm run draft -- 0 50 100
```

Use the actual shot percentages. Look at the PNGs under blender/renders. Inspect checks sampled near-plane rays across 2,001 frames. It can miss thin objects, large obstructions or clipping while dragging. Fix any hits and inspect interpolated turns. Scene generation refuses to overwrite blender/scenes/Property.blend. Back up and rename a generated scene before another build. For manual edits to the saved file, preserve the original, skip scene generation and use the following sequence.

```sh
npm run inspect
npm run export
npm run stills
npm run build
npm test
npm run preview
```

Keep the saved scene in sync with the manifest and room markers. Export bakes the indirect light and creates the camera samples and optimized GLB. Stills generates a Cycles fallback per shot. For a new, fully authored project, npm run produce combines scene through build. Tests require Chrome. Review tests/ screenshots at 1440 × 900 and 390 × 844. Compare them with plan, photographs and Cycles. Test reverse scroll, doors, stairs, overlays, keyboard, room jumps, drag release, touch scroll, reduced motion and WebGL failure. Measure scene bytes and frame pacing on target devices.

For a film, adapt scripts/flight/scene.js to the footprint, roof, terrain, trees and arrival pose. Use Chrome and FFmpeg with libx264. Check `node scripts/flight/record.mjs --draft` and repeat with --portrait. Once both crops work, run `npm run flight`, then rebuild and retest. Validate autoplay, pause, skip, final-frame alignment and motion preferences. A new recording is needed after changes to materials, camera or geometry.

For additional locales, translate visible and accessible text, metadata, chapter details and fallback content. Keep shot times identical and test language changes from inside a room. The starter ships in English.

Serve the generated dist/ files at the origin root. Review wrangler.jsonc and the complete public output, including models, names, links, notices and landscape rights. Check both source and built trees for accidental private data. Never include raw plans, private/, inputs/, source photographs or working scenes in the static upload.

## Cloudflare Workers

- For an existing generated tour, copy [src/video-worker.js](../assets/starter/src/video-worker.js) and [scripts/verify-cloudflare.mjs](../assets/starter/scripts/verify-cloudflare.mjs) to the same relative paths. Merge the film checks from [scripts/check.mjs](../assets/starter/scripts/check.mjs) and the `cf:*` commands from [package.json](../assets/starter/package.json). Merge the `main`, `assets.binding` and `assets.run_worker_first` settings from [wrangler.jsonc](../assets/starter/wrangler.jsonc). Preserve the existing Worker name, routes, custom bindings and any other project settings. If there is already a Worker entry point, integrate the video handler there and keep its other routes intact.
- Keep the two configured paths aligned with the player and encoder. The optional film needs both `orbit.mp4` and `orbit-portrait.mp4` and their matching WebP posters in `public/video/`. For a tour without a film, omit all four files.
- Run `npm run cf:check` and `npm test`. Start `npm run cf:preview -- --port 8787` and use another terminal to run `npm run cf:verify -- http://localhost:8787`. This checks the current build against the running Worker. Test playback on a portrait screen, pause, seek and confirm that the film gives way to the interactive tour.
- Publish only with authorization. Check the Worker name and account before running `npm run cf:deploy`. Verify the printed origin with `npm run cf:verify -- <origin>` after propagation. Use the same build that was deployed. A valid single range should return HTTP 206 with matching bytes. A request beyond the end should return HTTP 416. If a player receives the entire file for a small range, check that the Worker and its route configuration were deployed alongside the assets.
