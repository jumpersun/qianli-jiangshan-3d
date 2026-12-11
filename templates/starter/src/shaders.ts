import * as THREE from 'three';

export interface MountainUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uPeakHeight: THREE.IUniform<number>;
  uAzuriteStrength: THREE.IUniform<number>;
  uFogDensity: THREE.IUniform<number>;
  uSilkColor: THREE.IUniform<THREE.Color>;
  uLightDir: THREE.IUniform<THREE.Vector3>;
}

export function createQinglvMountainMaterial(peakHeight = 42): {
  material: THREE.ShaderMaterial;
  uniforms: MountainUniforms;
} {
  const uniforms: MountainUniforms = {
    uPeakHeight: { value: peakHeight },
    uAzuriteStrength: { value: 1.0 },
    uFogDensity: { value: 0.0052 },
    uSilkColor: { value: new THREE.Color('#ddd0b0') },
    uLightDir: { value: new THREE.Vector3(0.55, 0.82, 0.36).normalize() },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldPos;
    varying vec3 vNormal;

    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPosition.xyz;
      vNormal = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uPeakHeight;
    uniform float uAzuriteStrength;
    uniform float uFogDensity;
    uniform vec3 uSilkColor;
    uniform vec3 uLightDir;

    varying vec3 vWorldPos;
    varying vec3 vNormal;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p *= 2.05;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 N = normalize(vNormal);
      float h = clamp(vWorldPos.y / max(10.0, uPeakHeight), 0.0, 1.0);
      float slope = 1.0 - clamp(dot(N, vec3(0.0, 1.0, 0.0)), 0.0, 1.0);

      // Authentic Northern Song mineral pigment palette
      vec3 shoreSand = vec3(0.795, 0.675, 0.455); // Warm river bank
      vec3 ochre     = vec3(0.745, 0.575, 0.345); // 赭石 #BE9258
      vec3 malachite = vec3(0.285, 0.565, 0.425); // 石绿 #48906C
      vec3 azurite   = vec3(0.155, 0.465, 0.615); // 石青 #27769D
      vec3 inkCunfa  = vec3(0.165, 0.225, 0.245); // 焦墨皴纹

      // Anisotropic vertical brushstroke noise (披麻皴 / 斧劈皴)
      float cunfa = fbm(vec2(vWorldPos.x * 0.36 + vWorldPos.z * 0.22, vWorldPos.y * 0.085));
      float fineCunfa = fbm(vec2(vWorldPos.x * 0.95, vWorldPos.y * 0.22 + vWorldPos.z * 0.35));
      float microGrain = vnoise(vWorldPos.xz * 1.35);
      float heightJitter = (cunfa - 0.5) * 0.16;

      // Stratified altitude coloring: shoreline -> ochre -> malachite -> azurite
      vec3 col = mix(shoreSand, ochre, smoothstep(0.02, 0.12, h));
      col = mix(col, malachite, smoothstep(0.14, 0.44, h + heightJitter));
      float azMask = smoothstep(0.42, 0.78, h + slope * 0.28 + heightJitter) * clamp(uAzuriteStrength, 0.0, 1.5);
      col = mix(col, azurite, clamp(azMask, 0.0, 0.96));

      // Steep rocky cliff ochre/ink striations
      float cliffMask = smoothstep(0.36, 0.74, slope);
      col = mix(col, ochre * 0.84, cliffMask * (1.0 - h) * 0.52);
      float strokeDark = (smoothstep(0.50, 0.76, cunfa) * 0.65 + smoothstep(0.56, 0.80, fineCunfa) * 0.35) * (0.28 + 0.38 * slope);
      col = mix(col, inkCunfa, clamp(strokeDark, 0.0, 0.62));

      // Matte wrapped Lambert lighting (no plastic specular)
      float diff = dot(N, uLightDir) * 0.34 + 0.68;
      // Subtle top ridge mineral glow
      float ridgeRim = pow(1.0 - clamp(dot(N, normalize(cameraPosition - vWorldPos)), 0.0, 1.0), 2.5);
      col = col * diff + vec3(0.10, 0.18, 0.20) * ridgeRim * h * 0.35;

      // Subtle silk paper texture
      col *= (0.96 + microGrain * 0.08);

      // Exponential warm silk atmospheric fog
      float dist = length(cameraPosition - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
      // Soft mist hugging river valleys at low elevation
      float valleyMist = (1.0 - smoothstep(0.0, 0.24, h)) * smoothstep(26.0, 120.0, dist) * 0.35;
      col = mix(col, uSilkColor, clamp(fogFactor + valleyMist, 0.0, 0.96));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
  });

  return { material, uniforms };
}

export function createJadeWaterMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: THREE.IUniform<number>;
    uFogDensity: THREE.IUniform<number>;
    uSilkColor: THREE.IUniform<THREE.Color>;
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uFogDensity: { value: 0.0052 },
    uSilkColor: { value: new THREE.Color('#ddd0b0') },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uFogDensity;
    uniform vec3 uSilkColor;
    varying vec3 vWorldPos;

    float wave(vec2 p) {
      return sin(p.x * 0.55 + uTime * 0.85) * 0.5 +
             sin(p.y * 0.38 - uTime * 0.62 + p.x * 0.15) * 0.5;
    }

    void main() {
      // Fine Song-scroll horizontal water ripples (no round polka-dot highlights)
      float flow1 = sin(vWorldPos.z * 1.35 + sin(vWorldPos.x * 0.28) * 1.8 - uTime * 1.05);
      float flow2 = sin(vWorldPos.z * 2.65 - cos(vWorldPos.x * 0.42) * 1.4 + uTime * 0.72);
      float ripple = (flow1 * 0.62 + flow2 * 0.38) * 0.5 + 0.5;

      vec3 deepJade  = vec3(0.575, 0.710, 0.675);
      vec3 lightJade = vec3(0.705, 0.810, 0.770);
      vec3 col = mix(deepJade, lightJade, smoothstep(0.25, 0.85, ripple) * 0.52);

      // Thin silk brush shimmer lines across water
      float lineSheen = smoothstep(0.86, 0.98, ripple) * 0.10;
      col += vec3(0.95, 0.92, 0.84) * lineSheen;

      float dist = length(cameraPosition - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
      col = mix(col, uSilkColor, clamp(fogFactor, 0.0, 0.95));

      gl_FragColor = vec4(col, 0.92);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
  });

  return { material, uniforms };
}
