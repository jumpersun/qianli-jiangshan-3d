# Procedural World & Props Reference

## 1. Terrain & River Valley Formula (`src/terrain.ts`)

Every prop (pines, stone terrace, bridge piers, boats) must query the **same deterministic height function** `getTerrainHeight(x, z, peakScale)` so nothing floats or clips:

1. **S-Curve River Centerline**: `riverCenterX(z) = sin(z * 0.032) * 26 + sin(z * 0.075) * 8`.
2. **River Distance**: `d = abs(x - riverCenterX(z))`.
3. **Valley Carving Mask**: `valley = smoothstep(7.5, 34.0, d)`.
   - Inside `d < 7.5`: terrain drops to `-3.5` (submerged river bed below `WATER_Y = 0`).
   - Beyond `d > 34`: full mountain height from 5-octave FBM noise + ridged multifractal peaks (`pow(1.0 - abs(n), 2.2)`).
4. **Vertex Grid**: `PlaneGeometry(360, 420, 220, 240)` rotated `-PI/2` on X; compute vertex normals after height displacement so slope-based azurite shading is crisp.

## 2. Instanced Pines (`src/props.ts`)

- Build a single low-poly Chinese pine prototype (curved tapered brown trunk + 3 stacked flattened dark-pine foliage discs in `#3F6346` / `#527750`).
- Use two `THREE.InstancedMesh` draws (trunks + canopy tiers) for **800–1200 trees** in 2 draw calls total.
- **Placement filter**:
  - `y = getTerrainHeight(x, z)` must be inside `[1.6, peakScale * 0.78]`.
  - Distance from river center `d > 11.5` (no trees in water) and outside village/bridge exclusion radii.
  - Scale slightly smaller near peaks (`lerp(1.15, 0.65, hNorm)`) to enhance atmospheric scale.

## 3. Architectural Landmarks

- **Stone-Terrace Village (临水石台村舍)**: Placed on a flattened river bend (`z ≈ 78`). Layered ashlar stone foundation + stone steps descending to the bank + 3 traditional white-wall (`#E9E1CE`), dark timber-beam (`#4A3828`), curved blue-grey tile-roof (`#3A464B`) pavilions.
- **Arched Wooden Bridge with Octagonal Pavilion (带亭木拱桥)**: Spans cleanly across `riverCenterX(zBridge)` at `zBridge ≈ -8`. Parabolic arch deck (`y = 2.6 + 3.2 * (1 - u^2)`), timber piers extending below `WATER_Y`, side railings, and a centered octagonal resting pavilion with upturned eaves.
- **Rowing Boats (乌篷小船)**: 3–4 curved wooden hulls with bamboo-canopy arches placed along `riverCenterX(z)` at `WATER_Y + 0.12`, gently bobbing and pitching with `sin(t)` in the animation loop.
