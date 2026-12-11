import * as THREE from 'three';

export const WATER_Y = 0;
export const WORLD_WIDTH = 380;
export const WORLD_DEPTH = 440;
export const SEG_X = 220;
export const SEG_Z = 240;

// Deterministic hash & smooth 2D value noise (zero external dependencies)
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2D(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.48;
  }
  return value;
}

export function ridgedFbm(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise2D(x * freq, z * freq) * 2.0 - 1.0);
    value += amp * n * n;
    freq *= 2.08;
    amp *= 0.46;
  }
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** S-curved winding river centerline x(z) */
export function riverCenterX(z: number): number {
  return Math.sin(z * 0.026) * 28 + Math.sin(z * 0.062 + 0.8) * 9;
}

/** Half-width of the river channel at z */
export function riverHalfWidth(z: number): number {
  return 10.5 + Math.sin(z * 0.045) * 2.4;
}

/** Village terrace flat pad coordinates on the right bank of the southern river bend */
export const VILLAGE_POS = { x: riverCenterX(74) + 17.5, z: 74, radius: 13 };
/** Wooden arch bridge Z location */
export const BRIDGE_Z = -8;

/**
 * Single source of truth for world height at (x, z).
 * Used identically by terrain mesh, instanced pines, village terrace, and bridge piers.
 */
export function getTerrainHeight(x: number, z: number, peakScale = 42): number {
  const rc = riverCenterX(z);
  const hw = riverHalfWidth(z);
  const distRiver = Math.abs(x - rc);

  // Carve smooth riverbed below WATER_Y and gently sloping ochre shoreline
  const valleyMask = smoothstep(hw - 1.5, hw + 28, distRiver);
  const bankRise = smoothstep(hw - 2.0, hw + 6.5, distRiver);

  // Multi-scale Song mountain relief: broad hills + sharp ridged peaks
  const broad = fbm(x * 0.015 + 4.2, z * 0.015 - 1.7, 5);
  const ridges = ridgedFbm(x * 0.022 - 2.1, z * 0.022 + 3.4, 4);
  const detail = fbm(x * 0.075, z * 0.075, 3) * 0.14;

  // Dramatic tall flanking cliffs near the bridge & distant background peaks
  const sideBoost = 0.65 + 0.55 * smoothstep(24, 95, distRiver);
  const mountainH = (broad * 0.42 + ridges * 0.72 + detail) * peakScale * sideBoost;

  let h = -3.4 * (1 - bankRise) + 1.4 * bankRise + mountainH * valleyMask;

  // Flatten a clean stone-terrace shelf for the lakeside village
  const dv = Math.hypot(x - VILLAGE_POS.x, z - VILLAGE_POS.z);
  if (dv < VILLAGE_POS.radius + 8) {
    const pad = 1 - smoothstep(VILLAGE_POS.radius * 0.55, VILLAGE_POS.radius + 7, dv);
    h = h * (1 - pad) + 3.4 * pad;
  }

  return h;
}

export function buildTerrainGeometry(peakScale = 42): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH, SEG_X, SEG_Z);
  geo.rotateX(-Math.PI / 2);
  updateTerrainGeometry(geo, peakScale);
  return geo;
}

export function updateTerrainGeometry(geo: THREE.BufferGeometry, peakScale: number): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z, peakScale));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}
