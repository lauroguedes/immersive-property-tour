# Immersive Property Tour

Turn a floor plan and a set of photographs into an editable Blender scene and a guided 3D website with a coding agent. The visitor scrolls through one connected building, drags to look around, opens room details and jumps between rooms with a crossfade.

## Live demo · Casa Alta

<a href="https://casa-alta.lwg.workers.dev/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="examples/casa-alta.jpg">
    <img src="examples/casa-alta.gif" alt="Open Casa Alta. A drone circles the house, the tour scrolls inside, a click opens living room details, and the chapter menu takes you from the upstairs suite to the terrace." width="608">
  </picture>
</a>

**[Explore Casa Alta in English](https://casa-alta.lwg.workers.dev/)** · **[Explore in Brazilian Portuguese](https://casa-alta.lwg.workers.dev/pt-br/)**

The 17-second preview shows an accelerated walkthrough. In the live tour, scroll at your own pace through eleven chapters across two floors, drag to look around, or jump straight to the [upstairs suite](https://casa-alta.lwg.workers.dev/?at=46).

## Included example · Northlight

![Northlight living room in the interactive browser tour](examples/preview.jpg)

*Northlight is a fictional pavilion. The image above shows its WebGL tour. Explore the [sample plan and rendered references](skills/immersive-property-tour/examples/inputs), [measured layout](skills/immersive-property-tour/examples/pavilion.json) and [furniture script](skills/immersive-property-tour/examples/pavilion.py).*

## How it works

A vision-capable agent reads the drawings and pictures, records measurements and assumptions, then authors geometry, furnishings and a camera path. The bundled scripts turn that work into a Blender project, optimized glTF, Cycles stills and a static Astro website. Complex architecture needs custom modeling and visual review. Expect an architectural interpretation. The tools do not automate photogrammetry or certify dimensions.

The starter includes responsive WebGL, bounded mouse and touch look-around, animated doors, keyboard controls, reduced-motion stills and a no-JavaScript gallery. Optional scripts record a landscape and portrait orbit using the same scene. The default interface is English.

## Install

Installation is a one-time operator step. The [skill directory](skills/immersive-property-tour) contains the instructions, starter, examples and licenses. Generation uses that local copy. No agent needs to download or update the skill during a tour.

### Recommended · npx

With Node.js, npm and Git installed, run the [Skills CLI](https://github.com/vercel-labs/skills) from your workspace and follow the prompts to choose your coding agent and installation scope.

```sh
npx skills add lauroguedes/immersive-property-tour
```

To choose an agent directly, run one command below. For a first tour, install in a blank project folder and build there.

**Current project only**

| Agent | Command |
| --- | --- |
| [Codex](https://learn.chatgpt.com/docs/build-skills) | `npx skills add lauroguedes/immersive-property-tour -a codex` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `npx skills add lauroguedes/immersive-property-tour -a claude-code` |
| [Cursor](https://cursor.com/docs/context/skills) | `npx skills add lauroguedes/immersive-property-tour -a cursor` |

**All your projects**

| Agent | Command |
| --- | --- |
| Codex | `npx skills add lauroguedes/immersive-property-tour -a codex -g` |
| Claude Code | `npx skills add lauroguedes/immersive-property-tour -a claude-code -g` |
| Cursor | `npx skills add lauroguedes/immersive-property-tour -a cursor -g` |

### Alternative · Git clone

For a reviewable installation on macOS or Linux, keep the checkout outside your tour and link only the skill directory. Skip this section if you installed with `npx`.

```sh
repo="$HOME/src/immersive-property-tour"
mkdir -p "$HOME/src"
git clone https://github.com/lauroguedes/immersive-property-tour.git "$repo"
git -C "$repo" rev-parse HEAD
```

Review the checkout before linking it. For a reproducible install, compare the full commit ID with one you already trust and use `git -C "$repo" switch --detach <reviewed-commit>` to pin that revision. In the same shell, choose one scope. For Claude Code, replace `.agents/skills` with `.claude/skills`.

**All your projects**

```sh
mkdir -p "$HOME/.agents/skills"
ln -s "$repo/skills/immersive-property-tour" "$HOME/.agents/skills/immersive-property-tour"
```

**Current project only** — run from the project root.

```sh
mkdir -p .agents/skills
ln -s "$repo/skills/immersive-property-tour" .agents/skills/immersive-property-tour
```

### Build requirements

Use Git, Python 3.11+ as `python3`, Node.js 22.23.4+ with npm, Blender 5.3 and Google Chrome for browser checks. The optional film also needs a POSIX shell and FFmpeg with libx264. Tested on macOS with Blender 5.3.1 and Node 26.13.1. If Blender is outside PATH and the default macOS location, set `BLENDER_BIN` to its full executable path.

## Start a property

With a project install, stay in the folder where you ran `npx skills add`. The generator creates the tour there and preserves the installed skill directory and `skills-lock.json`. With a global install, open an empty folder for the tour. The generator stops before copying files if it finds an existing project.

Start a new session in the project folder. Select the skill, then add your request.

| Agent | How to start | Project skill directory |
| --- | --- | --- |
| Codex | Type `$immersive-property-tour` | `.agents/skills/immersive-property-tour` |
| Claude Code | Type `/immersive-property-tour` | `.claude/skills/immersive-property-tour` |
| Cursor | Type `/` in Agent chat and select `immersive-property-tour` | `.agents/skills/immersive-property-tour` |

If the skill is missing from the menu, point the agent to `SKILL.md` in the installed directory. Give it access to the whole skill folder, your references and local commands. No Blender plugin or MCP server is required.

Put the following under `inputs/` or provide a separate local folder. A dimensioned plan for each floor, overlapping exterior angles and opposite corners of each room give the strongest starting point.

```text
inputs/
  plans/ground-floor.pdf
  plans/upper-floor.pdf
  exterior/front.jpg
  exterior/garden.jpg
  interiors/living-east.jpg
  interiors/living-west.jpg
  interiors/stairs.jpg
```

Prefer readable PDF or image plans. Include a known distance and floor heights. Supply a viewable export alongside CAD files. The inventory can recognize CAD filenames, but geometry import requires a compatible reader.

### Example prompts

**Build the tour**

> Build the tour in this folder from ./inputs. Read both plans and every photo. Calibrate against the 4.2 m living room wall. Model both floors, including a continuous stair climb, then build the website. Record inferred details privately and show desktop and mobile comparisons. Keep everything local.

**Review a first draft**

> Compare the entrance, living room and kitchen with my reference photos. Check door swings, window spacing, wood grain and shadow contact. Preserve the edits in the saved Blender scene. Test the route in both directions.

**Finish for delivery**

> Add a Brazilian Portuguese route, a 14-second opening orbit and localized room details. Match the final frame to the entrance. Check reduced motion, phone controls and Cloudflare's dry run. Do not deploy.

## Try the example without private files

The demo uses the fictional Northlight model. From the blank folder where you installed the skill, ask your agent to generate the Northlight demo in place, or run the commands below. Use a separate workspace for a real property.

The commands detect either project installation directory. For a global install, set `SKILL_DIR` to the directory printed by the installer and start at the `python3` line.

```sh
SKILL_DIR="$PWD/.agents/skills/immersive-property-tour"
if [ ! -f "$SKILL_DIR/SKILL.md" ]; then
  SKILL_DIR="$PWD/.claude/skills/immersive-property-tour"
fi
python3 "$SKILL_DIR/scripts/create.py" . --demo
npm ci --ignore-scripts
npm run produce
npm test
npm run preview
```

Open the URL printed by Astro. The first build renders and bakes lighting locally, which can take several minutes. To try reconstruction instead, open a new empty folder and ask the agent to use the installed `examples/inputs` as the reference folder with `--inputs`. This creates a blank property description for the agent to fill.

| Output | Location |
| --- | --- |
| Source inventory and measurements | `private/sources.json`, `private/property.json` |
| Editable scene | `blender/scenes/Property.blend` |
| Reference frames | `blender/renders/` |
| Web model and camera | `public/models/house.glb`, `public/data/rail.json` |
| Static deployment | `dist/` |

For saved edits, run `npm run inspect`, `npm run export`, `npm run stills`, `npm run build` and `npm test`. Scene generation refuses to replace an existing Property.blend.

## Cloudflare deployment

The starter includes the [video Worker](skills/immersive-property-tour/assets/starter/src/video-worker.js) used for Casa Alta. It lets mobile players request part of either MP4 for playback and seeking. The [Wrangler configuration](skills/immersive-property-tour/assets/starter/wrangler.jsonc) runs it first on the two film paths. Tours without a film also work.

From a generated project, run the checks and start a local preview.

```sh
npm run cf:check
npm run cf:preview -- --port 8787
```

In another terminal in the same project, run `npm run cf:verify -- http://localhost:8787`. It compares the served files with the local build and checks byte ranges for both videos when present.

### Publish manually

The skill stops at local verification. Publishing changes a live Cloudflare account. Review the public files, set a unique Worker name in `wrangler.jsonc` and check the active account with `npx wrangler whoami`. Use `npx wrangler login` if needed.

Run `npm run cf:deploy` in the project root. After the build and dry run, type the exact Worker name when prompted. A missing or mismatched confirmation cancels publication. For an approved noninteractive job, set `TOUR_CONFIRM_WORKER` to the reviewed name in that job only. Keep this value independent of the config so unexpected name changes block publication.

Check the URL Wrangler printed with `npm run cf:verify -- https://your-worker.your-subdomain.workers.dev` using the same build.

For an existing tour, follow the [local upgrade instructions](skills/immersive-property-tour/references/delivery.md#cloudflare-workers). To adopt the publication safeguard, copy [scripts/publish.mjs](skills/immersive-property-tour/assets/starter/scripts/publish.mjs) into `scripts/` and update `cf:deploy` from the [starter package](skills/immersive-property-tour/assets/starter/package.json) together.

## Privacy and maintenance

Keep originals outside the public directory. The scaffold indexes sources in place. The generated project ignores `inputs/` and `private/` in Git. The build checks for exact copies of indexed inputs, but cannot detect every edited image or identifying detail. Review all public text, the visible layout and the generated assets before sharing. Check your agent provider's data handling before submitting sensitive files.

Use the same tool you installed with to update the skill. Existing projects keep their own copy of the starter.

| Installation | Update command |
| --- | --- |
| npx, global | `npx skills update immersive-property-tour -g` |
| npx, current project | `npx skills update immersive-property-tour -p` |
| Git, tracking main | `git -C "$HOME/src/immersive-property-tour" pull --ff-only` |
| Git, pinned | Fetch updates in the checkout and switch to the next reviewed commit. |

If your older Git clone has `SKILL.md` at the repository root, move that checkout outside the skills directory before updating it. Then follow the link step above. Existing `npx` users can run the install command again to refresh the skill.

To uninstall, run `npx skills remove immersive-property-tour` from the project root or add `-g` for a global installation. For a Git installation, remove only the symbolic link in the agent's skills directory.

[Survey workflow](skills/immersive-property-tour/references/survey.md) · [Model contract](skills/immersive-property-tour/references/model.md) · [Delivery checklist](skills/immersive-property-tour/references/delivery.md)

## License

Original code, documentation and example content are licensed under [Apache 2.0](LICENSE). Preserve the [NOTICE](NOTICE) and applicable third-party licenses. The [asset register](skills/immersive-property-tour/assets/starter/ASSETS.md) lists CC0 textures and scenery, font licenses and source links. The Casa Alta preview and still were captured from our fictional residence tour using the materials and scenery listed in the asset register. Northlight's fictional reference views were rendered from the bundled example, and its schematic plan was drawn for this repository. The license grants no rights to your clients' photos or plans.
