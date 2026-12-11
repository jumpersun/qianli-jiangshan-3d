import * as THREE from 'three';
import { BRIDGE_Z, VILLAGE_POS, riverCenterX } from './terrain';

export interface CameraTour {
  curve: THREE.CatmullRomCurve3;
  evaluate: (progress: number, outPos: THREE.Vector3, outLook: THREE.Vector3) => void;
}

/**
 * Five-stage spline flythrough following the S-curved river valley:
 * 1) Village terrace overlook -> 2) Low pine-lined river glide -> 3) Rowing boats ->
 * 4) Arched wooden bridge + pavilion crossing -> 5) High azurite peak panorama.
 */
export function createValleyCameraTour(): CameraTour {
  const waypoints = [
    new THREE.Vector3(VILLAGE_POS.x - 16, 13.5, 114),
    new THREE.Vector3(riverCenterX(82) - 4, 9.2, 82),
    new THREE.Vector3(riverCenterX(46) + 2, 6.2, 46),
    new THREE.Vector3(riverCenterX(18) - 2, 5.2, 18),
    new THREE.Vector3(riverCenterX(BRIDGE_Z) - 1, 7.6, BRIDGE_Z + 12),
    new THREE.Vector3(riverCenterX(BRIDGE_Z - 18) + 2, 6.4, BRIDGE_Z - 18),
    new THREE.Vector3(riverCenterX(-58) - 5, 14.5, -58),
    new THREE.Vector3(riverCenterX(-102) + 8, 28.0, -102),
    new THREE.Vector3(riverCenterX(-136) - 6, 36.0, -136),
  ];

  const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.45);

  function evaluate(progress: number, outPos: THREE.Vector3, outLook: THREE.Vector3): void {
    // Ping-pong smoothly or loop forward cleanly
    const t = ((progress % 1) + 1) % 1;
    const lookT = Math.min(0.999, t + 0.055);
    curve.getPointAt(t, outPos);
    curve.getPointAt(lookT, outLook);
    outLook.y -= 1.2;
  }

  return { curve, evaluate };
}
