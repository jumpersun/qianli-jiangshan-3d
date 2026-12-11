import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createValleyCameraTour } from './camera';
import { createWorldProps } from './props';
import { createJadeWaterMaterial, createQinglvMountainMaterial } from './shaders';
import {
  WATER_Y,
  WORLD_DEPTH,
  WORLD_WIDTH,
  buildTerrainGeometry,
  riverCenterX,
  updateTerrainGeometry,
} from './terrain';

const params = new URLSearchParams(location.search);
const fixedT = params.has('t') ? Number(params.get('t')) : null;
const hideHud = params.get('hud') === '0';

const app = document.getElementById('app')!;
const hud = document.getElementById('hud')!;
const curtain = document.getElementById('intro-curtain')!;

if (hideHud) {
  hud.style.display = 'none';
}

// 1. Renderer & Scene with Northern Song aged silk atmosphere
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
app.appendChild(renderer.domElement);

const silkColor = new THREE.Color('#ddd0b0');
const scene = new THREE.Scene();
scene.background = silkColor;
scene.fog = new THREE.FogExp2('#ddd0b0', 0.0052);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 650);

// Warm diffused studio lighting for props (pines, village, bridge, boats)
const hemiLight = new THREE.HemisphereLight('#f5ebd2', '#6c7c69', 1.15);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight('#fff2d4', 1.25);
sunLight.position.set(85, 130, 55);
scene.add(sunLight);

// 2. Procedural Mountains with Custom Blue-Green Mineral Shader
let peakScale = 42;
const terrainGeo = buildTerrainGeometry(peakScale);
const { material: mountainMat, uniforms: mountainUniforms } = createQinglvMountainMaterial(peakScale);
const terrainMesh = new THREE.Mesh(terrainGeo, mountainMat);
scene.add(terrainMesh);

// 3. Animated Jade River Plane
const waterGeo = new THREE.PlaneGeometry(WORLD_WIDTH, WORLD_DEPTH, 1, 1);
waterGeo.rotateX(-Math.PI / 2);
const { material: waterMat, uniforms: waterUniforms } = createJadeWaterMaterial();
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.position.y = WATER_Y;
scene.add(waterMesh);

// 4. Instanced Pines, Stone-Terrace Village, Wooden Arch Bridge & Rowing Boats
const propsHandle = createWorldProps(peakScale);
scene.add(propsHandle.group);

// 5. Camera Flythrough + OrbitControls
const tour = createValleyCameraTour();
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 8;
controls.maxDistance = 220;
controls.enabled = false;

let autoFly = true;
let flySpeed = 1.0;
let flyProgress = fixedT !== null && Number.isFinite(fixedT) ? fixedT : 0.02;

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
tour.evaluate(flyProgress, camPos, camLook);
camera.position.copy(camPos);
camera.lookAt(camLook);
controls.target.copy(camLook);

// Dismiss 2D scroll intro curtain smoothly (immediately if ?t= screenshot mode is active)
if (fixedT !== null) {
  curtain.style.display = 'none';
} else {
  setTimeout(() => curtain.classList.add('hidden'), 1400);
  setTimeout(() => { curtain.style.display = 'none'; }, 3400);
}

// 6. Live HUD Bindings
const btnFly = document.getElementById('btn-fly') as HTMLButtonElement;
const btnOrbit = document.getElementById('btn-orbit') as HTMLButtonElement;
const rangeHeight = document.getElementById('range-height') as HTMLInputElement;
const rangeAzurite = document.getElementById('range-azurite') as HTMLInputElement;
const rangeFog = document.getElementById('range-fog') as HTMLInputElement;
const rangeSpeed = document.getElementById('range-speed') as HTMLInputElement;
const valHeight = document.getElementById('val-height')!;
const valAzurite = document.getElementById('val-azurite')!;
const valFog = document.getElementById('val-fog')!;
const valSpeed = document.getElementById('val-speed')!;

function setMode(isFly: boolean): void {
  autoFly = isFly;
  controls.enabled = !isFly;
  btnFly.classList.toggle('active', isFly);
  btnOrbit.classList.toggle('active', !isFly);
  if (!isFly) {
    controls.target.copy(camLook);
    controls.update();
  }
}

btnFly.addEventListener('click', () => setMode(true));
btnOrbit.addEventListener('click', () => setMode(false));

rangeHeight.addEventListener('input', () => {
  peakScale = Number(rangeHeight.value);
  valHeight.textContent = String(peakScale);
  mountainUniforms.uPeakHeight.value = peakScale;
  updateTerrainGeometry(terrainGeo, peakScale);
  propsHandle.rebuildForHeight(peakScale);
});

rangeAzurite.addEventListener('input', () => {
  const v = Number(rangeAzurite.value);
  valAzurite.textContent = v.toFixed(2);
  mountainUniforms.uAzuriteStrength.value = v;
});

rangeFog.addEventListener('input', () => {
  const v = Number(rangeFog.value);
  valFog.textContent = v.toFixed(4);
  mountainUniforms.uFogDensity.value = v;
  waterUniforms.uFogDensity.value = v;
  (scene.fog as THREE.FogExp2).density = v;
});

rangeSpeed.addEventListener('input', () => {
  flySpeed = Number(rangeSpeed.value);
  valSpeed.textContent = `${flySpeed.toFixed(1)}x`;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 7. Render Loop
const clock = new THREE.Clock();
function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = fixedT !== null ? 4.0 : clock.elapsedTime;

  waterUniforms.uTime.value = elapsed;

  // Gentle rowing boat motion along river centerline
  for (const b of propsHandle.boats) {
    const z = b.baseZ - ((elapsed * b.speed * 0.45) % 14);
    b.group.position.set(
      riverCenterX(z) + b.offsetX,
      WATER_Y + 0.08 + Math.sin(elapsed * 1.8 + b.phase) * 0.06,
      z,
    );
    b.group.rotation.z = Math.sin(elapsed * 1.5 + b.phase) * 0.04;
    b.group.rotation.x = Math.cos(elapsed * 1.2 + b.phase) * 0.025;
  }

  if (autoFly) {
    if (fixedT === null) {
      flyProgress = (flyProgress + dt * 0.018 * flySpeed) % 1;
    }
    tour.evaluate(flyProgress, camPos, camLook);
    camera.position.lerp(camPos, fixedT !== null ? 1 : 0.08);
    camera.lookAt(camLook);
  } else {
    controls.update();
  }

  renderer.render(scene, camera);
}

animate();
(window as unknown as { READY?: boolean }).READY = true;
