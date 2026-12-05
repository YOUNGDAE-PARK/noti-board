import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BUILDING_INFO } from '../data/campusData.js';

function createGradientEnvTexture(pmrem, stops) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of stops) {
    g.addColorStop(offset, color);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.colorSpace = THREE.SRGBColorSpace;
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  const rt = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  return rt.texture;
}

const SUNSET_ENV_STOPS = [
  [0.0, '#1e1b4b'],
  [0.28, '#581c87'],
  [0.46, '#be185d'],
  [0.54, '#f97316'],
  [0.62, '#fbbf24'],
  [0.66, '#3b1d14'],
  [1.0, '#1c1917'],
];

const NIGHT_ENV_STOPS = [
  [0.0, '#0b1026'],
  [0.32, '#1e1b4b'],
  [0.5, '#3b1f47'],
  [0.58, '#7c2d12'],
  [0.64, '#1e1b2e'],
  [1.0, '#0f172a'],
];

const TIME_MODE_PRESETS = {
  day: {
    skyArgs: [48, 145, 2.4, 1.15, 0.004, 0.8],
    bgHex: 0x9ec5e8,
    fogHex: 0x9ec5e8,
    fogNear: 155,
    fogFar: 400,
    envKey: 'day',
    envIntensity: 0.4,
    exposure: 1.0,
    sunColor: 0xfffbeb,
    sunIntensity: 1.65,
    sunPos: [55, 85, 50],
    hemiSky: 0xeef6ff,
    hemiGround: 0x4b5563,
    hemiIntensity: 0.75,
    warmLightsVisible: false,
    bloom: null,
    winEmissiveHex: 0x000000,
    winCurtainIntensity: 0,
    winDefaultIntensity: 0,
  },
  sunset: {
    skyArgs: [2.4, -68, 10.5, 3.3, 0.012, 0.88],
    bgHex: 0x3b1f47,
    fogHex: 0x7c4559,
    fogNear: 165,
    fogFar: 440,
    envKey: 'sunset',
    envIntensity: 0.68,
    exposure: 1.08,
    sunColor: 0xff7a2f,
    sunIntensity: 2.85,
    sunPos: [-88, 19, 32],
    hemiSky: 0x9f7aea,
    hemiGround: 0x451a03,
    hemiIntensity: 0.72,
    warmLightsVisible: true,
    bloom: { strength: 0.24, radius: 0.42, threshold: 0.82 },
    winEmissiveHex: 0xffb35c,
    winCurtainIntensity: 0.36,
    winDefaultIntensity: 0.92,
  },
  night: {
    skyArgs: [-1.2, -68, 9.0, 2.8, 0.01, 0.85],
    bgHex: 0x181633,
    fogHex: 0x2d2442,
    fogNear: 160,
    fogFar: 430,
    envKey: 'night',
    envIntensity: 0.34,
    exposure: 0.96,
    sunColor: 0x818cf8,
    sunIntensity: 0.85,
    sunPos: [-88, 16, 32],
    hemiSky: 0x6366f1,
    hemiGround: 0x1e1b2e,
    hemiIntensity: 0.48,
    warmLightsVisible: true,
    bloom: { strength: 0.32, radius: 0.34, threshold: 0.84 },
    winEmissiveHex: 0xe0f2fe,
    winCurtainIntensity: 0.9,
    winDefaultIntensity: 1.85,
  },
};

export function createSceneRig(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ec5e8);
  const outdoorFog = new THREE.Fog(0x9ec5e8, 145, 360);
  scene.fog = outdoorFog;

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 1200);
  camera.position.set(...BUILDING_INFO.overview.camPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const sky = new Sky();
  sky.scale.setScalar(900);
  scene.add(sky);

  function updateSkyShader(elevationDeg, azimuthDeg, turbidity, rayleigh, mieCoeff, mieG) {
    const u = sky.material.uniforms;
    u.turbidity.value = turbidity;
    u.rayleigh.value = rayleigh;
    u.mieCoefficient.value = mieCoeff;
    u.mieDirectionalG.value = mieG;
    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    const sunVec = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    u.sunPosition.value.copy(sunVec);
    return sunVec;
  }

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envTextures = {
    day: pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture,
    sunset: createGradientEnvTexture(pmremGenerator, SUNSET_ENV_STOPS),
    night: createGradientEnvTexture(pmremGenerator, NIGHT_ENV_STOPS),
  };

  updateSkyShader(...TIME_MODE_PRESETS.day.skyArgs);
  scene.environment = envTextures.day;
  scene.environmentIntensity = 0.4;

  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
  );
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.12,
    0.4,
    0.92
  );
  bloomPass.enabled = false;
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 12;
  controls.maxDistance = 210;
  controls.target.set(...BUILDING_INFO.overview.target);

  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x4b5563, 0.75);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
  sunLight.position.set(55, 85, 50);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  sunLight.shadow.camera.left = -95;
  sunLight.shadow.camera.right = 95;
  sunLight.shadow.camera.top = 95;
  sunLight.shadow.camera.bottom = -95;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const campusWarmLights = new THREE.Group();
  campusWarmLights.visible = false;
  [
    [-34, 11.5, -21, 220, 34],
    [-8, 10.5, -6, 180, 30],
    [-28, 7.5, 18, 160, 30],
    [-28, 6.0, 34, 150, 26],
    [44, 10.5, -18, 140, 26],
  ].forEach(([lx, ly, lz, candela, dist]) => {
    const pl = new THREE.PointLight(0xff9e44, candela, dist, 2);
    pl.position.set(lx, ly, lz);
    campusWarmLights.add(pl);
  });
  scene.add(campusWarmLights);

  function applyTimeMode(mode, { isIndoor = false, windowMaterials = [] } = {}) {
    if (isIndoor) {
      sky.visible = false;
      return;
    }

    const p = TIME_MODE_PRESETS[mode] || TIME_MODE_PRESETS.night;
    scene.fog = outdoorFog;
    sky.visible = true;
    updateSkyShader(...p.skyArgs);
    scene.background = new THREE.Color(p.bgHex);
    scene.fog.color.setHex(p.fogHex);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;
    scene.environment = envTextures[p.envKey];
    scene.environmentIntensity = p.envIntensity;
    renderer.toneMappingExposure = p.exposure;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    campusWarmLights.visible = p.warmLightsVisible;

    if (p.bloom) {
      bloomPass.enabled = true;
      bloomPass.strength = p.bloom.strength;
      bloomPass.radius = p.bloom.radius;
      bloomPass.threshold = p.bloom.threshold;
    } else {
      bloomPass.enabled = false;
    }

    windowMaterials.forEach((m) => {
      m.emissive.setHex(p.winEmissiveHex);
      m.emissiveIntensity = m.userData.isCurtain ? p.winCurtainIntensity : p.winDefaultIntensity;
    });
  }

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  });

  return {
    scene,
    camera,
    renderer,
    composer,
    bloomPass,
    controls,
    sky,
    applyTimeMode,
  };
}
