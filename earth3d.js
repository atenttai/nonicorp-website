/* ==========================================================================
   NONICORP — Real-Time 3D Interactive Earth (Three.js + GLSL Atmosphere)
   Features: High-res night city lights, Fresnel cosmic rim, Cyprus beacon,
   decentralized orbital P2P arcs with live data packets, drag-to-orbit.
   ========================================================================== */

import * as THREE from 'three';

const stage = document.getElementById('globeStage');
const canvas = document.getElementById('earthCanvas');

if (!stage || !canvas) {
  throw new Error('3D Earth canvas missing');
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  stage.classList.add('no-webgl');
  throw err;
}

const dpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

function getBaseCameraZ() {
  const aspect = window.innerWidth / window.innerHeight;
  if (aspect < 0.72) return 6.2; // portrait mobile
  if (aspect < 1.0) return 5.4;
  return 4.85; // cinematic desktop framing
}

let targetCameraZ = getBaseCameraZ();
camera.position.set(0, 0.25, targetCameraZ);

// Root group for the Earth + atmosphere + Cyprus beacon + P2P arcs
const globeGroup = new THREE.Group();
scene.add(globeGroup);

const EARTH_RADIUS = 1.5;

// Convert geographic lat/lon (degrees) to Three.js SphereGeometry coordinates
// matching equirectangular texture UV mapping.
function latLonToVec3(lat, lon, radius = EARTH_RADIUS) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

// Compute initial Y rotation so Europe / Mediterranean / Cyprus face camera
const CYPRUS_LAT = 35.1264;
const CYPRUS_LON = 33.4299;
const cyprusBase = latLonToVec3(CYPRUS_LAT, CYPRUS_LON, 1);
const initialYaw = -Math.atan2(cyprusBase.x, cyprusBase.z) + 0.22; // Slight Atlantic shift
const initialPitch = 0.24;

let rotY = initialYaw;
let rotX = initialPitch;
let targetRotY = rotY;
let targetRotX = rotX;
let isDragging = false;
let prevPointer = { x: 0, y: 0 };
let autoRotateSpeed = 0.00055;
let panelOpen = false;

globeGroup.rotation.order = 'XYZ';
globeGroup.rotation.set(rotX, rotY, 0);

// ---------------------------------------------------------------------------
// Lighting (subtle cosmic violet key + warm backlight rim)
// ---------------------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x8866cc, 0.72);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xdccaff, 1.35);
keyLight.position.set(-4, 3, 5);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7c5cff, 0.85);
rimLight.position.set(5, -2, -4);
scene.add(rimLight);

// ---------------------------------------------------------------------------
// High-Res 3D Earth Sphere (night city lights + subtle topology bump)
// ---------------------------------------------------------------------------
const textureLoader = new THREE.TextureLoader();
const nightMap = textureLoader.load('assets/earth-night-map.jpg', (tex) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
});
const bumpMap = textureLoader.load('assets/earth-bump-map.png', (tex) => {
  tex.anisotropy = 4;
});

const earthMaterial = new THREE.MeshPhongMaterial({
  map: nightMap,
  emissive: new THREE.Color(0xffe1aa),
  emissiveMap: nightMap,
  emissiveIntensity: 0.78,
  bumpMap,
  bumpScale: 0.028,
  color: new THREE.Color(0x3a2a75),
  specular: new THREE.Color(0x5d47a8),
  shininess: 18,
});

const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 96, 96);
const earthMesh = new THREE.Mesh(earthGeo, earthMaterial);
globeGroup.add(earthMesh);

// ---------------------------------------------------------------------------
// Custom GLSL Fresnel Atmospheric Glow (Inner rim + Outer cosmic halo)
// ---------------------------------------------------------------------------
const innerAtmoMat = new THREE.ShaderMaterial({
  uniforms: {
    glowColor: { value: new THREE.Color(0xdccfff) },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPos.xyz;
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform vec3 glowColor;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
      float ndotv = dot(normalize(vNormal), normalize(vViewPosition));
      float intensity = pow(clamp(1.0 - ndotv, 0.0, 1.0), 3.6);
      gl_FragColor = vec4(glowColor, intensity * 0.72);
    }
  `,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});

const innerAtmo = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_RADIUS * 1.018, 64, 64),
  innerAtmoMat
);
globeGroup.add(innerAtmo);

const outerHaloMat = new THREE.ShaderMaterial({
  uniforms: {
    glowColor: { value: new THREE.Color(0xdfd3ff) },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPos.xyz;
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform vec3 glowColor;
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
      float ndotv = dot(normalize(vNormal), normalize(vViewPosition));
      float rim = pow(clamp(0.62 - ndotv, 0.0, 1.0), 3.4);
      gl_FragColor = vec4(glowColor, rim * 0.85);
    }
  `,
  side: THREE.BackSide,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});

const outerHalo = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_RADIUS * 1.15, 64, 64),
  outerHaloMat
);
globeGroup.add(outerHalo);

// ---------------------------------------------------------------------------
// Subtle Tilted Orbital Telemetry Ring
// ---------------------------------------------------------------------------
const orbitRingGeo = new THREE.RingGeometry(EARTH_RADIUS * 1.24, EARTH_RADIUS * 1.244, 160);
const orbitRingMat = new THREE.MeshBasicMaterial({
  color: 0xc5b2ff,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.16,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
orbitRing.rotation.x = Math.PI * 0.42;
orbitRing.rotation.y = Math.PI * 0.08;
globeGroup.add(orbitRing);

// ---------------------------------------------------------------------------
// Cyprus Hero Beacon + Pulsing Ripple Rings
// ---------------------------------------------------------------------------
const cyprusPos = latLonToVec3(CYPRUS_LAT, CYPRUS_LON, EARTH_RADIUS * 1.008);
const cyprusNormal = cyprusPos.clone().normalize();

const beaconGroup = new THREE.Group();
beaconGroup.position.copy(cyprusPos);
beaconGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cyprusNormal);
globeGroup.add(beaconGroup);

const coreDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.022, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0x9cecff })
);
beaconGroup.add(coreDot);

