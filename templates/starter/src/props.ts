import * as THREE from 'three';
import {
  BRIDGE_Z,
  VILLAGE_POS,
  WATER_Y,
  getTerrainHeight,
  riverCenterX,
  riverHalfWidth,
} from './terrain';

export interface AnimatedBoat {
  group: THREE.Group;
  baseZ: number;
  offsetX: number;
  phase: number;
  speed: number;
}

export interface WorldPropsHandle {
  group: THREE.Group;
  boats: AnimatedBoat[];
  rebuildForHeight: (peakScale: number) => void;
}

// Deterministic pseudo-random generator for reproducible scenic layout
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHouse(w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshLambertMaterial({ color: '#e6dec9' });
  const timberMat = new THREE.MeshLambertMaterial({ color: '#4d3a2a' });
  const roofMat = new THREE.MeshLambertMaterial({ color: '#39464a' });

  // White plaster walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  g.add(body);

  // Corner timber pillars
  const pillarGeo = new THREE.BoxGeometry(0.22, h + 0.1, 0.22);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, timberMat);
      p.position.set(sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08));
      g.add(p);
    }
  }

  // Dark wooden door & lattice window
  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h * 0.62, 0.14), timberMat);
  door.position.set(0, h * 0.31, d / 2 + 0.04);
  g.add(door);

  // Pitched Song tiled roof (two sloping planes + ridge beam)
  const roofOverhangW = w + 1.1;
  const roofSpan = d * 0.64 + 0.7;
  const slopeGeo = new THREE.BoxGeometry(roofOverhangW, 0.18, roofSpan);
  const frontRoof = new THREE.Mesh(slopeGeo, roofMat);
  frontRoof.position.set(0, h + 0.58, d * 0.26);
  frontRoof.rotation.x = 0.44;
  g.add(frontRoof);

  const backRoof = new THREE.Mesh(slopeGeo, roofMat);
  backRoof.position.set(0, h + 0.58, -d * 0.26);
  backRoof.rotation.x = -0.44;
  g.add(backRoof);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(roofOverhangW + 0.25, 0.22, 0.24), roofMat);
  ridge.position.set(0, h + 1.12, 0);
  g.add(ridge);

  return g;
}

function buildStoneTerraceVillage(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: '#9c9683' });
  const stoneDark = new THREE.MeshLambertMaterial({ color: '#7e7969' });

  // Multi-tier stone terrace foundation
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 12.2, 3.6, 12), stoneMat);
  base1.position.y = 1.8;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.4, 1.0, 12), stoneDark);
  base2.position.y = 3.9;
  g.add(base2);

  // Stone steps descending toward the river bank
  for (let i = 0; i < 6; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.9), stoneDark);
    step.position.set(-8.6 - i * 0.65, 3.8 - i * 0.55, 1.2);
    step.rotation.y = 0.18;
    g.add(step);
  }

  // Three lakeside Song cottages
  const mainHall = buildHouse(6.2, 3.1, 4.2);
  mainHall.position.set(0.6, 4.35, -1.2);
  mainHall.rotation.y = -0.32;
  g.add(mainHall);

  const sideLeft = buildHouse(4.2, 2.6, 3.4);
  sideLeft.position.set(-4.6, 4.35, 2.2);
  sideLeft.rotation.y = -0.58;
  g.add(sideLeft);

  const sideRight = buildHouse(3.8, 2.7, 3.2);
  sideRight.position.set(5.4, 4.35, 2.5);
  sideRight.rotation.y = 0.22;
  g.add(sideRight);

  g.position.set(VILLAGE_POS.x, 0.1, VILLAGE_POS.z);
  return g;
}

