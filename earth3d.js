/* ==========================================================================
   NONICORP — Real-Time 3D Interactive Earth (Three.js + Silky GLSL Halo)
   Features:
   - THREE.LoadingManager preloader gate (zero pop-in)
   - Seamless NASA-style Fresnel atmospheric halo (no hard donut ring)
   - Full-frame camera with generous cosmic breathing room
   - Tiny pinpoint Cyprus beacon + hairline radar ripples + 3D->2D label
   - Cyprus close-up -> full planet zoom-out intro choreography
   - Animated P2P arcs with traveling data packets & drag-to-orbit inertia
   ========================================================================== */

import * as THREE from 'three';

const stage = document.getElementById('globeStage');
const canvas = document.getElementById('earthCanvas');
const cyprusLabel = document.getElementById('cyprusLabel');

if (!stage || !canvas) {
  window.dispatchEvent(new CustomEvent('nonicorp:earth-ready', { detail: { webgl: false } }));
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
  window.dispatchEvent(new CustomEvent('nonicorp:earth-ready', { detail: { webgl: false } }));
  throw err;
}

const dpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  36,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

function getBaseCameraZ() {
  const aspect = window.innerWidth / window.innerHeight;
  if (aspect < 0.72) return 7.6; // portrait mobile
  if (aspect < 1.0) return 6.75; // tablet / narrow
  return 6.05; // spacious full-frame desktop orbit
}

const EARTH_RADIUS = 1.5;

// Convert geographic lat/lon (degrees) to Three.js SphereGeometry coordinates
function latLonToVec3(lat, lon, radius = EARTH_RADIUS) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

// Cyprus exact coordinates
const CYPRUS_LAT = 35.1264;
const CYPRUS_LON = 33.4299;
const cyprusBase = latLonToVec3(CYPRUS_LAT, CYPRUS_LON, 1);

// Yaw facing straight at Cyprus (used for close-up intro)
const cyprusYaw = -Math.atan2(cyprusBase.x, cyprusBase.z);
const cyprusPitch = Math.asin(cyprusBase.y);

// Resting orbit framing Europe, Mediterranean, Cyprus, and Africa cleanly
const restYaw = cyprusYaw + 0.24;
const restPitch = 0.28;

let rotY = restYaw;
let rotX = restPitch;
let targetRotY = restYaw;
let targetRotX = restPitch;
let targetCameraZ = getBaseCameraZ();
camera.position.set(0, 0.08, targetCameraZ);

let isDragging = false;
let prevPointer = { x: 0, y: 0 };
const autoRotateSpeed = 0.00048;
let panelOpen = false;
let earthReady = false;

// Intro zoom-out animation state
let introAnim = {
  active: false,
  startTime: 0,
  duration: 2.6,
  fromZ: 2.45,
  toZ: getBaseCameraZ(),
  fromYaw: cyprusYaw,
  toYaw: restYaw,
  fromPitch: cyprusPitch,
  toPitch: restPitch,
  fromArcs: 0,
  toArcs: 1,
};

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

const globeGroup = new THREE.Group();
scene.add(globeGroup);
globeGroup.rotation.order = 'XYZ';
globeGroup.rotation.set(rotX, rotY, 0);

// ---------------------------------------------------------------------------
// Balanced, Velvety Cosmic Lighting (no blotchy purple hotspot)
// ---------------------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x6e54b5, 0.9);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xcab6ff, 0.65);
keyLight.position.set(-4, 2.5, 4);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x8a6eff, 0.75);
rimLight.position.set(5, -1.5, -5);
scene.add(rimLight);

// ---------------------------------------------------------------------------
// LoadingManager (waits for both high-res textures before revealing site)
// ---------------------------------------------------------------------------
const loadingManager = new THREE.LoadingManager();

loadingManager.onProgress = (_url, loaded, total) => {
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 50;
  window.dispatchEvent(new CustomEvent('nonicorp:earth-progress', { detail: { pct } }));
};

loadingManager.onLoad = () => {
  earthReady = true;
  // Render one complete frame synchronously before signaling ready
  renderer.render(scene, camera);
  window.dispatchEvent(new CustomEvent('nonicorp:earth-ready', { detail: { webgl: true } }));
};

