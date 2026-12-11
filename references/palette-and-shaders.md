# Palette & GLSL Shaders Reference

## 1. Northern Song Mineral Pigment Palette

Classic *A Thousand Li of Rivers and Mountains* (王希孟《千里江山图》) avoids synthetic neon greens and specular plastic highlights. Keep colors grounded in earthy mineral pigments blended into warm aged silk:

| Layer | Pigment Name | Hex | Linear RGB (approx.) | Placement Rule |
|---|---|---|---|---|
| Sky & Distance Fog | 绢本米黄 (Aged Silk) | `#DDD0B0` | `(0.867, 0.816, 0.690)` | `scene.background` + `THREE.FogExp2` |
| Foothill / Shoreline | 赭石 (Ochre) | `#C49A5C` | `(0.769, 0.604, 0.361)` | Low elevation (`h < 0.25`) & exposed rock faces |
| Mid-Slope | 石绿 (Malachite) | `#4E9C74` | `(0.306, 0.612, 0.455)` | Mid elevation (`0.22..0.58`) |
| Peak & Steep Ridge | 石青 (Azurite) | `#2C7DA0` | `(0.173, 0.490, 0.627)` | High elevation (`h > 0.56`) + steep normal boost |
| Dark Ink Crevice | 焦墨皴纹 (Ink Cunfa) | `#2A3B3F` | `(0.165, 0.231, 0.247)` | Vertical procedural stroke noise & ambient occlusion |
| River Water | 碧玉江水 (Jade River) | `#A6C1B8` | `(0.651, 0.757, 0.722)` | Subtle animated ripples reflecting silk sky |

## 2. Mountain Shader Design (`src/shaders.ts`)

Key rules that make procedural geometry read as Chinese painting rather than a low-poly game:
- **Height + Slope Blending**: Compute normalized altitude `h = clamp(vWorldPos.y / uPeakHeight, 0.0, 1.0)` and steepness `slope = 1.0 - clamp(dot(N, vec3(0, 1, 0)), 0.0, 1.0)`. Mix ochre → malachite by `smoothstep(0.16, 0.52, h)`, then blend azurite using `smoothstep(0.50, 0.88, h + slope * 0.22) * uAzuriteStrength`.
- **Vertical Cunfa (披麻皴 / 斧劈皴)**: Sample anisotropic 2D value noise stretched vertically (`vec2(vWorldPos.x * 0.42, vWorldPos.y * 0.09)`) to paint subtle vertical ink rock striations along steep cliffs.
- **Matte Mineral Shading**: Use wrapped Lambert diffuse (`dot(N, L) * 0.38 + 0.62`) with zero hard Phong specular so mountains feel like mineral pigment absorbed into silk.
- **Integrated Silk Fog**: Apply exponential distance fog in the fragment shader (`1.0 - exp(-pow(dist * uFogDensity, 2.0))`) mixed toward `uSilkColor`, plus subtle paper grain noise.

## 3. Alternate Mood Presets (Fast Customization)

- **Autumn Maple (秋山红叶)**: Replace malachite with `#B5653B`, azurite with `#7A3528`, silk fog `#E3CEAE`.
- **Snow Scroll (雪景寒林)**: Replace ochre with `#C8C3B8`, malachite with `#94A5A8`, azurite with `#3D5A6C`, silk fog `#DDE2E4`.
- **Moonlit Ink (月夜水墨)**: Replace silk fog with `#1A2634`, ochre `#34424E`, malachite `#2B505E`, azurite `#478096`.