function buildArchedBridge(): THREE.Group {
  const g = new THREE.Group();
  const cx = riverCenterX(BRIDGE_Z);
  const halfSpan = riverHalfWidth(BRIDGE_Z) + 4.8;
  const fullSpan = halfSpan * 2;

  const woodMat = new THREE.MeshLambertMaterial({ color: '#7a5c3e' });
  const darkWood = new THREE.MeshLambertMaterial({ color: '#4d3824' });
  const roofMat = new THREE.MeshLambertMaterial({ color: '#3b4c4e' });

  const archY = (u: number) => 2.2 + 3.4 * (1 - u * u);
  const segs = 22;

  // Parabolic wooden deck planks & side railings
  for (let i = 0; i < segs; i++) {
    const u0 = -1 + (2 * i) / segs;
    const u1 = -1 + (2 * (i + 1)) / segs;
    const um = (u0 + u1) * 0.5;
    const x0 = u0 * halfSpan;
    const x1 = u1 * halfSpan;
    const y0 = archY(u0);
    const y1 = archY(u1);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.26, 3.2), woodMat);
    plank.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
    plank.rotation.z = angle;
    g.add(plank);

    // Left & right handrail bars + posts
    for (const sz of [-1.46, 1.46]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.11, 0.11), darkWood);
      rail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 1.02, sz);
      rail.rotation.z = angle;
      g.add(rail);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 0.14), darkWood);
      post.position.set(um * halfSpan, archY(um) + 0.56, sz);
      g.add(post);
    }
  }

  // Timber piers extending deep below WATER_Y
  for (const u of [-0.68, -0.34, 0.34, 0.68]) {
    const px = u * halfSpan;
    const py = archY(u);
    const pierH = py + 3.5;
    for (const sz of [-1.25, 1.25]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, pierH, 8), darkWood);
      pier.position.set(px, py - pierH / 2, sz);
      g.add(pier);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 3.0), darkWood);
    crossBeam.position.set(px, py - 0.5, 0);
    g.add(crossBeam);
  }

  // Iconic centered octagonal pavilion on the bridge crest
  const pav = new THREE.Group();
  const crestY = archY(0) + 0.12;
  pav.position.set(fullSpan * 0.08, crestY, 0);

  const pavR = 2.05;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.1, 8), darkWood);
    col.position.set(Math.cos(a) * pavR, 1.55, Math.sin(a) * pavR);
    pav.add(col);
  }
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.25, 8), roofMat);
  lowerRoof.position.y = 3.55;
  pav.add(lowerRoof);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.15, 8), roofMat);
  upperRoof.position.y = 4.45;
  pav.add(upperRoof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), woodMat);
  finial.position.y = 5.1;
  pav.add(finial);

  g.add(pav);
  g.position.set(cx, 0, BRIDGE_Z);
  return g;
}

function buildRowingBoat(): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshLambertMaterial({ color: '#6e4e32' });
  const canopyMat = new THREE.MeshLambertMaterial({ color: '#9c8662' });

  // Tapered curved wooden hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 4.4), hullMat);
  hull.position.y = 0.12;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.25, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.22, 2.72);
  g.add(bow);

  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 4), hullMat);
  stern.rotation.x = -Math.PI / 2;
  stern.rotation.y = Math.PI / 4;
  stern.position.set(0, 0.22, -2.68);
  g.add(stern);

  // Arched bamboo canopy (乌篷)
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.9, 10, 1, false, 0, Math.PI),
    canopyMat,
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.34, -0.15);
  g.add(canopy);

  // Wooden oar
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.8, 6), hullMat);
  oar.rotation.z = 1.18;
  oar.rotation.y = 0.35;
  oar.position.set(0.85, 0.28, -1.0);
  g.add(oar);

  return g;
}

function buildSilkClouds(): THREE.Group {
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#ebe2cc',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const rand = mulberry32(2026);
  for (let i = 0; i < 18; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
    puff.scale.set(16 + rand() * 24, 2.2 + rand() * 2.4, 9 + rand() * 14);
    puff.position.set((rand() - 0.5) * 320, 48 + rand() * 26, (rand() - 0.5) * 360);
    g.add(puff);
  }
  return g;
}