loadingManager.onError = () => {
  if (!earthReady) {
    earthReady = true;
    window.dispatchEvent(new CustomEvent('nonicorp:earth-ready', { detail: { webgl: true } }));
  }
};

const textureLoader = new THREE.TextureLoader(loadingManager);

const nightMap = textureLoader.load('assets/earth-night-map.jpg', (tex) => {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
});

const bumpMap = textureLoader.load('assets/earth-bump-map.png', (tex) => {
  tex.anisotropy = 4;
});

// ---------------------------------------------------------------------------
// High-Definition Night-Side Earth Sphere
// ---------------------------------------------------------------------------
const earthMaterial = new THREE.MeshPhongMaterial({
  map: nightMap,
  emissive: new THREE.Color(0xffdfa6),
  emissiveMap: nightMap,
  emissiveIntensity: 1.25,
  bumpMap,
  bumpScale: 0.022,
  color: new THREE.Color(0x2a1e5e),
  specular: new THREE.Color(0x281e54),
  shininess: 9,
});

const earthMesh = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_RADIUS, 96, 96),
  earthMaterial
);
globeGroup.add(earthMesh);

// ---------------------------------------------------------------------------
// Silky, Seamless Fresnel Atmosphere (NO hard outer donut ring!)
// ---------------------------------------------------------------------------
const innerAtmoMat = new THREE.ShaderMaterial({
  uniforms: {
    glowColor: { value: new THREE.Color(0xd2c2ff) },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform vec3 glowColor;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
      float fresnel = pow(1.0 - ndotv, 4.2);
      gl_FragColor = vec4(glowColor, fresnel * 0.62);
    }
  `,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});

globeGroup.add(
  new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.016, 64, 64), innerAtmoMat)
);

// Outer halo uses a smooth bell falloff fading cleanly to 0 at the sphere edge
const outerHaloMat = new THREE.ShaderMaterial({
  uniforms: {
    glowColor: { value: new THREE.Color(0xcab6ff) },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: `
    uniform vec3 glowColor;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      // BackSide normal faces away from camera -> negate dot product
      float facing = clamp(-dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
      // Soft exponential fade from Earth's edge (facing ~ 0.6) cleanly down to 0 at outer edge (facing = 0)
      float glow = pow(facing, 4.6) * smoothstep(0.0, 0.25, facing);
      gl_FragColor = vec4(glowColor, glow * 0.92);
    }
  `,
  side: THREE.BackSide,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
});

globeGroup.add(
  new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS * 1.18, 64, 64), outerHaloMat)
);

// Subtle Tilted Orbital Telemetry Ring
const orbitRingMat = new THREE.MeshBasicMaterial({
  color: 0xc5b2ff,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.14,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const orbitRing = new THREE.Mesh(
  new THREE.RingGeometry(EARTH_RADIUS * 1.24, EARTH_RADIUS * 1.2435, 160),
  orbitRingMat
);
orbitRing.rotation.x = Math.PI * 0.42;
orbitRing.rotation.y = Math.PI * 0.08;
globeGroup.add(orbitRing);

// ---------------------------------------------------------------------------
// Razor-Sharp Cyprus Pinpoint Beacon (keeps the island clearly visible!)
// ---------------------------------------------------------------------------
const cyprusPos = latLonToVec3(CYPRUS_LAT, CYPRUS_LON, EARTH_RADIUS * 1.005);
const cyprusNormal = cyprusPos.clone().normalize();

const beaconGroup = new THREE.Group();
beaconGroup.position.copy(cyprusPos);
beaconGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), cyprusNormal);
globeGroup.add(beaconGroup);

// Tiny crisp pinpoint core (does NOT hide Cyprus coastline)
const coreDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.0068, 12, 12),
  new THREE.MeshBasicMaterial({ color: 0xbef4ff })
);
beaconGroup.add(coreDot);

// Hairline radar ripple rings starting outside the island
const rippleRings = [0, 1].map((idx) => {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.024, 0.0265, 48),
    new THREE.MeshBasicMaterial({
      color: 0xa8ecff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.userData.phase = idx * 0.5;
  beaconGroup.add(ring);
  return ring;
});

// Subtle ultra-thin vertical pulse line
const spikeGeo = new THREE.CylinderGeometry(0.0009, 0.0022, 0.095, 6);
spikeGeo.rotateX(Math.PI / 2);
spikeGeo.translate(0, 0, 0.0475);
const spikeMat = new THREE.MeshBasicMaterial({
  color: 0xb3f1ff,
  transparent: true,
  opacity: 0.48,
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

const arcMaterials = [];
const packets = [];
const hubDotGeo = new THREE.SphereGeometry(0.009, 10, 10);
const hubDotMat = new THREE.MeshBasicMaterial({
  color: 0xeae2ff,
  transparent: true,
  opacity: 0.85,
});
const packetGeo = new THREE.SphereGeometry(0.0085, 10, 10);

hubs.forEach((hub, i) => {
  const end = latLonToVec3(hub.lat, hub.lon, EARTH_RADIUS * 1.005);
  const dot = new THREE.Mesh(hubDotGeo, hubDotMat);
  dot.position.copy(end);
  globeGroup.add(dot);

  const dist = cyprusPos.distanceTo(end);
  const mid = cyprusPos
    .clone()
    .add(end)
    .multiplyScalar(0.5)
    .normalize()
    .multiplyScalar(EARTH_RADIUS + Math.min(dist * 0.3, 0.65));

  const curve = new THREE.QuadraticBezierCurve3(cyprusPos, mid, end);
  const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(56));
  const lineMat = new THREE.LineBasicMaterial({
    color: i % 2 === 0 ? 0xa5e9ff : 0xc8b3ff,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  lineMat.userData.baseOpacity = 0.32;
  arcMaterials.push(lineMat);
  globeGroup.add(new THREE.Line(lineGeo, lineMat));

  const packetMat = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0xffffff : 0xb3f1ff,
    transparent: true,
    opacity: 0.9,
  });
  const packet = new THREE.Mesh(packetGeo, packetMat);
  globeGroup.add(packet);
  packets.push({
    mesh: packet,
    mat: packetMat,
    curve,
    t: Math.random(),
    speed: 0.002 + Math.random() * 0.002,
    dir: i % 2 === 0 ? 1 : -1,
  });
});

// ---------------------------------------------------------------------------
// Pointer Drag-to-Orbit Interaction
// ---------------------------------------------------------------------------
stage.addEventListener('pointerdown', (e) => {
  if (panelOpen || introAnim.active) return;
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

  targetRotY += dx * 0.0052;
  targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + dy * 0.0042));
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
  targetCameraZ = panelOpen ? getBaseCameraZ() + 1.05 : getBaseCameraZ();
  if (introAnim.active) introAnim.toZ = getBaseCameraZ();
});

// ---------------------------------------------------------------------------
// Public API for script.js (Intro zoom-out, Panel zoom-out, Focus Cyprus)
// ---------------------------------------------------------------------------
function setArcAlpha(mult) {
  arcMaterials.forEach((m) => {
    m.opacity = m.userData.baseOpacity * mult;
  });
  hubDotMat.opacity = 0.85 * mult;
  packets.forEach((p) => {
    p.mat.opacity = 0.9 * mult;
  });
}

window.NONICORP_EARTH = {
  startIntroZoom(isFirstVisit) {
    const baseZ = getBaseCameraZ();
    if (isFirstVisit) {
      // Dramatic close-up on Cyprus -> pull back into full orbit
      introAnim = {
        active: true,
        startTime: clock.getElapsedTime(),
        duration: 2.55,
        fromZ: 2.5,
        toZ: baseZ,
        fromYaw: cyprusYaw,
        toYaw: restYaw,
        fromPitch: cyprusPitch,
        toPitch: restPitch,
        fromArcs: 0.05,
        toArcs: 1,
      };
      rotY = cyprusYaw;
      rotX = cyprusPitch;
      camera.position.z = 2.5;
      setArcAlpha(0.05);
    } else {
      // Quick smooth returning-visit settle
      introAnim = {
        active: true,
        startTime: clock.getElapsedTime(),
        duration: 0.85,
        fromZ: baseZ - 0.55,
        toZ: baseZ,
        fromYaw: restYaw - 0.08,
        toYaw: restYaw,
        fromPitch: restPitch,
        toPitch: restPitch,
        fromArcs: 0.4,
        toArcs: 1,
      };
      rotY = restYaw - 0.08;
      rotX = restPitch;
      camera.position.z = baseZ - 0.55;
      setArcAlpha(0.4);
    }
    targetRotY = restYaw;
    targetRotX = restPitch;
    targetCameraZ = baseZ;
  },
  skipIntroZoom() {
    if (!introAnim.active) return;
    introAnim.active = false;
    rotY = restYaw;
    rotX = restPitch;
    targetRotY = restYaw;
    targetRotX = restPitch;
    targetCameraZ = getBaseCameraZ();
    camera.position.z = targetCameraZ;
    setArcAlpha(1);
  },
  setPanelMode(open) {
    panelOpen = Boolean(open);
    targetCameraZ = panelOpen ? getBaseCameraZ() + 1.05 : getBaseCameraZ();
  },
  focusCyprus() {
    targetRotY = restYaw;
    targetRotX = restPitch;
  },
};

// ---------------------------------------------------------------------------
// 3D -> 2D Screen Projection for Floating CYPRUS Micro-Label
// ---------------------------------------------------------------------------
const worldCyprus = new THREE.Vector3();
const worldNormal = new THREE.Vector3();
const camDir = new THREE.Vector3();

function updateCyprusLabel() {
  if (!cyprusLabel) return;
  if (panelOpen || !earthReady) {
    cyprusLabel.classList.remove('is-visible');
    return;
  }

  globeGroup.updateMatrixWorld();
  worldCyprus.copy(cyprusPos).applyMatrix4(globeGroup.matrixWorld);
  worldNormal.copy(cyprusNormal).transformDirection(globeGroup.matrixWorld).normalize();
  camDir.copy(camera.position).sub(worldCyprus).normalize();

  // Only display label when Cyprus faces the camera
  const facing = worldNormal.dot(camDir);
  if (facing < 0.22) {
    cyprusLabel.classList.remove('is-visible');
    return;
  }

  const projected = worldCyprus.clone().project(camera);
  const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;

  cyprusLabel.style.transform = `translate3d(${(x + 8).toFixed(1)}px, ${(y - 10).toFixed(1)}px, 0)`;
  cyprusLabel.classList.add('is-visible');
}

// ---------------------------------------------------------------------------
// Main Render Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  if (introAnim.active) {
    const rawT = (elapsed - introAnim.startTime) / introAnim.duration;
    const t = Math.min(Math.max(rawT, 0), 1);
    const k = easeOutCubic(t);

    camera.position.z = introAnim.fromZ + (introAnim.toZ - introAnim.fromZ) * k;
    rotY = introAnim.fromYaw + (introAnim.toYaw - introAnim.fromYaw) * k;
    rotX = introAnim.fromPitch + (introAnim.toPitch - introAnim.fromPitch) * k;
    globeGroup.rotation.y = rotY;
    globeGroup.rotation.x = rotX;

    // Fade P2P arcs in during the second half of the zoom-out
    const arcT = Math.min(Math.max((t - 0.3) / 0.7, 0), 1);
    setArcAlpha(introAnim.fromArcs + (introAnim.toArcs - introAnim.fromArcs) * easeOutCubic(arcT));

    if (t >= 1) {
      introAnim.active = false;
      targetRotY = rotY;
      targetRotX = rotX;
    }
  } else {
    if (!isDragging && !panelOpen) {
      targetRotY += autoRotateSpeed;
    }
    rotY += (targetRotY - rotY) * 0.065;
    rotX += (targetRotX - rotX) * 0.065;
    globeGroup.rotation.y = rotY;
    globeGroup.rotation.x = rotX;
    camera.position.z += (targetCameraZ - camera.position.z) * 0.06;
  }

  orbitRing.rotation.z = elapsed * 0.036;

  // Hairline expanding ripple rings around Cyprus
  rippleRings.forEach((ring) => {
    const cycle = (elapsed * 0.55 + ring.userData.phase) % 1;
    const scale = 0.85 + cycle * 2.9;
    ring.scale.set(scale, scale, 1);
    ring.material.opacity = (1 - cycle) * 0.68;
  });

  // Animate P2P data packets along arcs
  packets.forEach((p) => {
    p.t += p.speed * p.dir;
    if (p.t > 1) p.t = 0;
    if (p.t < 0) p.t = 1;
    p.mesh.position.copy(p.curve.getPointAt(p.t));
  });

  updateCyprusLabel();
  renderer.render(scene, camera);
}

animate();