const rippleRings = [0, 1].map((idx) => {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.026, 0.036, 40),
    new THREE.MeshBasicMaterial({
      color: 0x9cecff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.userData.phase = idx * 0.5;
  beaconGroup.add(ring);
  return ring;
});

// Subtle vertical light spike rising from Cyprus
const spikeGeo = new THREE.CylinderGeometry(0.0025, 0.008, 0.16, 8);
spikeGeo.rotateX(Math.PI / 2);
spikeGeo.translate(0, 0, 0.08);
const spikeMat = new THREE.MeshBasicMaterial({
  color: 0xb3f1ff,
  transparent: true,
  opacity: 0.65,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
beaconGroup.add(new THREE.Mesh(spikeGeo, spikeMat));

// ---------------------------------------------------------------------------
// Decentralized P2P Network Arcs Radiating from Cyprus
// ---------------------------------------------------------------------------
const hubs = [
  { name: 'Athens', lat: 37.9838, lon: 23.7275 },
  { name: 'Berlin', lat: 52.52, lon: 13.405 },
  { name: 'London', lat: 51.5072, lon: -0.1276 },
  { name: 'Cairo', lat: 30.0444, lon: 31.2357 },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
];

const packets = [];
const hubDotGeo = new THREE.SphereGeometry(0.012, 12, 12);
const hubDotMat = new THREE.MeshBasicMaterial({ color: 0xe6dcff });
const packetGeo = new THREE.SphereGeometry(0.011, 10, 10);

hubs.forEach((hub, i) => {
  const end = latLonToVec3(hub.lat, hub.lon, EARTH_RADIUS * 1.006);
  const dot = new THREE.Mesh(hubDotGeo, hubDotMat);
  dot.position.copy(end);
  globeGroup.add(dot);

  const dist = cyprusPos.distanceTo(end);
  const mid = cyprusPos
    .clone()
    .add(end)
    .multiplyScalar(0.5)
    .normalize()
    .multiplyScalar(EARTH_RADIUS + Math.min(dist * 0.34, 0.72));

  const curve = new THREE.QuadraticBezierCurve3(cyprusPos, mid, end);
  const points = curve.getPoints(48);
  const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
  const lineMat = new THREE.LineBasicMaterial({
    color: i % 2 === 0 ? 0xa5e9ff : 0xc8b3ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  globeGroup.add(new THREE.Line(lineGeo, lineMat));

  const packetMat = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0xffffff : 0xb3f1ff,
  });
  const packet = new THREE.Mesh(packetGeo, packetMat);
  globeGroup.add(packet);
  packets.push({
    mesh: packet,
    curve,
    t: Math.random(),
    speed: 0.0022 + Math.random() * 0.0022,
    dir: i % 2 === 0 ? 1 : -1,
  });
});

// ---------------------------------------------------------------------------
// Pointer Drag-to-Orbit Interaction
// ---------------------------------------------------------------------------
stage.addEventListener('pointerdown', (e) => {
  if (panelOpen) return;
  isDragging = true;
  prevPointer.x = e.clientX;
  prevPointer.y = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging || panelOpen) return;
  const dx = e.clientX - prevPointer.x;
  const dy = e.clientY - prevPointer.y;
  prevPointer.x = e.clientX;
  prevPointer.y = e.clientY;

  targetRotY += dx * 0.0055;
  targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + dy * 0.0045));
});

window.addEventListener('pointerup', () => {
  isDragging = false;
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  targetCameraZ = panelOpen ? getBaseCameraZ() + 0.95 : getBaseCameraZ();
});

// Public control API used by script.js for panel zoom-out choreography
window.NONICORP_EARTH = {
  setPanelMode(open) {
    panelOpen = Boolean(open);
    targetCameraZ = panelOpen ? getBaseCameraZ() + 0.95 : getBaseCameraZ();
  },
  focusCyprus() {
    targetRotY = initialYaw;
    targetRotX = initialPitch;
  },
};

// ---------------------------------------------------------------------------
// Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  // Gentle auto-rotation when not dragging
  if (!isDragging && !panelOpen) {
    targetRotY += autoRotateSpeed;
  }

  // Smooth inertia damping
  rotY += (targetRotY - rotY) * 0.065;
  rotX += (targetRotX - rotX) * 0.065;
  globeGroup.rotation.y = rotY;
  globeGroup.rotation.x = rotX;

  // Smooth zoom-out when panel opens
  camera.position.z += (targetCameraZ - camera.position.z) * 0.06;

  // Subtle orbit ring spin
  orbitRing.rotation.z = elapsed * 0.04;

  // Animate Cyprus pulsing beacon ripples
  rippleRings.forEach((ring) => {
    const cycle = (elapsed * 0.65 + ring.userData.phase) % 1;
    const scale = 0.8 + cycle * 4.2;
    ring.scale.set(scale, scale, 1);
    ring.material.opacity = (1 - cycle) * 0.82;
  });

  // Animate P2P data packets traveling along orbital arcs
  packets.forEach((p) => {
    p.t += p.speed * p.dir;
    if (p.t > 1) p.t = 0;
    if (p.t < 0) p.t = 1;
    p.mesh.position.copy(p.curve.getPointAt(p.t));
  });

  renderer.render(scene, camera);
}

animate();
