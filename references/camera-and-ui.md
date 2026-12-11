# Camera Flythrough, 2D-to-3D Entry & HUD Reference

## 1. 2D Painting to 3D World Transition (`src/camera.ts`)

To evoke "stepping inside an ancient scroll", support an optional intro phase (`0..4.5s`):
- Overlay a procedural parchment scroll curtain (or user-supplied 2D painting image) that slowly zooms into the stone-terrace village focal area while cross-fading opacity (`1 → 0`) right as the 3D camera glides past the village terrace into the river valley.
- Expose a replay button in the HUD so users can re-experience the dive transition anytime.

## 2. Five-Stage Valley Spline (`CatmullRomCurve3`)

Define control points directly from `riverCenterX(z)` so the camera never clips into cliffs even when terrain seeds change:
1. **Village Overlook** (`z = +118, y = 16`): Framing the stone-terrace houses beside the bend.
2. **Low River Glide** (`z = +58, y = 6.2`): Skimming above jade water flanked by instanced pines.
3. **Boat Pass** (`z = +24, y = 4.8`): Sweeping past the first rowing boat toward the bridge.
4. **Bridge Arch Crossing** (`z = -8, y = 4.6`): Passing cleanly under/across the arched wooden bridge with the octagonal pavilion framed against azurite peaks.
5. **High Peak Panorama** (`z = -78 → -128, y = 26 → 44`): Rising smoothly over the ridge to survey the full winding river and misty peaks, looping gracefully.

Compute look-at targets slightly ahead along the same spline (`t + 0.045`) with subtle damped smoothing.

## 3. Minimalist Song-Style HUD (`index.html` + `src/main.ts`)

Keep controls unobtrusive in the top-right corner with frosted parchment styling:
- **Mode Toggle**: `自动巡航 (Auto Fly)` / `自由漫游 (OrbitControls)`.
- **Live Sliders**:
  - `山体海拔 (Peak Height)`: `24..58` (recomputes terrain mesh + updates prop heights live).
  - `石青浓度 (Azurite Pigment)`: `0.3..1.4` (updates `uAzuriteStrength` uniform instantaneously).
  - `绢本雾气 (Silk Fog)`: `0.002..0.011` (updates `uFogDensity` uniform instantaneously).
  - `巡航速度 (Flight Speed)`: `0.2x..2.0x`.
