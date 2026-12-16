# District artwork and renderer

The Advanced Edition construction map uses a new original kit for Compute Frontier. The contributor credit follows the game credits. These are project-owned assets. No third-party artwork, models, texture libraries, image-generation service, commercial samples or remote files were used for this kit. No separate public license is granted here. Existing staff drawing code in `src/game/people.ts` supplies the animated characters. The camera buttons use the existing Lucide dependency.

## Reproducing the kit

The APK and website use the checked-in files in `public/district`. Blender and ImageMagick are only needed when changing the art. The app and cloud build use the checked-in textures directly.

On Linux with Blender 4.3 and ImageMagick 7 on PATH, run the following from the repository root with a new empty scratch directory.

```sh
bash scripts/art/bake.sh "$(mktemp -d)"
```

The generator uses two CPU threads and the built-in Cycles renderer. It assembles each model from dimensioned primitives, assigns materials, adds bevels, lights it and renders its physical orientations in an orthographic camera. Atlas slots are 432 × 432 pixels on a four-column, three-row sheet. The ground anchor in each slot is at (216, 326). The camera looks down 30° with equal projected ground axes. The full WebP sheet is 1728 × 1296 pixels. A 50% Lanczos reduction provides the 864 × 648 budget profile. PNG intermediates stay in scratch. The low profile loads the small sheets exclusively. Different Blender builds can produce small sampling differences.

To iterate quickly, set `TURN=0` to bake only the first heading or `SAMPLES=8` to render a draft. Regenerate at the default 30 samples without TURN before publishing. Only use a clean temporary directory. Files already in that directory can be picked up by the encoding pass.

## Asset manifest supplement

The following file names are relative to `public/district`. All rows have the original source and rights described above. Each full image is encoded with WebP quality 94. Each low image is encoded at quality 89 after reduction. Both versions retain alpha transparency and strip metadata. Sizes refer to the compressed files, excluding filesystem allocation and package compression.

| Full file | Bytes | Budget file | Bytes | Use |
|---|---:|---|---:|---|
| campus-0.webp | 315,692 | campus-0-low.webp | 91,472 | Campus, 0° |
| campus-1.webp | 282,038 | campus-1-low.webp | 84,426 | Campus, 90° |
| campus-2.webp | 281,776 | campus-2-low.webp | 84,834 | Campus, 180° |
| campus-3.webp | 315,656 | campus-3-low.webp | 92,764 | Campus, 270° |
| room-0.webp | 253,494 | room-0-low.webp | 79,314 | Hall, 0° |
| room-1.webp | 246,468 | room-1-low.webp | 75,858 | Hall, 90° |
| room-2.webp | 246,910 | room-2-low.webp | 76,644 | Hall, 180° |
| room-3.webp | 254,202 | room-3-low.webp | 79,220 | Hall, 270° |
| traffic-0.webp | 113,224 | traffic-0-low.webp | 43,702 | Road and hall vehicles |

The 18 WebP files total 3,017,694 bytes.

| Source | Purpose and layout |
|---|---|
| `forge.py` | Shared material library, light rig, camera, machinery primitives and hall kit |
| `buildings.py` | Compute hall, office, turbine, solar, generator, substation, cooling tower, checkpoint, warehouse, research center and two higher-density compute halls |
| `atlas.py` | Orientation, atlas placement and rendering. Room order is rack, air handler, liquid unit, immersion bath, switch, power, battery, lab, gate, two upgraded racks and overhead fiber bridge |
| `traffic.py` | Three vehicle rows. Four headings per row for the delivery truck, service pickup and indoor lift |
| `bake.sh` | Bake orchestration and WebP conversion |

## How the map works

- `src/district/District.tsx` receives board cells, accessible camera controls, placement callbacks and observed site state from Works. It does not spend money or write saves. A tap or completed stroke only selects a proposal. Works computes the quote, validation and approval.
- `stage.ts` owns a Canvas 2D renderer and input controller per mounted map. Drag with one finger to pan while inspecting, or point and drag a selected tool. Use two fingers to pan or pinch in either mode. A pinch cancels the pending single-finger action. Fit returns to the full map. Zoom in on an inspected cell to center it. Daylight lock overrides the decorative light cycle.
- `plan.ts` shares camera projection and its inverse across painting, depth sorting and picking. Each quarter turn rotates the existing board without modifying saved coordinates or machine orientations. Orthogonal interpolation connects skipped pointer samples into a continuous service path.
- `models.ts` decodes only visible atlas directions and draws machinery details, illuminated sensors, wind rotors and fan blades. If an atlas is still decoding or cannot be read, a local vector drawing keeps the board interactive. Models reflect hardware tiers. Overheated and offline devices take priority over the active or idle LED color.
- `brush.ts`, `regions.ts`, `scenery.ts` and `terrain.ts` draw the layered landscape, cutaway, floor, utilities, shadows, streets and site materials. Regional coast, tropical, snowy, inland and arid settings are artistic interpretations. The simulation supplies actual game weather. A visual cycle spans approximately 77 seconds and is independent of the economic day counter.
- `activity.ts` plans reachable patrols from road and door cells with breadth-first search. Trucks, guards, technicians and researchers are visual representations. Their movement does not grant a gameplay bonus or cross disconnected floors. The simulation is authoritative for repair and productivity.
- The physical materials and base illumination are baked. LED glow, cell heat, warning beacons, weather and the lighting cycle are procedural 2D effects. There is no live full-frame ray tracing, 3D physics or free-angle camera in this map.

## Verification

Run `npx vitest run src/district` for projection, picking, continuous routes, reachability, colors and region checks. A standalone Chromium touch harness exercised four turns, placement picks, a connected wiring drag, pinch cancellation, Fit and palette drops at 568 × 252 low density and 844 × 312 with double pixel density. The browser requested only low sheets in the budget case and only full sheets at high. FPS and thermal measurements still require a physical Android run.
