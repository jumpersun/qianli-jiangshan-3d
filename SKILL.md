---
name: qianli-jiangshan-3d
description: Build interactive 3D Chinese blue-green landscape (青绿山水 / 《千里江山图》) web scenes with TypeScript and Three.js. Trigger when asked to recreate A Thousand Li of Rivers and Mountains in 3D, generate procedural Chinese ink/mineral-pigment mountains with GLSL shaders, add instanced pines/bridges/villages/boats, build 2D-painting-to-3D dive transitions, or customize seasons and camera flythroughs in WebGL.
---

# Qianli Jiangshan 3D (`qianli-jiangshan-3d`)

Build a real-time, interactive Three.js + TypeScript 3D Chinese blue-green landscape (*A Thousand Li of Rivers and Mountains* / 《千里江山图》) that runs smoothly in any modern browser.

## Workflow

### 1. Clarify scene intent (only if underspecified)
Default immediately to the classic Northern Song blue-green coastal river valley (ochre foothill → malachite mid-slope → azurite peak, silk parchment fog, stone-terrace village, wooden arch bridge with pavilion, rowing boats, instanced pines, and spline camera flythrough). Only ask if the user mentions a custom theme that contradicts defaults (e.g. night/snow/autumn palette, custom 2D painting image URL, or custom aspect/recording output).

### 2. Scaffold the runnable starter
Run the bundled scaffolder to copy the verified Vite + TypeScript + Three.js starter into the target directory:

```bash
node scripts/scaffold.mjs <target-directory>
```

Install dependencies (`npm install`) in `<target-directory>` before editing.

### 3. Customize the three layers on demand
Load only the reference file needed for the requested change:
- **Colors, season, fog, brushstrokes, or water**: read [`references/palette-and-shaders.md`](references/palette-and-shaders.md), then edit `src/shaders.ts`.
- **Mountain relief, river path, pines, village houses, bridge, or boats**: read [`references/procedural-world.md`](references/procedural-world.md), then edit `src/terrain.ts` and `src/props.ts`.
- **2D-to-3D entry dive, flythrough spline, OrbitControls, or HUD sliders**: read [`references/camera-and-ui.md`](references/camera-and-ui.md), then edit `src/camera.ts` and `src/main.ts`.

### 4. Verify before delivery (mandatory)
1. Run `npm run build` in `<target-directory>` and verify zero TypeScript or Vite bundling errors.
2. Start the local dev server (`npm run dev`), open the page in a browser, and verify:
   - Zero console/WebGL shader compilation errors.
   - Distinct three-tier mineral pigment stratification (ochre base, malachite mid-slope, azurite peak) against warm silk fog.
   - Bridge, village terrace, boats, and pines sit cleanly on terrain/water without floating or z-fighting.
   - Both **Auto Flythrough** and **Free Orbit** modes plus live parameter sliders respond smoothly.
3. Deliver the exact run command (`npm run dev`), local URL, and a concise summary of customized parameters.