export function createWorldProps(initialPeakScale = 42): WorldPropsHandle {
  const group = new THREE.Group();

  // 1. Stone-terrace village & arched bridge
  const village = buildStoneTerraceVillage();
  group.add(village);
  const bridge = buildArchedBridge();
  group.add(bridge);
  group.add(buildSilkClouds());

  // 2. Animated rowing boats along the river centerline
  const boatConfigs = [
    { z: 36, offsetX: -2.2, phase: 0.4, speed: 0.9 },
    { z: 14, offsetX: 2.5, phase: 1.8, speed: 0.7 },
    { z: -38, offsetX: -1.6, phase: 3.1, speed: 1.1 },
    { z: -72, offsetX: 2.0, phase: 4.5, speed: 0.8 },
  ];
  const boats: AnimatedBoat[] = boatConfigs.map((cfg) => {
    const b = buildRowingBoat();
    b.position.set(riverCenterX(cfg.z) + cfg.offsetX, WATER_Y + 0.06, cfg.z);
    group.add(b);
    return { group: b, baseZ: cfg.z, offsetX: cfg.offsetX, phase: cfg.phase, speed: cfg.speed };
  });

  // 3. Instanced Chinese Pines (900 trees in 4 GPU instanced draws!)
  const MAX_TREES = 900;
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.24, 3.2, 6);
  trunkGeo.translate(0, 1.6, 0);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#584431' });

  const foliageGeo = new THREE.CylinderGeometry(0.4, 1.85, 0.78, 7);
  const foliageDark = new THREE.MeshLambertMaterial({ color: '#395c44' });
  const foliageMid = new THREE.MeshLambertMaterial({ color: '#4c7352' });
  const foliageTop = new THREE.MeshLambertMaterial({ color: '#5b8257' });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_TREES);
  const tier1 = new THREE.InstancedMesh(foliageGeo, foliageDark, MAX_TREES);
  const tier2 = new THREE.InstancedMesh(foliageGeo, foliageMid, MAX_TREES);
  const tier3 = new THREE.InstancedMesh(foliageGeo, foliageTop, MAX_TREES);
  group.add(trunks, tier1, tier2, tier3);

  // Pre-sample deterministic (x, z, scale, rot) slots so live height slider updates stay stable!
  const rand = mulberry32(1113);
  const slots: Array<{ x: number; z: number; baseScale: number; rot: number; lean: number }> = [];
  let attempts = 0;
  while (slots.length < MAX_TREES && attempts < MAX_TREES * 12) {
    attempts++;
    const x = (rand() - 0.5) * 330;
    const z = (rand() - 0.5) * 380;
    const distRiver = Math.abs(x - riverCenterX(z));
    if (distRiver < riverHalfWidth(z) + 2.4) continue;
    if (Math.hypot(x - VILLAGE_POS.x, z - VILLAGE_POS.z) < VILLAGE_POS.radius + 2.5) continue;
    if (Math.abs(z - BRIDGE_Z) < 7 && distRiver < riverHalfWidth(z) + 9) continue;
    slots.push({
      x,
      z,
      baseScale: 0.72 + rand() * 0.72,
      rot: rand() * Math.PI * 2,
      lean: (rand() - 0.5) * 0.14,
    });
  }

  const dummy = new THREE.Object3D();

  function rebuildForHeight(peakScale: number): void {
    let placed = 0;
    for (const s of slots) {
      const y = getTerrainHeight(s.x, s.z, peakScale);
      if (y < 1.2 || y > peakScale * 0.84) continue;
      const hNorm = Math.min(1, y / Math.max(10, peakScale));
      const sc = s.baseScale * (1.12 - hNorm * 0.36);

      // Trunk
      dummy.position.set(s.x, y - 0.25, s.z);
      dummy.rotation.set(s.lean, s.rot, s.lean * 0.6);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);

      // Three layered Chinese pine foliage plates
      dummy.position.set(s.x + s.lean * 1.4, y + 2.5 * sc, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.set(sc * 1.25, sc * 0.85, sc * 1.15);
      dummy.updateMatrix();
      tier1.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(s.x + s.lean * 1.9, y + 3.45 * sc, s.z);
      dummy.rotation.set(0, s.rot + 0.9, 0);
      dummy.scale.set(sc * 0.98, sc * 0.8, sc * 0.92);
      dummy.updateMatrix();
      tier2.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(s.x + s.lean * 2.2, y + 4.25 * sc, s.z);
      dummy.rotation.set(0, s.rot + 1.8, 0);
      dummy.scale.set(sc * 0.68, sc * 0.7, sc * 0.68);
      dummy.updateMatrix();
      tier3.setMatrixAt(placed, dummy.matrix);

      placed++;
    }
    trunks.count = tier1.count = tier2.count = tier3.count = placed;
    trunks.instanceMatrix.needsUpdate = true;
    tier1.instanceMatrix.needsUpdate = true;
    tier2.instanceMatrix.needsUpdate = true;
    tier3.instanceMatrix.needsUpdate = true;
  }

  rebuildForHeight(initialPeakScale);
  return { group, boats, rebuildForHeight };
}
