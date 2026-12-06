import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  WALL_MAX_X,
  WALL_MAX_Y,
  WALL_MIN_X,
  WALL_MIN_Y,
  WORLD_H,
  WORLD_W,
} from './simulation';
import { createFeltMaterials } from './threeMaterials';
import type { FeltMaterialLibrary } from './threeMaterials';
import {
  WORLD_SCALE,
  createAngusRig,
  createBandstandRig,
  createBerryPieMesh,
  createBrassKeyMesh,
  createBuntingStringMesh,
  createCabbageMesh,
  createChefToqueMesh,
  createClotheslineRig,
  createCottageMesh,
  createCrossroadsSignpostMesh,
  createFarmerRig,
  createFeltTreeMesh,
  createFlatCapMesh,
  createGoldenThistleMesh,
  createHarvestMoonArchMesh,
  createHayBaleMesh,
  createHeatherBushMesh,
  createJudgeTableMesh,
  createMarketStallMesh,
  createMeadowGateRig,
  createPumpkinMesh,
  createShortbreadTinMesh,
  createSkyBalloonMesh,
  createSkyBaronBiplaneRig,
  createSkyBellSpireMesh,
  createSkyRingMesh,
  createTartanSweaterMesh,
  createTurnipMesh,
  createVillagerRig,
  createWishingFountainMesh,
} from './threeModels';
import {
  createAirshipBridgeMesh,
  createAirshipFoghornRig,
  createAviatorGogglesHatMesh,
  createBrassGongRig,
  createCaberArenaRig,
  createCaptainHatMesh,
  createCastleGatehouseMesh,
  createCloudPuffSpotMesh,
  createCostumeStationRig,
  createHaggisTrophyMesh,
  createLochBoatMesh,
  createManicuredHedgeMesh,
  createMegaShortbreadMesh,
  createPowderedWigMesh,
  createRopePileMesh,
  createRoyalTeaTrayMesh,
  createRoyalThroneMesh,
  createSandbagMesh,
  createSkyRampMesh,
  createSkyRiggingPillarMesh,
  createTeapotMesh,
  createThermosMesh,
  createTopiaryPlinthMesh,
} from './threeModelsExtra';
import type { CostumeStationRig, GadgetRig } from './threeModelsExtra';
import type {
  AngusRig,
  BandstandRig,
  ClotheslineRig,
  CottageRig,
  FarmerRig,
  MeadowGateRig,
  SkyBaronBiplaneRig,
  SkyRingRig,
  VillagerRig,
} from './threeModels';
import type { LevelId, Vec2, WorldState } from './types';

export type CalloutVariant = 'cream' | 'alert' | 'cowmo' | 'gold' | 'villager';

export interface ProjectedCallout {
  id: string;
  speaker?: string;
  text: string;
  variant: CalloutVariant;
  x: number;
  y: number;
}

export interface EdgeMarker {
  id: string;
  label: string;
  x: number;
  y: number;
  angle: number;
  onScreen: boolean;
  kind: 'goal' | 'thistle';
}

export interface SyncFrameResult {
  callouts: ProjectedCallout[];
  edgeMarkers: EdgeMarker[];
}

export interface ThreeDioramaController {
  syncFromWorld: (world: WorldState, dt: number) => SyncFrameResult;
  render: () => void;
  resize: (width: number, height: number) => void;
  rebuildForWorld: (world: WorldState) => void;
  snapCameraToWorld: (world: WorldState) => void;
  isSoftwareGl: boolean;
  scheduleNext: (cb: () => void) => number;
  cancelScheduled: (id: number) => void;
  dispose: () => void;
}

const SKY_HEX_BY_LEVEL: Record<LevelId, number> = {
  1: 0xe7d8bc,
  2: 0xebd7b2,
  3: 0xc8dddd,
  4: 0xded5e3,
  5: 0xb5d9f2,
  6: 0x3b4878,
};
const SKIN_NORMAL = new THREE.Color('#f2c5a2');
const SKIN_ANNOYED = new THREE.Color('#de5845');
const TMP_COLOR = new THREE.Color();
const PROJ_VEC = new THREE.Vector3();

function toThreeX(simX: number): number {
  return (simX - WORLD_W * 0.5) * WORLD_SCALE;
}

function toThreeY(simZ: number): number {
  return Math.max(0, simZ) * WORLD_SCALE;
}

function toThreeZ(simY: number): number {
  return (simY - WORLD_H * 0.5) * WORLD_SCALE;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

/**
 * Builds a clean, continuous, raised curved woven-burlap garden footpath with explicit +Y normals,
 * stitched bevel skirts, DoubleSide, and frustumCulled=false so it is ALWAYS 100% visible!
 */
function buildSmoothRibbonPath(
  points: Vec2[],
  closed: boolean,
  halfWidth: number,
  yHeight: number,
  mat: THREE.Material
): THREE.Mesh {
  const vecs = points.map((p) => new THREE.Vector3(toThreeX(p.x), yHeight, toThreeZ(p.y)));
  const curve = new THREE.CatmullRomCurve3(vecs, closed, 'catmullrom', 0.45);
  const segs = closed ? 104 : 32;
  const sampled = curve.getPoints(segs);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumLen = 0;

  // 4 vertices per cross-section: outerLeft(y=0), topLeft(y=yHeight), topRight(y=yHeight), outerRight(y=0)
  const skirtOut = 0.14;
  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const prev = sampled[i === 0 ? (closed ? sampled.length - 2 : 0) : i - 1];
    const next = sampled[i === sampled.length - 1 ? (closed ? 1 : i) : i + 1];
    if (i > 0) accumLen += p.distanceTo(sampled[i - 1]);

    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const nx = -tz / tLen;
    const nz = tx / tLen;

    const vCoord = accumLen * 0.18;

    // 0: Left skirt ground edge
    positions.push(p.x - nx * (halfWidth + skirtOut), 0.004, p.z - nz * (halfWidth + skirtOut));
    normals.push(-nx * 0.5, 0.86, -nz * 0.5);
    uvs.push(0, vCoord);

    // 1: Top-left felt edge
    positions.push(p.x - nx * halfWidth, yHeight, p.z - nz * halfWidth);
    normals.push(0, 1, 0);
    uvs.push(0.12, vCoord);

    // 2: Top-right felt edge
    positions.push(p.x + nx * halfWidth, yHeight, p.z + nz * halfWidth);
    normals.push(0, 1, 0);
    uvs.push(0.88, vCoord);

    // 3: Right skirt ground edge
    positions.push(p.x + nx * (halfWidth + skirtOut), 0.004, p.z + nz * (halfWidth + skirtOut));
    normals.push(nx * 0.5, 0.86, nz * 0.5);
    uvs.push(1, vCoord);

    if (i < sampled.length - 1) {
      const row0 = i * 4;
      const row1 = (i + 1) * 4;
      for (let strip = 0; strip < 3; strip++) {
        const a = row0 + strip;
        const b = row0 + strip + 1;
        const c = row1 + strip;
        const d = row1 + strip + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

/** Places neat rounded felt stepping stones along a spur path to landmarks */
function buildSteppingStones(
  from: Vec2,
  to: Vec2,
  count: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const stoneGeo = new THREE.CylinderGeometry(0.64, 0.72, 0.09, 14);
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.5) / count;
    const x = from.x + (to.x - from.x) * frac;
    const y = from.y + (to.y - from.y) * frac;
    const st = new THREE.Mesh(stoneGeo, mat);
    st.position.set(toThreeX(x), 0.045, toThreeZ(y));
    st.scale.set(1.0 + (i % 2) * 0.14, 1, 0.86 + ((i + 1) % 2) * 0.12);
    st.rotation.y = i * 0.7;
    st.receiveShadow = true;
    st.frustumCulled = false;
    g.add(st);
  }
  return g;
}

export function createThreeDiorama(
  container: HTMLElement,
  initialWorld: WorldState
): ThreeDioramaController {
  const isSoftwareGl = detectSoftwareWebGL();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

  const initW = Math.max(1, container.clientWidth || window.innerWidth);
  const initH = Math.max(1, container.clientHeight || window.innerHeight);
  renderer.setSize(initW, initH, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_HEX_BY_LEVEL[1]);
  scene.fog = new THREE.FogExp2(SKY_HEX_BY_LEVEL[1], 0.0115);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.55;
  roomEnv.dispose();

  const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.5, 190);

  const hemiLight = new THREE.HemisphereLight(0xd9eaf7, 0x876a45, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff0d0, 2.25);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 76;
  const shadowSpan = 21;
  keyLight.shadow.camera.left = -shadowSpan;
  keyLight.shadow.camera.right = shadowSpan;
  keyLight.shadow.camera.top = shadowSpan;
  keyLight.shadow.camera.bottom = -shadowSpan;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0xd8e8ff, 0.58);
  rimLight.position.set(22, 15, -24);
  scene.add(rimLight);

  const mats: FeltMaterialLibrary = createFeltMaterials(renderer);

  // ── Persistent Ground, Rolling Hills & Outer Trees (hidden on Level 5 Airship!) ──
  const meadowBackdropGroup = new THREE.Group();
  scene.add(meadowBackdropGroup);

  const groundGeo = new THREE.PlaneGeometry(210, 170);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mats.meadow);
  ground.receiveShadow = true;
  meadowBackdropGroup.add(ground);

  const hillGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const hillSpecs: [number, number, number, number, number][] = [
    [-44, -30, 19, 6.2, 14],
    [-14, -36, 22, 7.0, 14],
    [22, -35, 24, 7.6, 15],
    [48, -22, 18, 5.8, 16],
    [52, 8, 19, 6.4, 18],
    [44, 34, 21, 5.4, 15],
    [8, 37, 25, 5.0, 13],
    [-28, 35, 22, 5.2, 14],
    [-50, 10, 20, 6.0, 17],
  ];
  for (const [hx, hz, sx, sy, sz] of hillSpecs) {
    const hill = new THREE.Mesh(hillGeo, mats.meadow);
    hill.position.set(hx, -0.3, hz);
    hill.scale.set(sx, sy, sz);
    hill.receiveShadow = true;
    meadowBackdropGroup.add(hill);
  }

  const outerTrees: [number, number, 'pine' | 'birch', number][] = [
    [-34, -22, 'pine', 1.25],
    [-21, -24, 'birch', 1.15],
    [-2, -25, 'pine', 1.3],
    [16, -24, 'pine', 1.2],
    [34, -22, 'birch', 1.25],
    [36, -12, 'pine', 1.2],
    [37, 14, 'birch', 1.15],
    [33, 25, 'pine', 1.3],
    [14, 26, 'pine', 1.15],
    [-10, 26, 'birch', 1.2],
    [-32, 24, 'pine', 1.28],
    [-36, 10, 'pine', 1.22],
    [-35, -10, 'birch', 1.12],
  ];
  for (const [ox, oz, kind, sc] of outerTrees) {
    const t = createFeltTreeMesh(mats, kind);
    t.position.set(ox, 0, oz);
    t.scale.setScalar(sc);
    meadowBackdropGroup.add(t);
  }

  // ── Persistent Characters, Badges, Sight Cone, & Particle Pools ───────────
  const angusRig: AngusRig = createAngusRig(mats);
  scene.add(angusRig.root);

  const farmerRig: FarmerRig = createFarmerRig(mats);
  scene.add(farmerRig.root);

  const sightGeo = new THREE.CircleGeometry(215 * WORLD_SCALE, 22, -0.58, 1.16);
  sightGeo.rotateX(-Math.PI * 0.5);
  const sightMat = new THREE.MeshBasicMaterial({
    color: '#fff6dc',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const sightCone = new THREE.Mesh(sightGeo, sightMat);
  sightCone.position.y = 0.055;
  scene.add(sightCone);

  const tinHintRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.62, 24),
    new THREE.MeshBasicMaterial({
      color: '#f7d06b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  tinHintRing.rotation.x = -Math.PI * 0.5;
  tinHintRing.position.y = 0.055;
  tinHintRing.visible = false;
  scene.add(tinHintRing);

  const keyHintRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.6, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffe272',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  keyHintRing.rotation.x = -Math.PI * 0.5;
  keyHintRing.position.y = 0.06;
  keyHintRing.visible = false;
  scene.add(keyHintRing);

  let viewW = initW;
  let viewH = initH;

  // Pooled 3D Particles
  const MAX_PARTICLES = 150;
  const sphereGeo = new THREE.SphereGeometry(1, 8, 6);
  const ringGeo = new THREE.RingGeometry(0.74, 1.0, 20);
  ringGeo.rotateX(-Math.PI * 0.5);
  const chipGeo = new THREE.BoxGeometry(1.4, 0.25, 0.85);

  const spherePool: THREE.Mesh[] = [];
  const ringPool: THREE.Mesh[] = [];
  const chipPool: THREE.Mesh[] = [];

  for (let i = 0; i < MAX_PARTICLES; i++) {
    const sm = new THREE.Mesh(
      sphereGeo,
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, transparent: true })
    );
    sm.visible = false;
    scene.add(sm);
    spherePool.push(sm);

    if (i < 24) {
      const rm = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: '#ffffff',
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
        })
      );
      rm.visible = false;
      scene.add(rm);
      ringPool.push(rm);
    }

    if (i < 60) {
      const cm = new THREE.Mesh(
        chipGeo,
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, transparent: true })
      );
      cm.visible = false;
      scene.add(cm);
      chipPool.push(cm);
    }
  }

  // Floating Sunlit Wool / Dust Motes
  const moteCount = initialWorld.dustMotes.length;
  const motePositions = new Float32Array(moteCount * 3);
  const moteHeights = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    moteHeights[i] = 1.0 + (i % 7) * 0.45;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#fff4d6',
    size: 0.16,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  scene.add(motePoints);

  // ── Level-Specific Dynamic References (rebuilt cleanly per level!) ─────────
  let currentLevelBuilt: LevelId | null = null;
  const levelGroup = new THREE.Group();
  scene.add(levelGroup);

  let cottageRig: CottageRig | null = null;
  let clotheslineRig: ClotheslineRig | null = null;
  let fallenSweaterGroup: THREE.Group | null = null;
  let gateRig: MeadowGateRig | null = null;
  let bandstandRig: BandstandRig | null = null;
  let gadgetRig: GadgetRig | null = null;
  let costumeStationRig: CostumeStationRig | null = null;
  let finaleBeaconRing: THREE.Mesh | null = null;
  let lochBoatGroup: THREE.Group | null = null;
  let skyCloudsGroup: THREE.Group | null = null;
  let keyMesh: THREE.Group | null = null;
  let tinMesh: THREE.Group | null = null;
  let capMesh: THREE.Group | null = null;
  let tinParentIsFarmer = false;
  let capParentIsFarmer = false;
  let keyParentIsCow = false;

  let corgiCarpetRing: THREE.Mesh | null = null;
  let airshipLiftRig: THREE.Group | null = null;
  let skyBaronRig: SkyBaronBiplaneRig | null = null;
  let moonArchRig: { root: THREE.Group; beaconRing: THREE.Mesh } | null = null;
  let twilightStarsGroup: THREE.Group | null = null;
  let goldenThistleMesh: THREE.Group | null = null;
  const skyRingRigs = new Map<string, SkyRingRig>();
  const skyBalloonMeshes = new Map<string, THREE.Group>();
  const lilyPads: { group: THREE.Group; phase: number; baseY: number }[] = [];
  const hideMeshes = new Map<string, THREE.Group>();
  const treeMeshes = new Map<string, THREE.Group>();
  const veggieMeshes = new Map<string, THREE.Group>();
  const villagerRigs = new Map<string, VillagerRig>();
  const guardSightCones = new Map<string, THREE.Mesh>();

  const minWX = toThreeX(WALL_MIN_X) - 0.65;
  const maxWX = toThreeX(WALL_MAX_X) + 0.65;
  const minWZ = toThreeZ(WALL_MIN_Y) - 0.65;
  const maxWZ = toThreeZ(WALL_MAX_Y) + 0.65;
  const wallSpanX = maxWX - minWX;
  const wallSpanZ = maxWZ - minWZ;

  const clearLevelGroup = () => {
    if (tinMesh && tinMesh.parent) tinMesh.parent.remove(tinMesh);
    if (capMesh && capMesh.parent) capMesh.parent.remove(capMesh);
    if (keyMesh && keyMesh.parent) keyMesh.parent.remove(keyMesh);

    const disposeSubtree = (obj: THREE.Object3D) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry?.dispose();
        }
      });
    };
    if (tinMesh) disposeSubtree(tinMesh);
    if (capMesh) disposeSubtree(capMesh);
    if (keyMesh) disposeSubtree(keyMesh);
    if (cottageRig) {
      (cottageRig.porchGlow.material as THREE.Material).dispose();
    }
    if (gateRig) {
      (gateRig.beaconRing.material as THREE.Material).dispose();
    }
    if (gadgetRig) {
      (gadgetRig.beaconRing.material as THREE.Material).dispose();
    }
    if (costumeStationRig) {
      (costumeStationRig.beaconRing.material as THREE.Material).dispose();
    }
    if (finaleBeaconRing) {
      (finaleBeaconRing.material as THREE.Material).dispose();
    }
    if (corgiCarpetRing) {
      (corgiCarpetRing.material as THREE.Material).dispose();
    }
    if (moonArchRig) {
      (moonArchRig.beaconRing.material as THREE.Material).dispose();
    }
    if (goldenThistleMesh) {
      const halo = goldenThistleMesh.getObjectByName('thistleHalo') as THREE.Mesh | undefined;
      if (halo) (halo.material as THREE.Material).dispose();
    }
    for (const r of skyRingRigs.values()) {
      r.innerGlowMat.dispose();
    }
    if (airshipLiftRig) {
      const beamMat = airshipLiftRig.userData.beamMat as THREE.Material | undefined;
      beamMat?.dispose();
    }
    for (const cone of guardSightCones.values()) {
      (cone.material as THREE.Material).dispose();
    }
    disposeSubtree(levelGroup);
    levelGroup.clear();
    levelGroup.rotation.set(0, 0, 0);

    cottageRig = null;
    clotheslineRig = null;
    fallenSweaterGroup = null;
    gateRig = null;
    bandstandRig = null;
    gadgetRig = null;
    costumeStationRig = null;
    finaleBeaconRing = null;
    corgiCarpetRing = null;
    airshipLiftRig = null;
    skyBaronRig = null;
    moonArchRig = null;
    twilightStarsGroup = null;
    goldenThistleMesh = null;
    lochBoatGroup = null;
    skyCloudsGroup = null;
    keyMesh = null;
    tinMesh = null;
    capMesh = null;
    tinParentIsFarmer = false;
    capParentIsFarmer = false;
    keyParentIsCow = false;
    lilyPads.length = 0;
    skyRingRigs.clear();
    skyBalloonMeshes.clear();
    hideMeshes.clear();
    treeMeshes.clear();
    veggieMeshes.clear();
    villagerRigs.clear();
    guardSightCones.clear();
  };

  const buildLevelEnvironment = (world: WorldState) => {
    clearLevelGroup();
    currentLevelBuilt = world.level;

    const skyColor = SKY_HEX_BY_LEVEL[world.level];
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(
      skyColor,
      world.level === 5 ? 0.0085 : world.level === 6 ? 0.0062 : 0.0115
    );
    meadowBackdropGroup.visible = world.level !== 5 && world.level !== 6;

    // Style Antagonist Rig per level (Level 4 Lady McFluff: NO mustache, royal velvet gown, pearl necklace & capelet!)
    const isLady = world.level === 4;
    farmerRig.mustacheGroup.visible = !isLady;
    farmerRig.ladyAccessories.visible = isLady;
    farmerRig.scarfCollar.visible = !isLady;
    farmerRig.scarfTail.visible = !isLady;
    farmerRig.coatMesh.material = isLady ? mats.royalVelvet : mats.tweed;
    for (const sl of farmerRig.sleeveMeshes) {
      sl.material = isLady ? mats.royalVelvet : mats.tweed;
    }

    // 1. Perimeter Walls (Dry-Stone Walls for L1-L4, Open-Hatch Airship Deck & Clouds for Level 5!)
    const wallH = world.level === 4 ? 1.55 : 1.18;
    const wallT = 0.85;
    const addWallBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        world.level === 5 ? mats.darkWood : mats.stoneWall
      );
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      levelGroup.add(m);
    };

    if (world.level === 5) {
      // High-Altitude Quilted Timber Airship Deck with a REAL Open Circular Cutout for the Center Sky Hatch!
      const deckW = wallSpanX + 3.2;
      const deckD = wallSpanZ + 3.2;
      const pCx = toThreeX(world.pond.x);
      const pCz = toThreeZ(world.pond.y);
      const pR = world.pond.rx * WORLD_SCALE;
      const holeR = pR - 0.14;

      const makePiercedDeckSlab = (
        halfW: number,
        halfD: number,
        thickness: number,
        mat: THREE.Material,
        yTop: number
      ) => {
        const shape = new THREE.Shape();
        shape.moveTo(-halfW, -halfD);
        shape.lineTo(halfW, -halfD);
        shape.lineTo(halfW, halfD);
        shape.lineTo(-halfW, halfD);
        shape.closePath();

        const hole = new THREE.Path();
        hole.absarc(pCx, pCz, holeR, 0, Math.PI * 2, true);
        shape.holes.push(hole);

        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: false,
          curveSegments: 30,
        });
        // Rotate so XY shape lies in XZ plane and extrudes downward (-Y) with +Y top normal!
        geo.rotateX(Math.PI * 0.5);
        const uvAttr = geo.attributes.uv;
        for (let i = 0; i < uvAttr.count; i++) {
          uvAttr.setXY(i, uvAttr.getX(i) * 0.08, uvAttr.getY(i) * 0.08);
        }
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, yTop, 0);
        mesh.receiveShadow = true;
        return mesh;
      };

      levelGroup.add(makePiercedDeckSlab(deckW * 0.5, deckD * 0.5, 0.78, mats.airshipDeck, 0));
      levelGroup.add(
        makePiercedDeckSlab((deckW + 0.6) * 0.5, (deckD + 0.6) * 0.5, 2.2, mats.redTartan, -0.78)
      );

      // Sleek Brass Deck Railings around the perimeter (with an open gap at the East Bow Launch Ramp!)
      const railH = 1.05;
      const makeRail = (w: number, d: number, x: number, z: number) => {
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), mats.goldBrass);
        topBar.position.set(x, railH, z);
        const midBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), mats.woodPlank);
        midBar.position.set(x, railH * 0.52, z);
        levelGroup.add(topBar, midBar);
      };
      makeRail(wallSpanX + 0.4, 0.16, 0, minWZ);
      makeRail(wallSpanX + 0.4, 0.16, 0, maxWZ);
      makeRail(0.16, wallSpanZ + 0.4, minWX, 0);

      // East Bow Railing split open around the East Bow Sky Launch Ramp!
      const rampGapHalf = 1.95;
      const eastNLen = Math.max(1, -rampGapHalf - minWZ);
      const eastSLen = Math.max(1, maxWZ - rampGapHalf);
      makeRail(0.16, eastNLen, maxWX, minWZ + eastNLen * 0.5);
      makeRail(0.16, eastSLen, maxWX, rampGapHalf + eastSLen * 0.5);

      // Distant Highland Valley far below the clouds — visible right through the open sky hatch!
      const valleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(170, 140), mats.meadow);
      valleyFloor.rotation.x = -Math.PI * 0.5;
      valleyFloor.position.set(0, -24, 0);
      levelGroup.add(valleyFloor);

      // Drifting 3D Felt Cumulus Clouds surrounding & drifting far beneath the open hatch!
      skyCloudsGroup = new THREE.Group();
      const cloudCoords: [number, number, number, number][] = [
        [-42, -5, -24, 3.6], [-18, -7, -30, 4.4], [14, -4, -32, 4.0], [40, -6, -22, 3.8],
        [46, -5, 4, 4.2], [38, -7, 28, 4.5], [10, -6, 34, 4.1], [-22, -5, 32, 4.3],
        [-44, -6, 12, 3.9], [-36, -11, -4, 5.2], [28, -12, 12, 5.5], [2.2, -13.5, -1.6, 2.8],
        [-3.4, -16.5, 2.4, 3.2], [1.2, -19.5, 0.6, 3.6],
      ];
      for (const [cx, cy, cz, sc] of cloudCoords) {
        const cg = new THREE.Group();
        cg.position.set(cx, cy, cz);
        cg.scale.setScalar(sc);
        for (const [ox, oy, oz, r] of [[0, 0, 0, 1.1], [-0.95, -0.2, 0.2, 0.85], [0.95, -0.15, -0.2, 0.88], [0.1, 0.4, -0.1, 0.8]]) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mats.cloudFluff);
          puff.position.set(ox, oy, oz);
          cg.add(puff);
        }
        skyCloudsGroup.add(cg);
      }
      levelGroup.add(skyCloudsGroup);
    } else if (world.level === 6) {
      // ── LEVEL 6: SKY HIGHLANDS TWILIGHT SEA OF CLOUDS & STARS ─────────────
      // Miniature Highland valley & moonlit loch far below the flight deck
      const valleyFloor = new THREE.Mesh(new THREE.PlaneGeometry(220, 180), mats.meadow);
      valleyFloor.rotation.x = -Math.PI * 0.5;
      valleyFloor.position.set(0, -28, 0);
      levelGroup.add(valleyFloor);

      const distantLoch = new THREE.Mesh(
        new THREE.CircleGeometry(24, 24),
        mats.corduroyWater
      );
      distantLoch.rotation.x = -Math.PI * 0.5;
      distantLoch.position.set(8, -27.7, -4);
      levelGroup.add(distantLoch);

      // Soft Cloud-Sea Horizon & perimeter cumulus banks framing the flying arena
      skyCloudsGroup = new THREE.Group();
      const cloudCoords: [number, number, number, number][] = [
        [-42, -5.5, -24, 4.4], [-18, -6.5, -28, 5.2], [14, -5.0, -30, 4.8], [42, -6.2, -22, 4.6],
        [46, -5.5, 4, 5.0], [38, -7.0, 28, 5.2], [10, -6.2, 32, 4.8], [-22, -5.8, 30, 5.0],
        [-44, -6.2, 12, 4.5], [-16, -12, -4, 6.2], [18, -13, 6, 6.4], [0, -14.5, -14, 5.8],
        [-8, -13.5, 16, 5.4], [26, -11.5, -12, 5.6], [-28, -11.5, 14, 5.5],
      ];
      for (const [cx, cy, cz, sc] of cloudCoords) {
        const cg = new THREE.Group();
        cg.position.set(cx, cy, cz);
        cg.scale.setScalar(sc);
        for (const [ox, oy, oz, r] of [
          [0, 0, 0, 1.1],
          [-0.95, -0.2, 0.2, 0.85],
          [0.95, -0.15, -0.2, 0.88],
          [0.1, 0.4, -0.1, 0.8],
        ]) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mats.cloudFluff);
          puff.position.set(ox, oy, oz);
          cg.add(puff);
        }
        skyCloudsGroup.add(cg);
      }
      levelGroup.add(skyCloudsGroup);

      // Twinkling Needle-Felted Golden Stars across the Twilight Sky Dome
      twilightStarsGroup = new THREE.Group();
      const starGeo = new THREE.OctahedronGeometry(0.32, 0);
      for (let i = 0; i < 42; i++) {
        const angle = (i / 42) * Math.PI * 2 + (i % 3) * 0.14;
        const radius = 34 + (i % 5) * 6.5;
        const star = new THREE.Mesh(starGeo, mats.harvestMoon);
        star.position.set(
          Math.cos(angle) * radius,
          4.5 + (i % 7) * 2.4,
          Math.sin(angle) * radius * 0.78
        );
        star.scale.setScalar(0.55 + (i % 4) * 0.28);
        twilightStarsGroup.add(star);
      }
      levelGroup.add(twilightStarsGroup);

      // Cozy West Cloud-Island Launch Perch underneath Angus's starting point
      const westPerch = createCloudPuffSpotMesh(mats);
      westPerch.position.set(toThreeX(365), 0.55, toThreeZ(700));
      westPerch.scale.setScalar(1.45);
      levelGroup.add(westPerch);
    } else {
      // Perimeter dry-stone / castle walls with bespoke Entrance Archway + Locked Exit Gate per level!
      const gapHalf = 2.05;

      // North wall is always solid
      addWallBox(wallSpanX + wallT, wallH, wallT, (minWX + maxWX) * 0.5, wallH * 0.5, minWZ);

      if (world.level === 1) {
        // Level 1: Solid West & South walls, Locked East Meadow Gate!
        addWallBox(wallSpanX + wallT, wallH, wallT, (minWX + maxWX) * 0.5, wallH * 0.5, maxWZ);
        addWallBox(wallT, wallH, wallSpanZ + wallT, minWX, wallH * 0.5, (minWZ + maxWZ) * 0.5);
        const gateZ = toThreeZ(world.gate.y);
        const eastNorthLen = Math.max(1, gateZ - gapHalf - minWZ);
        const eastSouthLen = Math.max(1, maxWZ - (gateZ + gapHalf));
        addWallBox(wallT, wallH, eastNorthLen, maxWX, wallH * 0.5, minWZ + eastNorthLen * 0.5);
        addWallBox(wallT, wallH, eastSouthLen, maxWX, wallH * 0.5, gateZ + gapHalf + eastSouthLen * 0.5);

        gateRig = createMeadowGateRig(mats);
        gateRig.root.position.set(maxWX, 0, gateZ);
        levelGroup.add(gateRig.root);
      } else if (world.level === 2) {
        // Level 2: Solid West wall, Open South Entrance Archway (x=1050), AND Locked East Loch Trail Exit Gate!
        addWallBox(wallT, wallH, wallSpanZ + wallT, minWX, wallH * 0.5, (minWZ + maxWZ) * 0.5);

        // Open South Entrance from Cottage Yard
        const entryX = toThreeX(1050);
        const southWestLen = Math.max(1, entryX - gapHalf - minWX);
        const southEastLen = Math.max(1, maxWX - (entryX + gapHalf));
        addWallBox(southWestLen, wallH, wallT, minWX + southWestLen * 0.5, wallH * 0.5, maxWZ);
        addWallBox(southEastLen, wallH, wallT, entryX + gapHalf + southEastLen * 0.5, wallH * 0.5, maxWZ);
        const entryArch = createMeadowGateRig(mats);
        entryArch.root.position.set(entryX, 0, maxWZ);
        entryArch.root.rotation.y = Math.PI * 0.5;
        entryArch.padlock.visible = false;
        entryArch.beaconRing.visible = false;
        entryArch.leftLeaf.rotation.y = 1.38;
        entryArch.rightLeaf.rotation.y = -1.38;
        levelGroup.add(entryArch.root);

        // Locked East Loch Trail Exit Gate -> swings open when Fair is completed!
        const gateZ = toThreeZ(world.gate.y);
        const eastNorthLen = Math.max(1, gateZ - gapHalf - minWZ);
        const eastSouthLen = Math.max(1, maxWZ - (gateZ + gapHalf));
        addWallBox(wallT, wallH, eastNorthLen, maxWX, wallH * 0.5, minWZ + eastNorthLen * 0.5);
        addWallBox(wallT, wallH, eastSouthLen, maxWX, wallH * 0.5, gateZ + gapHalf + eastSouthLen * 0.5);
        gateRig = createMeadowGateRig(mats);
        gateRig.root.position.set(maxWX, 0, gateZ);
        levelGroup.add(gateRig.root);
      } else if (world.level === 3) {
        // Level 3: Solid East wall, Open West Entrance from Fair (y=690), AND Locked South Castle Road Exit Gate!
        addWallBox(wallT, wallH, wallSpanZ + wallT, maxWX, wallH * 0.5, (minWZ + maxWZ) * 0.5);

        // Open West Entrance from Village Fair
        const entryZ = toThreeZ(690);
        const westNorthLen = Math.max(1, entryZ - gapHalf - minWZ);
        const westSouthLen = Math.max(1, maxWZ - (entryZ + gapHalf));
        addWallBox(wallT, wallH, westNorthLen, minWX, wallH * 0.5, minWZ + westNorthLen * 0.5);
        addWallBox(wallT, wallH, westSouthLen, minWX, wallH * 0.5, entryZ + gapHalf + westSouthLen * 0.5);
        const entryArch = createMeadowGateRig(mats);
        entryArch.root.position.set(minWX, 0, entryZ);
        entryArch.root.rotation.y = Math.PI;
        entryArch.padlock.visible = false;
        entryArch.beaconRing.visible = false;
        entryArch.leftLeaf.rotation.y = 1.38;
        entryArch.rightLeaf.rotation.y = -1.38;
        levelGroup.add(entryArch.root);

        // Locked South Castle Road Exit Gate -> swings open when Nessie Hoax is completed!
        const gateX = toThreeX(world.gate.x);
        const southWestLen = Math.max(1, gateX - gapHalf - minWX);
        const southEastLen = Math.max(1, maxWX - (gateX + gapHalf));
        addWallBox(southWestLen, wallH, wallT, minWX + southWestLen * 0.5, wallH * 0.5, maxWZ);
        addWallBox(southEastLen, wallH, wallT, gateX + gapHalf + southEastLen * 0.5, wallH * 0.5, maxWZ);
        gateRig = createMeadowGateRig(mats);
        gateRig.root.position.set(gateX, 0, maxWZ);
        gateRig.root.rotation.y = Math.PI * 0.5;
        levelGroup.add(gateRig.root);
      } else {
        // Level 4: Solid East & West walls, Grand Open South Castle Entrance Archway!
        addWallBox(wallT, wallH, wallSpanZ + wallT, minWX, wallH * 0.5, (minWZ + maxWZ) * 0.5);
        addWallBox(wallT, wallH, wallSpanZ + wallT, maxWX, wallH * 0.5, (minWZ + maxWZ) * 0.5);

        const gateX = toThreeX(world.gate.x);
        const southWestLen = Math.max(1, gateX - gapHalf - minWX);
        const southEastLen = Math.max(1, maxWX - (gateX + gapHalf));
        addWallBox(southWestLen, wallH, wallT, minWX + southWestLen * 0.5, wallH * 0.5, maxWZ);
        addWallBox(southEastLen, wallH, wallT, gateX + gapHalf + southEastLen * 0.5, wallH * 0.5, maxWZ);

        gateRig = createMeadowGateRig(mats);
        gateRig.root.position.set(gateX, 0, maxWZ);
        gateRig.root.rotation.y = Math.PI * 0.5;
        gateRig.padlock.visible = false;
        gateRig.beaconRing.visible = false;
        gateRig.leftLeaf.rotation.y = 1.35;
        gateRig.rightLeaf.rotation.y = -1.35;
        levelGroup.add(gateRig.root);
      }

      const pillarGeo = new THREE.BoxGeometry(1.18, wallH + 0.35, 1.18);
      for (const [px, pz] of [
        [minWX, minWZ],
        [maxWX, minWZ],
        [minWX, maxWZ],
        [maxWX, maxWZ],
      ]) {
        const p = new THREE.Mesh(pillarGeo, mats.stoneWall);
        p.position.set(px, (wallH + 0.35) * 0.5, pz);
        p.castShadow = true;
        p.receiveShadow = true;
        levelGroup.add(p);
      }
    }

    // 2. Clean, Raised Curved Walkway + Bespoke Stepping Stones per Level!
    const pathMat = world.level === 4 ? mats.stoneWall : world.level === 5 ? mats.redTartan : mats.burlap;
    const smoothLoop = buildSmoothRibbonPath(world.patrolWaypoints, true, 1.08, 0.048, pathMat);
    levelGroup.add(smoothLoop);

    if (world.level === 1) {
      levelGroup.add(buildSteppingStones({ x: 375, y: 425 }, { x: 565, y: 435 }, 4, mats.burlap));
      levelGroup.add(buildSteppingStones({ x: 1325, y: 460 }, { x: 1325, y: 382 }, 2, mats.burlap));
      levelGroup.add(buildSteppingStones({ x: 675, y: 805 }, { x: 605, y: 865 }, 2, mats.burlap));
      levelGroup.add(buildSteppingStones({ x: 1125, y: 955 }, { x: 1315, y: 935 }, 4, mats.burlap));
      levelGroup.add(buildSteppingStones({ x: 1365, y: 660 }, { x: WALL_MAX_X - 45, y: 660 }, 8, mats.burlap));
    } else if (world.level === 2) {
      // Radial Fair Square spokes from Central Fountain to South Entry, North Bandstand, West Judge, East Market, & East Loch Gate!
      levelGroup.add(buildSteppingStones({ x: 1050, y: 1215 }, { x: 1050, y: 950 }, 5, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1050, y: 445 }, { x: 1050, y: 345 }, 2, pathMat));
      levelGroup.add(buildSteppingStones({ x: 760, y: 645 }, { x: 535, y: 535 }, 4, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1320, y: 700 }, { x: 1520, y: 690 }, 4, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1455, y: 955 }, { x: WALL_MAX_X - 45, y: 965 }, 6, pathMat));
    } else if (world.level === 3) {
      // West Trail -> Caber Ring, Nessie Kiosk, Long Pier, & South Castle Gate!
      levelGroup.add(buildSteppingStones({ x: WALL_MIN_X + 55, y: 690 }, { x: 560, y: 690 }, 6, pathMat));
      levelGroup.add(buildSteppingStones({ x: 610, y: 480 }, { x: 495, y: 350 }, 3, pathMat));
      levelGroup.add(buildSteppingStones({ x: 980, y: 430 }, { x: 980, y: 315 }, 2, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1120, y: 720 }, { x: 1235, y: 720 }, 2, pathMat));
      levelGroup.add(buildSteppingStones({ x: 920, y: 965 }, { x: 920, y: WALL_MAX_Y - 45 }, 5, pathMat));
    } else if (world.level === 4) {
      // Symmetrical Palace Courtyard spokes from South Gate up the Grand Carpet & out to Wings!
      levelGroup.add(buildSteppingStones({ x: 1050, y: 1215 }, { x: 1050, y: 785 }, 6, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1240, y: 660 }, { x: 1620, y: 660 }, 5, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1220, y: 455 }, { x: 1590, y: 345 }, 5, pathMat));
      levelGroup.add(buildSteppingStones({ x: 740, y: 565 }, { x: 390, y: 565 }, 5, pathMat));
    } else {
      // Level 5 East-West Airship Deck walkways connecting Stern Bridge -> Center Hatch -> East Launch Ramp!
      levelGroup.add(buildSteppingStones({ x: 450, y: 700 }, { x: 840, y: 700 }, 5, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1255, y: 700 }, { x: 1680, y: 700 }, 6, pathMat));
      levelGroup.add(buildSteppingStones({ x: 1050, y: 345 }, { x: 1050, y: 515 }, 3, pathMat));
    }

    // Scattered meadow flower tufts (levels 1–4)
    if (world.level !== 5) {
      const dotGeo = new THREE.SphereGeometry(0.11, 7, 6);
      const flowerCoords: [number, number][] = [
        [435, 650], [665, 515], [910, 320], [1185, 610], [1480, 560],
        [1040, 845], [990, 1080], [610, 745], [320, 625], [1345, 505],
        [1665, 530], [1740, 720], [1325, 1185], [485, 1210],
      ];
      for (let i = 0; i < flowerCoords.length; i++) {
        const [fx, fy] = flowerCoords[i];
        const fl = new THREE.Mesh(dotGeo, i % 2 === 0 ? mats.creamWool : mats.heatherBloom);
        fl.position.set(toThreeX(fx), 0.08, toThreeZ(fy));
        levelGroup.add(fl);
      }
    }

    // 3. Level-Specific Architecture & 4 Mini-Zones
    if (world.level === 1) {
      // Zone 1: Cottage & Porch
      cottageRig = createCottageMesh(mats);
      cottageRig.root.position.set(
        toThreeX(world.cottage.x + world.cottage.w * 0.5),
        0,
        toThreeZ(world.cottage.y + world.cottage.h * 0.5)
      );
      levelGroup.add(cottageRig.root);

      // Zone 2: Clothesline (Tartan Sweater + Mrs. McWool's Floral Shawl & Bonnet!)
      const lineSpan = (world.clothesline.rightX - world.clothesline.leftX) * WORLD_SCALE;
      clotheslineRig = createClotheslineRig(mats, lineSpan);
      clotheslineRig.root.position.set(
        toThreeX((world.clothesline.leftX + world.clothesline.rightX) * 0.5),
        0,
        toThreeZ(world.clothesline.y)
      );
      levelGroup.add(clotheslineRig.root);

      fallenSweaterGroup = new THREE.Group();
      const swMesh = createTartanSweaterMesh(mats, false);
      swMesh.rotation.x = Math.PI * 0.5;
      swMesh.position.set(0, 0.14, 0.48);
      fallenSweaterGroup.add(swMesh);
      fallenSweaterGroup.visible = false;
      levelGroup.add(fallenSweaterGroup);

      // Zone 3: Flush Garden Patch + Fences (flush y=0.04 so veggies sit crisply on top!)
      const gW = world.garden.w * WORLD_SCALE;
      const gD = world.garden.h * WORLD_SCALE;
      const gCx = toThreeX(world.garden.x + world.garden.w * 0.5);
      const gCz = toThreeZ(world.garden.y + world.garden.h * 0.5);

      const gardenFrame = new THREE.Mesh(new THREE.BoxGeometry(gW + 0.42, 0.09, gD + 0.42), mats.darkWood);
      gardenFrame.position.set(gCx, 0.045, gCz);
      gardenFrame.receiveShadow = true;
      levelGroup.add(gardenFrame);

      const gardenSoil = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.1, gD), mats.gardenSoil);
      gardenSoil.position.set(gCx, 0.055, gCz);
      gardenSoil.receiveShadow = true;
      levelGroup.add(gardenSoil);

      const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.25, 8);
      for (const fp of world.fencePosts) {
        const px = toThreeX(fp.x);
        const pz = toThreeZ(fp.y);
        const post = new THREE.Mesh(postGeo, mats.woodPlank);
        post.position.set(px, 0.625, pz);
        post.castShadow = true;
        post.receiveShadow = true;
        levelGroup.add(post);

        if (fp.hasNextRail && fp.nextX !== undefined && fp.nextY !== undefined) {
          const nx = toThreeX(fp.nextX);
          const nz = toThreeZ(fp.nextY);
          const dx = nx - px;
          const dz = nz - pz;
          const len = Math.hypot(dx, dz);
          const angle = -Math.atan2(dz, dx);
          for (const ry of [0.46, 0.92]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, 0.09), mats.darkWood);
            rail.position.set((px + nx) * 0.5, ry, (pz + nz) * 0.5);
            rail.rotation.y = angle;
            rail.castShadow = true;
            rail.receiveShadow = true;
            levelGroup.add(rail);
          }
        }
      }

      // Zone 4: Corduroy Pond + Lily Pads + Cattails + Wooden Dock
      const pondCx = toThreeX(world.pond.x);
      const pondCz = toThreeZ(world.pond.y);
      const pondRx = world.pond.rx * WORLD_SCALE;
      const pondRz = world.pond.ry * WORLD_SCALE;

      const pondBank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.14, 36), mats.pondBank);
      pondBank.position.set(pondCx, 0.03, pondCz);
      pondBank.scale.set(pondRx + 0.58, 1, pondRz + 0.52);
      pondBank.receiveShadow = true;
      levelGroup.add(pondBank);

      const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 36), mats.corduroyWater);
      pondWater.position.set(pondCx, 0.055, pondCz);
      pondWater.scale.set(pondRx, 1, pondRz);
      pondWater.receiveShadow = true;
      levelGroup.add(pondWater);

      const lilySpecs: [number, number, number, boolean][] = [
        [pondCx + 1.55, pondCz - 1.45, 0.58, true],
        [pondCx + 2.75, pondCz + 0.95, 0.52, false],
        [pondCx - 0.85, pondCz + 2.05, 0.62, true],
        [pondCx + 0.55, pondCz - 2.35, 0.46, false],
        [pondCx - 2.25, pondCz - 1.35, 0.5, true],
      ];
      for (let i = 0; i < lilySpecs.length; i++) {
        const [lx, lz, lr, hasFlower] = lilySpecs[i];
        const lg = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(lr, lr, 0.06, 14, 1, false, 0.25, Math.PI * 1.82),
          mats.lilyPad
        );
        pad.receiveShadow = true;
        lg.add(pad);
        if (hasFlower) {
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 6), mats.lilyFlower);
          fl.position.y = 0.14;
          fl.rotation.x = Math.PI;
          lg.add(fl);
          const center = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.goldBrass);
          center.position.y = 0.16;
          lg.add(center);
        }
        lg.position.set(lx, 0.15, lz);
        lg.rotation.y = i * 1.3;
        levelGroup.add(lg);
        lilyPads.push({ group: lg, phase: i * 1.45, baseY: 0.15 });
      }

      const reedStalkGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.35, 6);
      const reedHeadGeo = new THREE.CapsuleGeometry(0.08, 0.28, 6, 8);
      for (const a of [-0.55, -0.3, 0.35, 0.6, 1.15, 1.45, 2.15]) {
        const rg = new THREE.Group();
        const stalk = new THREE.Mesh(reedStalkGeo, mats.pineMid);
        stalk.position.y = 0.65;
        stalk.castShadow = true;
        const head = new THREE.Mesh(reedHeadGeo, mats.darkWood);
        head.position.y = 1.2;
        head.castShadow = true;
        rg.add(stalk, head);
        rg.position.set(pondCx + Math.cos(a) * (pondRx + 0.25), 0, pondCz + Math.sin(a) * (pondRz + 0.2));
        rg.rotation.z = Math.sin(a * 3) * 0.12;
        levelGroup.add(rg);
      }

      const dockW = world.pond.dock.w * WORLD_SCALE;
      const dockD = world.pond.dock.h * WORLD_SCALE;
      const dockCx = toThreeX(world.pond.dock.x + world.pond.dock.w * 0.5);
      const dockCz = toThreeZ(world.pond.dock.y + world.pond.dock.h * 0.5);

      const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(dockW, 0.2, dockD), mats.woodPlank);
      dockDeck.position.set(dockCx, 0.2, dockCz);
      dockDeck.castShadow = true;
      dockDeck.receiveShadow = true;
      levelGroup.add(dockDeck);

      const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.68, 8);
      for (const [bx, bz] of [
        [dockCx - dockW * 0.44, dockCz - dockD * 0.44],
        [dockCx + dockW * 0.44, dockCz - dockD * 0.44],
        [dockCx - dockW * 0.44, dockCz + dockD * 0.44],
        [dockCx + dockW * 0.44, dockCz + dockD * 0.44],
      ]) {
        const b = new THREE.Mesh(bollardGeo, mats.darkWood);
        b.position.set(bx, 0.34, bz);
        b.castShadow = true;
        levelGroup.add(b);
      }

      const signpost = createCrossroadsSignpostMesh(mats);
      signpost.position.set(toThreeX(965), 0, toThreeZ(650));
      levelGroup.add(signpost);

      // Level 1 Props: Shortbread Tin, Flat Cap, Brass Gate Key
      tinMesh = createShortbreadTinMesh(mats);
      capMesh = createFlatCapMesh(mats);
      keyMesh = createBrassKeyMesh(mats);
      keyMesh.visible = false;
      levelGroup.add(keyMesh);
    } else if (world.level === 2) {
      // ── LEVEL 2: THE HIGHLAND VILLAGE FAIR (Radial Town Square!) ──────────
      const table = createJudgeTableMesh(mats);
      table.position.set(
        toThreeX(world.cottage.x + world.cottage.w * 0.5),
        0,
        toThreeZ(world.cottage.y + world.cottage.h * 0.5)
      );
      levelGroup.add(table);

      // West Judge's Glowing Judging Carpet (roll a Giant Pumpkin from East Market here!)
      const judgeCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.08, 2.75), mats.redTartan);
      judgeCarpet.position.set(
        toThreeX(world.gadget.finaleX),
        0.05,
        toThreeZ(world.gadget.finaleY)
      );
      judgeCarpet.receiveShadow = true;
      levelGroup.add(judgeCarpet);

      bandstandRig = createBandstandRig(mats);
      bandstandRig.root.position.set(toThreeX(world.bandstand.x), 0, toThreeZ(world.bandstand.y));
      levelGroup.add(bandstandRig.root);

      // East Giant Pumpkin Market Patch + 2 Festive Market Stalls!
      const gW = world.garden.w * WORLD_SCALE;
      const gD = world.garden.h * WORLD_SCALE;
      const gCx = toThreeX(world.garden.x + world.garden.w * 0.5);
      const gCz = toThreeZ(world.garden.y + world.garden.h * 0.5);

      const patchBed = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.08, gD), mats.burlap);
      patchBed.position.set(gCx, 0.04, gCz);
      patchBed.receiveShadow = true;
      levelGroup.add(patchBed);

      const stall1 = createMarketStallMesh(mats);
      stall1.position.set(toThreeX(1605), 0, toThreeZ(505));
      const stall2 = createMarketStallMesh(mats);
      stall2.position.set(toThreeX(1795), 0, toThreeZ(505));
      levelGroup.add(stall1, stall2);

      // Central Wishing Fountain at the exact heart of the Fair Square!
      const fountain = createWishingFountainMesh(mats, world.pond.rx * WORLD_SCALE);
      fountain.position.set(toThreeX(world.pond.x), 0, toThreeZ(world.pond.y));
      levelGroup.add(fountain);

      // Radiating Fair Bunting Strings around the Town Square
      levelGroup.add(
        createBuntingStringMesh(mats, toThreeX(640), toThreeZ(420), toThreeX(1050), toThreeZ(310))
      );
      levelGroup.add(
        createBuntingStringMesh(mats, toThreeX(1050), toThreeZ(310), toThreeX(1470), toThreeZ(440))
      );
      levelGroup.add(
        createBuntingStringMesh(mats, toThreeX(560), toThreeZ(790), toThreeX(910), toThreeZ(990))
      );
      levelGroup.add(
        createBuntingStringMesh(mats, toThreeX(1190), toThreeZ(990), toThreeX(1540), toThreeZ(820))
      );

      tinMesh = createBerryPieMesh(mats);
      capMesh = createChefToqueMesh(mats);
    } else if (world.level === 3) {
      // ── LEVEL 3: LOCH WOOLNESS PIER & HIGHLAND GAMES (Eastern Coastline!) ─
      const table = createJudgeTableMesh(mats);
      table.position.set(
        toThreeX(world.cottage.x + world.cottage.w * 0.5),
        0,
        toThreeZ(world.cottage.y + world.cottage.h * 0.5)
      );
      levelGroup.add(table);

      costumeStationRig = createCostumeStationRig(mats, 'nessie');
      costumeStationRig.root.position.set(
        toThreeX(world.gadget.costumeX),
        0,
        toThreeZ(world.gadget.costumeY)
      );
      levelGroup.add(costumeStationRig.root);

      gadgetRig = createCaberArenaRig(mats);
      gadgetRig.root.position.set(toThreeX(world.gadget.x), 0, toThreeZ(world.gadget.y));
      levelGroup.add(gadgetRig.root);

      // Tartan Tourist Picnic Lawn in SW
      const gW = world.garden.w * WORLD_SCALE;
      const gD = world.garden.h * WORLD_SCALE;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.08, gD), mats.redTartan);
      blanket.position.set(
        toThreeX(world.garden.x + world.garden.w * 0.5),
        0.04,
        toThreeZ(world.garden.y + world.garden.h * 0.5)
      );
      blanket.receiveShadow = true;
      levelGroup.add(blanket);

      // Entire Eastern Flank: Loch Woolness Water + Long Wooden Pier + Pilings + Moored Boat!
      const pCx = toThreeX(world.pond.x);
      const pCz = toThreeZ(world.pond.y);
      const pRx = world.pond.rx * WORLD_SCALE;
      const pRz = world.pond.ry * WORLD_SCALE;
      const bank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.14, 36), mats.pondBank);
      bank.position.set(pCx, 0.03, pCz);
      bank.scale.set(pRx + 0.62, 1, pRz + 0.56);
      bank.receiveShadow = true;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 36), mats.corduroyWater);
      water.position.set(pCx, 0.06, pCz);
      water.scale.set(pRx, 1, pRz);
      water.receiveShadow = true;
      levelGroup.add(bank, water);

      const dockW = world.pond.dock.w * WORLD_SCALE;
      const dockD = world.pond.dock.h * WORLD_SCALE;
      const dockCx = toThreeX(world.pond.dock.x + world.pond.dock.w * 0.5);
      const dockCz = toThreeZ(world.pond.dock.y + world.pond.dock.h * 0.5);
      const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(dockW, 0.24, dockD), mats.woodPlank);
      dockDeck.position.set(dockCx, 0.22, dockCz);
      dockDeck.castShadow = true;
      dockDeck.receiveShadow = true;
      levelGroup.add(dockDeck);

      // Sturdy wooden pier bollards along the long pier
      const pierBollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.72, 8);
      for (const frac of [-0.45, 0, 0.45]) {
        for (const side of [-0.44, 0.44]) {
          const b = new THREE.Mesh(pierBollardGeo, mats.darkWood);
          b.position.set(dockCx + dockW * frac, 0.36, dockCz + dockD * side);
          b.castShadow = true;
          levelGroup.add(b);
        }
      }

      lochBoatGroup = createLochBoatMesh(mats);
      lochBoatGroup.position.set(pCx - 0.8, 0.08, pCz - 4.4);
      lochBoatGroup.rotation.y = -0.25;
      levelGroup.add(lochBoatGroup);

      levelGroup.add(
        createBuntingStringMesh(mats, toThreeX(440), toThreeZ(260), toThreeX(980), toThreeZ(255))
      );

      tinMesh = createHaggisTrophyMesh(mats);
      capMesh = createCaptainHatMesh(mats);
    } else if (world.level === 4) {
      // ── LEVEL 4: CASTLE MCFLUFF (Symmetrical Palace Courtyard & Grand Carpet!) ─
      const gatehouse = createCastleGatehouseMesh(mats);
      gatehouse.position.set(
        toThreeX(world.cottage.x + world.cottage.w * 0.5),
        0,
        toThreeZ(world.cottage.y + world.cottage.h * 0.5)
      );
      levelGroup.add(gatehouse);

      costumeStationRig = createCostumeStationRig(mats, 'royal');
      costumeStationRig.root.position.set(
        toThreeX(world.gadget.costumeX),
        0,
        toThreeZ(world.gadget.costumeY)
      );
      levelGroup.add(costumeStationRig.root);

      const throne = createRoyalThroneMesh(mats);
      throne.position.set(toThreeX(world.gadget.finaleX), 0, toThreeZ(world.gadget.finaleY));
      levelGroup.add(throne);

      // Extended Grand Royal Red Carpet Runner for Corgi Herding!
      const carpetRunner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 6.2), mats.royalVelvet);
      carpetRunner.position.set(toThreeX(1050), 0.055, toThreeZ(610));
      carpetRunner.receiveShadow = true;
      const carpetGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.06, 6.46), mats.goldBrass);
      carpetGoldTrim.position.set(toThreeX(1050), 0.04, toThreeZ(610));
      carpetGoldTrim.receiveShadow = true;
      levelGroup.add(carpetGoldTrim, carpetRunner);

      corgiCarpetRing = new THREE.Mesh(
        new THREE.RingGeometry(2.15, 2.42, 32),
        new THREE.MeshBasicMaterial({
          color: '#ffe07d',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );
      corgiCarpetRing.rotation.x = -Math.PI * 0.5;
      corgiCarpetRing.position.set(toThreeX(1050), 0.11, toThreeZ(615));
      levelGroup.add(corgiCarpetRing);

      gadgetRig = createBrassGongRig(mats);
      gadgetRig.root.position.set(toThreeX(world.gadget.x), 0, toThreeZ(world.gadget.y));
      levelGroup.add(gadgetRig.root);

      // Royal Tea Lawn Carpet in West Wing
      const gW = world.garden.w * WORLD_SCALE;
      const gD = world.garden.h * WORLD_SCALE;
      const teaMat = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.08, gD), mats.floralPink);
      teaMat.position.set(
        toThreeX(world.garden.x + world.garden.w * 0.5),
        0.04,
        toThreeZ(world.garden.y + world.garden.h * 0.5)
      );
      teaMat.receiveShadow = true;
      levelGroup.add(teaMat);

      // Castle Ornamental Moat Basin in SW
      const pCx = toThreeX(world.pond.x);
      const pCz = toThreeZ(world.pond.y);
      const pRx = world.pond.rx * WORLD_SCALE;
      const pRz = world.pond.ry * WORLD_SCALE;
      const moatCurb = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 0.24, 24), mats.stoneWall);
      moatCurb.position.set(pCx, 0.12, pCz);
      moatCurb.scale.set(pRx + 0.55, 1, pRz + 0.55);
      moatCurb.receiveShadow = true;
      const moatWater = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.26, 24), mats.corduroyWater);
      moatWater.position.set(pCx, 0.14, pCz);
      moatWater.scale.set(pRx, 1, pRz);
      moatWater.receiveShadow = true;
      levelGroup.add(moatCurb, moatWater);

      const dockW = world.pond.dock.w * WORLD_SCALE;
      const dockD = world.pond.dock.h * WORLD_SCALE;
      const drawbridge = new THREE.Mesh(new THREE.BoxGeometry(dockW, 0.24, dockD), mats.darkWood);
      drawbridge.position.set(
        toThreeX(world.pond.dock.x + world.pond.dock.w * 0.5),
        0.22,
        toThreeZ(world.pond.dock.y + world.pond.dock.h * 0.5)
      );
      drawbridge.castShadow = true;
      drawbridge.receiveShadow = true;
      levelGroup.add(drawbridge);

      // Level 4 -> 5 Golden Airship Hoist Rig (appears during castle_to_airship ascent!)
      airshipLiftRig = new THREE.Group();
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#ffe588',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const liftBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.05, 16, 18, 1, true), beamMat);
      liftBeam.position.y = 7.6;
      const hoistRope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 16, 8), mats.goldBrass);
      hoistRope.position.y = 8.4;
      const harnessRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 22), mats.goldBrass);
      harnessRing.rotation.x = Math.PI * 0.5;
      harnessRing.position.y = 0.72;
      const mooringBanner = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 8, 22), mats.redTartan);
      mooringBanner.rotation.x = Math.PI * 0.5;
      mooringBanner.position.y = 4.6;
      airshipLiftRig.add(liftBeam, hoistRope, harnessRing, mooringBanner);
      airshipLiftRig.userData.beamMat = beamMat;
      airshipLiftRig.visible = false;
      levelGroup.add(airshipLiftRig);

      tinMesh = createRoyalTeaTrayMesh(mats);
      capMesh = createPowderedWigMesh(mats);
    } else if (world.level === 5) {
      // ── LEVEL 5: THE GRAND TARTAN AIRSHIP (East-West Deck & REAL Open Sky Hatch!) ─
      const bridge = createAirshipBridgeMesh(mats);
      bridge.position.set(
        toThreeX(world.cottage.x + world.cottage.w * 0.5),
        0,
        toThreeZ(world.cottage.y + world.cottage.h * 0.5)
      );
      bridge.rotation.y = Math.PI * 0.5;
      levelGroup.add(bridge);

      costumeStationRig = createCostumeStationRig(mats, 'aviator');
      costumeStationRig.root.position.set(
        toThreeX(world.gadget.costumeX),
        0,
        toThreeZ(world.gadget.costumeY)
      );
      levelGroup.add(costumeStationRig.root);

      const skyRamp = createSkyRampMesh(mats);
      skyRamp.position.set(toThreeX(world.gadget.finaleX), 0, toThreeZ(world.gadget.finaleY));
      levelGroup.add(skyRamp);

      gadgetRig = createAirshipFoghornRig(mats);
      gadgetRig.root.position.set(toThreeX(world.gadget.x), 0, toThreeZ(world.gadget.y));
      levelGroup.add(gadgetRig.root);

      const gW = world.garden.w * WORLD_SCALE;
      const gD = world.garden.h * WORLD_SCALE;
      const cargoMat = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.08, gD), mats.burlap);
      cargoMat.position.set(
        toThreeX(world.garden.x + world.garden.w * 0.5),
        0.04,
        toThreeZ(world.garden.y + world.garden.h * 0.5)
      );
      cargoMat.receiveShadow = true;
      levelGroup.add(cargoMat);

      // Gleaming Brass-Rimmed OPEN CENTER Sky Drop Hatch (no solid floor blocking the drop!)
      const pCx = toThreeX(world.pond.x);
      const pCz = toThreeZ(world.pond.y);
      const pR = world.pond.rx * WORLD_SCALE;
      const hatchRim = new THREE.Mesh(new THREE.TorusGeometry(pR, 0.34, 12, 32), mats.goldBrass);
      hatchRim.rotation.x = Math.PI * 0.5;
      hatchRim.position.set(pCx, 0.22, pCz);
      const innerCoaming = new THREE.Mesh(
        new THREE.TorusGeometry(pR - 0.16, 0.14, 10, 32),
        mats.darkWood
      );
      innerCoaming.rotation.x = Math.PI * 0.5;
      innerCoaming.position.set(pCx, 0.04, pCz);
      levelGroup.add(hatchRim, innerCoaming);

      // Decorative brass hatch rivets around the open rim
      const rivetGeo = new THREE.SphereGeometry(0.11, 8, 6);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const riv = new THREE.Mesh(rivetGeo, mats.goldBrass);
        riv.position.set(pCx + Math.cos(a) * pR, 0.44, pCz + Math.sin(a) * pR);
        levelGroup.add(riv);
      }

      tinMesh = createMegaShortbreadMesh(mats);
      capMesh = createAviatorGogglesHatMesh(mats);
    } else if (world.level === 6) {
      // ── LEVEL 6: SKY HIGHLANDS — SKY-BELL, HARVEST MOON, RINGS, BALLOONS, BARON ─
      gadgetRig = createSkyBellSpireMesh(mats);
      gadgetRig.root.position.set(toThreeX(world.gadget.x), 0, toThreeZ(world.gadget.y));
      levelGroup.add(gadgetRig.root);

      moonArchRig = createHarvestMoonArchMesh(mats);
      moonArchRig.root.position.set(
        toThreeX(world.gadget.finaleX),
        0,
        toThreeZ(world.gadget.finaleY)
      );
      levelGroup.add(moonArchRig.root);

      for (const ring of world.skyRings) {
        const rr = createSkyRingMesh(mats);
        rr.root.position.set(toThreeX(ring.x), 2.15, toThreeZ(ring.y));
        rr.root.rotation.y = -ring.yaw;
        levelGroup.add(rr.root);
        skyRingRigs.set(ring.id, rr);
      }

      for (const balloon of world.skyBalloons) {
        const bm = createSkyBalloonMesh(mats, balloon.colorIndex);
        bm.position.set(toThreeX(balloon.x), 2.1, toThreeZ(balloon.y));
        levelGroup.add(bm);
        skyBalloonMeshes.set(balloon.id, bm);
      }

      skyBaronRig = createSkyBaronBiplaneRig(mats);
      levelGroup.add(skyBaronRig.root);
    }

    // Shared Golden Beacon Ring (Level 2 Judging Carpet + Levels 3-5 Finale Stage!)
    if (world.level >= 2 && world.level <= 5) {
      finaleBeaconRing = new THREE.Mesh(
        new THREE.RingGeometry(1.45, 1.82, 26),
        new THREE.MeshBasicMaterial({
          color: '#ffe07d',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        })
      );
      finaleBeaconRing.rotation.x = -Math.PI * 0.5;
      finaleBeaconRing.position.set(
        toThreeX(world.gadget.finaleX),
        world.level === 3 ? 0.38 : 0.12,
        toThreeZ(world.gadget.finaleY)
      );
      finaleBeaconRing.visible = world.level === 2;
      levelGroup.add(finaleBeaconRing);
    }

    // Shared Secret Golden Thistle Collectible (1 hidden per chapter!)
    goldenThistleMesh = createGoldenThistleMesh(mats);
    goldenThistleMesh.position.set(
      toThreeX(world.goldenThistle.x),
      toThreeY(world.goldenThistle.z),
      toThreeZ(world.goldenThistle.y)
    );
    goldenThistleMesh.visible = !world.goldenThistle.collected;
    levelGroup.add(goldenThistleMesh);

    // Attach tin & cap initially to Antagonist
    if (tinMesh) {
      farmerRig.heldTinSlot.add(tinMesh);
      tinParentIsFarmer = true;
    }
    if (capMesh) {
      farmerRig.wornCapSlot.add(capMesh);
      capParentIsFarmer = true;
    }

    // Hide Spots, Yard Trees/Hedges/Lanterns, and Kickable Props
    for (const spot of world.hideSpots) {
      const m =
        spot.kind === 'hay'
          ? createHayBaleMesh(mats)
          : spot.kind === 'rope'
            ? createRopePileMesh(mats)
            : spot.kind === 'topiary'
              ? createTopiaryPlinthMesh(mats)
              : spot.kind === 'cloud'
                ? createCloudPuffSpotMesh(mats)
                : createHeatherBushMesh(mats);
      const spotY = world.level === 6 ? 1.55 : 0;
      m.position.set(toThreeX(spot.x), spotY, toThreeZ(spot.y));
      if (world.level === 6) {
        m.scale.setScalar(1.3);
      }
      levelGroup.add(m);
      hideMeshes.set(spot.id, m);
    }
    for (const tree of world.trees) {
      const m =
        tree.kind === 'hedge'
          ? createManicuredHedgeMesh(mats)
          : tree.kind === 'cloudPillar'
            ? createSkyRiggingPillarMesh(mats)
            : createFeltTreeMesh(mats, tree.kind);
      m.position.set(toThreeX(tree.x), 0, toThreeZ(tree.y));
      m.scale.setScalar(tree.scale);
      levelGroup.add(m);
      treeMeshes.set(tree.id, m);
    }
    for (const v of world.veggies) {
      if (v.giant) {
        // Colossal Giant Prize Pumpkin wrapped in a center-pivoted rollPivot for crisp 3D rolling!
        const wrapper = new THREE.Group();
        const rollPivot = new THREE.Group();
        const giantScale = 2.35;
        const centerH = 0.78;
        rollPivot.position.y = centerH;

        const pumpkin = createPumpkinMesh(mats);
        pumpkin.scale.setScalar(giantScale);
        pumpkin.position.y = -centerH;
        rollPivot.add(pumpkin);

        // First-Prize Blue & Gold Rosette pinned to the Giant Pumpkin!
        const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), mats.goldBrass);
        rosette.rotation.z = Math.PI * 0.5;
        rosette.position.set(0.84, 0.12, 0);
        const ribbonGem = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mats.royalVelvet);
        ribbonGem.position.set(0.89, 0.12, 0);
        rollPivot.add(rosette, ribbonGem);

        wrapper.add(rollPivot);
        wrapper.userData.rollPivot = rollPivot;
        wrapper.position.set(toThreeX(v.x), 0.04, toThreeZ(v.y));
        levelGroup.add(wrapper);
        veggieMeshes.set(v.id, wrapper);
        continue;
      }

      const m =
        v.kind === 'pumpkin'
          ? createPumpkinMesh(mats)
          : v.kind === 'turnip'
            ? createTurnipMesh(mats)
            : v.kind === 'thermos'
              ? createThermosMesh(mats)
              : v.kind === 'teapot'
                ? createTeapotMesh(mats)
                : v.kind === 'sandbag'
                  ? createSandbagMesh(mats)
                  : createCabbageMesh(mats);
      m.position.set(toThreeX(v.x), 0.06, toThreeZ(v.y));
      levelGroup.add(m);
      veggieMeshes.set(v.id, m);
    }

    // Villagers, Tourists, Royal Guards (with live vision cones!), Corgis & Clockwork Sheep!
    for (const vil of world.villagers) {
      const rig = createVillagerRig(mats, vil.role);
      rig.root.position.set(toThreeX(vil.x), 0, toThreeZ(vil.y));
      rig.root.scale.setScalar(vil.scale);
      levelGroup.add(rig.root);
      villagerRigs.set(vil.id, rig);

      if (vil.role === 'guard' && world.level === 4) {
        const gConeGeo = new THREE.CircleGeometry(172 * WORLD_SCALE, 20, -0.65, 1.3);
        gConeGeo.rotateX(-Math.PI * 0.5);
        const gConeMat = new THREE.MeshBasicMaterial({
          color: '#f5b84c',
          transparent: true,
          opacity: 0.17,
          depthWrite: false,
        });
        const gCone = new THREE.Mesh(gConeGeo, gConeMat);
        gCone.position.set(toThreeX(vil.x), 0.085, toThreeZ(vil.y));
        levelGroup.add(gCone);
        guardSightCones.set(vil.id, gCone);
      }
    }
  };

  // ── Follow Camera ──────────────────────────────────────────────────────────
  const camTarget = new THREE.Vector3(
    toThreeX(initialWorld.cow.x),
    0.75,
    toThreeZ(initialWorld.cow.y)
  );
  const camDesiredTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();

  const getCamOffset = (aspect: number): [number, number] => {
    if (aspect < 0.85) return [14.8, 15.6];
    return [12.4, 13.4];
  };

  const snapCameraToWorld = (world: WorldState) => {
    const [offY, offZ] = getCamOffset(camera.aspect);
    if (!world.started) {
      const heroX = toThreeX(world.cow.x);
      const heroZ = toThreeZ(world.cow.y);
      const desktopShiftX = camera.aspect >= 1.15 ? -3.1 : 0;
      const mobileShiftZ = camera.aspect < 1.15 ? 2.4 : 0;
      camTarget.set(
        heroX + desktopShiftX,
        world.level === 6 ? 2.15 : 0.95,
        heroZ + mobileShiftZ
      );
      camPos.set(
        camTarget.x + 2.8,
        camTarget.y + (camera.aspect >= 1.15 ? 7.6 : 9.4),
        camTarget.z + (camera.aspect >= 1.15 ? 11.4 : 13.0)
      );
    } else {
      camTarget.set(toThreeX(world.cow.x), 0.75, toThreeZ(world.cow.y));
      camPos.set(camTarget.x, camTarget.y + offY, camTarget.z + offZ);
    }
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    keyLight.target.position.copy(camTarget);
    keyLight.position.set(camTarget.x - 16, 26, camTarget.z + 18);
  };

  buildLevelEnvironment(initialWorld);
  snapCameraToWorld(initialWorld);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  // ── Frame Sync: WorldState → 3D Rigs, Props, & 12fps Stop-Motion ──────────
  const syncFromWorld = (world: WorldState, dt: number): SyncFrameResult => {
    if (currentLevelBuilt !== world.level) {
      buildLevelEnvironment(world);
      snapCameraToWorld(world);
    }

    const t = world.time;
    const qt = Math.floor(t * 12) / 12;

    // 1. Angus (sync live skin first so Menu skin switcher updates immediately!)
    angusRig.applySkin(world.cowSkin);
    const cow = world.cow;
    const cowX = toThreeX(cow.x);
    const cowZ = toThreeZ(cow.y);
    const cowSpeed = Math.hypot(cow.vx, cow.vy);
    const cowMoving = cowSpeed > 8;
    const qCowWalk = Math.floor(cow.walkCycle * 3.6) / 3.6;

    const cowFlightY = toThreeY(cow.flightZ ?? 0);
    const inTakeoff = world.transitionMode === 'airship_takeoff';
    const inCastleLift = world.transitionMode === 'castle_to_airship';
    const inMoonLeap = world.transitionMode === 'moon_leap';
    const airborne =
      world.level === 6 || inMoonLeap || (inTakeoff && (cow.flightZ ?? 0) > 40);

    angusRig.root.position.set(cowX, cowFlightY, cowZ);
    angusRig.root.rotation.y = -cow.yaw;

    const charging = cow.chargeTimer > 0;
    const mooRatio = Math.min(1, cow.mooTimer / 0.56);
    const mooPulse = cow.mooTimer > 0 ? Math.sin(mooRatio * Math.PI) : 0;
    const inhale = cow.mooCharge;

    let bodyY = 0;
    let sx = 1;
    let sy = 1;
    let sz = 1;

    if (airborne && !cow.cowmouflaged) {
      bodyY = Math.sin(t * 6.5) * 0.1;
    } else if (inCastleLift) {
      bodyY = Math.sin(t * 5.2) * 0.12;
    } else if (cow.cowmouflaged) {
      bodyY = -0.22 + Math.sin(qt * 2.5) * 0.025;
      sx = 1.07;
      sy = 0.84;
      sz = 1.08;
    } else if (charging) {
      bodyY = Math.abs(Math.sin(qCowWalk * 1.8)) * 0.18;
      sx = 1.12;
      sy = 0.9;
      sz = 0.94;
    } else if (mooPulse > 0.01) {
      bodyY = mooPulse * 0.24;
      sx = 1 - mooPulse * 0.1;
      sy = 1 + mooPulse * 0.18;
      sz = 1 + mooPulse * 0.12;
    } else if (cowMoving) {
      bodyY = Math.abs(Math.sin(qCowWalk)) * 0.14;
    } else {
      bodyY = Math.sin(qt * 2.6) * 0.025;
    }

    // Mega-Moo Inhale Puff Pose!
    if (inhale > 0.04) {
      sx *= 1 + inhale * 0.18;
      sy *= 1 + inhale * 0.16;
      sz *= 1 + inhale * 0.22;
      bodyY += inhale * 0.1;
    }

    angusRig.bodyPivot.position.y = bodyY;
    angusRig.bodyPivot.scale.set(sx, sy, sz);
    angusRig.bodyPivot.rotation.z = airborne
      ? inMoonLeap
        ? 0.34
        : charging
          ? 0.12
          : 0.18
      : inCastleLift
        ? Math.sin(t * 4.2) * 0.07
        : charging
          ? -0.14
          : mooPulse * 0.08 + inhale * 0.22;
    angusRig.bodyPivot.rotation.x =
      world.level === 6 || inMoonLeap
        ? (cow.bankAngle ?? 0) + (cow.barrelRoll ?? 0)
        : airborne
          ? Math.sin(t * 4.2) * 0.18
          : 0;

    const stride = airborne || inCastleLift || cow.cowmouflaged ? 0 : charging ? 0.85 : cowMoving ? 0.58 : 0;
    const swing = airborne
      ? 0.42
      : inCastleLift
        ? Math.sin(t * 9) * 0.28
        : Math.sin(qCowWalk * (charging ? 1.65 : 1.0)) * stride;
    angusRig.legs[0].rotation.z = swing;
    angusRig.legs[3].rotation.z = swing;
    angusRig.legs[1].rotation.z = airborne ? 0.42 : -swing;
    angusRig.legs[2].rotation.z = airborne ? 0.42 : -swing;

    const legScaleY = cow.cowmouflaged ? 0.52 : 1.0;
    for (const leg of angusRig.legs) leg.scale.y = legScaleY;

    angusRig.headPivot.rotation.z = airborne
      ? 0.18
      : charging
        ? -0.58
        : mooPulse > 0.01
          ? 0.28 * mooPulse
          : Math.sin(qt * 3.1) * 0.04;

    angusRig.bangsPivot.rotation.z =
      mooPulse > 0.02
        ? 1.32 * mooPulse
        : airborne
          ? 0.35
          : charging
            ? 0.26
            : Math.sin(qCowWalk) * (cowMoving ? 0.09 : 0.02);

    angusRig.jawMesh.scale.set(0.85, 0.15 + mooPulse * 1.15, 0.9 + mooPulse * 0.25);

    const earBob = mooPulse * 0.38 + (airborne ? 0.35 : cowMoving ? Math.sin(qCowWalk) * 0.15 : 0);
    angusRig.earLeft.rotation.x = 0.35 - earBob;
    angusRig.earRight.rotation.x = -0.35 + earBob;
    angusRig.tailPivot.rotation.y = Math.sin(qt * (cowMoving || airborne ? 10 : 4)) * 0.35;

    angusRig.haySprigs.visible = cow.cowmouflaged && (cow.hideKind === 'hay' || cow.hideKind === 'rope');
    angusRig.heatherBlooms.visible = cow.cowmouflaged && cow.hideKind === 'heather';
    angusRig.topiarySprigs.visible = cow.cowmouflaged && cow.hideKind === 'topiary';
    angusRig.cloudSprigs.visible = cow.cowmouflaged && cow.hideKind === 'cloud';

    // Sync Angus's active disguise (Missus, Nessie, Royal, Aviator) & swap out cowbell collar!
    const isMissus = cow.disguisedAsMissus || cow.disguise === 'missus';
    const isNessie = cow.disguise === 'nessie';
    const isRoyal = cow.disguise === 'royal';
    const isAviator = cow.disguise === 'aviator';

    angusRig.collarGroup.visible = !isMissus && !isNessie && !isRoyal && !isAviator;

    angusRig.missusDisguise.visible = isMissus;
    const bonnetObj = angusRig.missusDisguise.userData.bonnet as THREE.Object3D | undefined;
    if (bonnetObj) bonnetObj.visible = isMissus;

    angusRig.nessieDisguise.visible = isNessie;
    const nessieHead = angusRig.nessieDisguise.userData.headProp as THREE.Object3D | undefined;
    if (nessieHead) nessieHead.visible = isNessie;

    angusRig.royalDisguise.visible = isRoyal;
    const royalHead = angusRig.royalDisguise.userData.headProp as THREE.Object3D | undefined;
    if (royalHead) royalHead.visible = isRoyal;

    angusRig.aviatorDisguise.visible = isAviator;
    const aviatorHead = angusRig.aviatorDisguise.userData.headProp as THREE.Object3D | undefined;
    if (aviatorHead) aviatorHead.visible = isAviator;

    // 2. Farmer / Fair Judge / Baron Von Wool Biplane (Level 6)
    const farmer = world.farmer;
    const fX = toThreeX(farmer.x);
    const fZ = toThreeZ(farmer.y);
    const farmerVisible = world.level !== 6 && (!farmer.insideCottage || farmer.peekTimer > 0);
    farmerRig.root.visible = farmerVisible;

    if (world.level === 6 && skyBaronRig) {
      const baronPanicked = farmer.mode === 'STARTLED' || farmer.mode === 'PANIC';
      skyBaronRig.root.visible = true;
      skyBaronRig.root.position.set(
        fX,
        2.05 + Math.sin(t * 3.8) * 0.18 + toThreeY(farmer.jumpZ),
        fZ
      );
      skyBaronRig.root.rotation.y = -farmer.yaw;
      skyBaronRig.propellerPivot.rotation.x += dt * (baronPanicked ? 14 : 36);
      skyBaronRig.bodyPivot.rotation.x = baronPanicked
        ? Math.sin(t * 22) * 0.55
        : Math.sin(t * 2.4) * 0.12;
      skyBaronRig.bodyPivot.rotation.z = baronPanicked ? Math.cos(t * 16) * 0.24 : 0;
      skyBaronRig.scarfTail.rotation.y = Math.sin(t * 18) * 0.35;
    }

    if (farmerVisible) {
      const fMoving = Math.hypot(farmer.vx, farmer.vy) > 8;
      const qFarmWalk = Math.floor(farmer.walkCycle * 3.6) / 3.6;

      farmerRig.root.position.set(fX, toThreeY(farmer.jumpZ), fZ);
      farmerRig.root.rotation.y = -farmer.yaw;

      const panicked =
        farmer.mode === 'STARTLED' || farmer.mode === 'PANIC' || farmer.mode === 'DISMAY';
      const annoyed = farmer.annoyedTimer > 0;
      const fixing = farmer.fixTimer > 0;

      const fBounce = panicked
        ? Math.abs(Math.sin(qt * 16)) * 0.14
        : fMoving
          ? Math.abs(Math.sin(qFarmWalk)) * 0.1
          : Math.sin(qt * 2.4) * 0.02;
      farmerRig.bodyPivot.position.y = fBounce;
      farmerRig.bodyPivot.rotation.z = fixing
        ? -0.34 + Math.sin(qt * 14) * 0.08
        : panicked
          ? Math.sin(qt * 18) * 0.12
          : 0;

      const fSwing = fMoving ? Math.sin(qFarmWalk) * (panicked ? 0.72 : 0.48) : 0;
      farmerRig.leftLeg.rotation.z = fSwing;
      farmerRig.rightLeg.rotation.z = -fSwing;

      if (panicked) {
        const flail = Math.sin(qt * 18) * 0.45;
        farmerRig.leftArm.rotation.set(-0.35, 0, 2.55 + flail);
        farmerRig.rightArm.rotation.set(0.35, 0, 2.55 - flail);
      } else if (fixing) {
        const reach = Math.sin(qt * 14) * 0.28;
        farmerRig.leftArm.rotation.set(0.15, 0, 1.05 + reach);
        farmerRig.rightArm.rotation.set(-0.15, 0, 1.05 - reach);
      } else if (farmer.mode === 'SHOO') {
        const shooWave = Math.sin(qt * 14) * 0.55;
        farmerRig.leftArm.rotation.set(0, 0, 1.55 + shooWave);
        farmerRig.rightArm.rotation.set(0, 0, farmer.hasTin ? 1.15 : 1.55 - shooWave);
      } else if (farmer.hasTin) {
        farmerRig.leftArm.rotation.set(0.24, 0, 1.12);
        farmerRig.rightArm.rotation.set(-0.24, 0, 1.12);
      } else {
        farmerRig.leftArm.rotation.set(0, 0, -fSwing * 0.75);
        farmerRig.rightArm.rotation.set(0, 0, fSwing * 0.75);
      }

      farmerRig.scarfTail.rotation.z = -0.35 - (fMoving ? 0.35 : 0.08) + Math.sin(qt * 9) * 0.15;

      const flushTarget = annoyed ? Math.min(1, farmer.annoyedTimer / 0.4) : 0;
      farmerRig.headMat.color.copy(SKIN_NORMAL).lerp(SKIN_ANNOYED, flushTarget);

      const angryBrow = annoyed || farmer.mode === 'SHOO';
      farmerRig.browLeft.rotation.x = angryBrow ? 0.42 : panicked ? -0.32 : 0.06;
      farmerRig.browRight.rotation.x = angryBrow ? -0.42 : panicked ? 0.32 : -0.06;
      farmerRig.browLeft.position.y = panicked ? 0.19 : 0.15;
      farmerRig.browRight.position.y = panicked ? 0.19 : 0.15;
      farmerRig.hairTuft.visible = !farmer.hasCap;
    }

    const showSight =
      !farmer.insideCottage &&
      (farmer.mode === 'PATROL' || farmer.mode === 'SHOO') &&
      world.started &&
      !world.victory;
    sightCone.visible = showSight;
    if (showSight) {
      sightCone.position.set(fX, world.level === 6 ? 1.85 : 0.072, fZ);
      sightCone.rotation.y = -farmer.lookAngle;
      const coneLenScale = (world.level === 6 ? 1.12 : 1.0) * (world.hardMode ? 1.3 : 1.0);
      const coneWidthScale = world.hardMode ? 1.42 : 1.0;
      sightCone.scale.set(coneLenScale, 1, coneWidthScale);
      const suspicious = farmer.suspicion > 0.04;
      sightMat.color.set(
        farmer.mode === 'SHOO'
          ? '#e84c38'
          : suspicious
            ? '#f6b23a'
            : world.hardMode
              ? '#ffb870'
              : world.level === 6
                ? '#ffe999'
                : '#fff5da'
      );
      sightMat.opacity =
        farmer.mode === 'SHOO'
          ? 0.28
          : suspicious
            ? 0.24 + farmer.suspicion * 0.1
            : world.level === 6
              ? 0.2
              : 0.14;
    }

    // Animate Hidden Secret Golden Thistle collectible!
    if (goldenThistleMesh) {
      const gt = world.goldenThistle;
      goldenThistleMesh.visible = !gt.collected;
      if (!gt.collected) {
        const baseY = toThreeY(gt.z);
        goldenThistleMesh.position.set(
          toThreeX(gt.x),
          baseY + Math.sin(t * 2.8 + gt.bobPhase) * 0.16,
          toThreeZ(gt.y)
        );
        goldenThistleMesh.rotation.y = t * 1.15 + gt.bobPhase;
        const halo = goldenThistleMesh.getObjectByName('thistleHalo') as THREE.Mesh | undefined;
        if (halo) {
          const hs = 1 + Math.sin(t * 4.2) * 0.14;
          halo.scale.setScalar(hs);
        }
      }
    }

    // 2b. Animate Level 2 Villagers at 12fps Stop-Motion Cadence!
    for (const vil of world.villagers) {
      const rig = villagerRigs.get(vil.id);
      if (!rig) continue;
      const vx = toThreeX(vil.x);
      const vz = toThreeZ(vil.y);
      const vSpd = Math.hypot(vil.vx, vil.vy);
      const vMoving = vSpd > 8;
      const qWalk = Math.floor(vil.walkCycle * 3.6) / 3.6;

      rig.root.position.set(vx, toThreeY(vil.jumpZ), vz);
      rig.root.rotation.y = -vil.yaw;

      const panicked = vil.panicTimer > 0;
      const cheering = vil.cheerTimer > 0;
      const bounce = panicked
        ? Math.abs(Math.sin(qt * 16)) * 0.14
        : cheering
          ? Math.abs(Math.sin(qt * 12)) * 0.12
          : vMoving
            ? Math.abs(Math.sin(qWalk)) * 0.08
            : Math.sin(qt * (vil.role === 'piper' ? 5.6 : 2.5) + vil.homeX) * 0.03;

      rig.bodyPivot.position.y = bounce;
      rig.bodyPivot.rotation.z =
        vil.role === 'piper' && !panicked ? Math.sin(qt * 4.2) * 0.08 : panicked ? Math.sin(qt * 16) * 0.1 : 0;

      const legSwing = vMoving ? Math.sin(qWalk) * (panicked ? 0.68 : 0.44) : 0;
      rig.leftLeg.rotation.z = legSwing;
      rig.rightLeg.rotation.z = -legSwing;

      if (rig.root.userData.isQuadruped) {
        // Animate quadruped front legs & spinning Clockwork Sheep brass wind-up key!
        rig.leftArm.rotation.z = -legSwing;
        rig.rightArm.rotation.z = legSwing;
        const keyPivot = rig.root.userData.windupKey as THREE.Object3D | undefined;
        if (keyPivot) {
          keyPivot.rotation.y = t * (vil.woundUp ? 18.0 : vMoving || cheering ? 7.5 : 2.5);
        }
      } else if (panicked || cheering) {
        const wave = Math.sin(qt * 18) * 0.42;
        rig.leftArm.rotation.set(-0.3, 0, 2.45 + wave);
        rig.rightArm.rotation.set(0.3, 0, 2.45 - wave);
      } else if (vil.role === 'piper') {
        rig.leftArm.rotation.set(0.25, 0, 0.95);
        rig.rightArm.rotation.set(-0.2, 0, 0.85 + Math.sin(qt * 8) * 0.12);
      } else {
        rig.leftArm.rotation.set(0, 0, -legSwing * 0.65);
        rig.rightArm.rotation.set(0, 0, legSwing * 0.65);
      }

      // Sync Level 4 Royal Guard live vision cone!
      const gCone = guardSightCones.get(vil.id);
      if (gCone) {
        const showGuardCone = world.started && !world.victory && !panicked;
        gCone.visible = showGuardCone;
        if (showGuardCone) {
          gCone.position.set(vx, 0.088, vz);
          gCone.rotation.y = -vil.yaw;
          gCone.scale.set(world.hardMode ? 1.28 : 1.0, 1, world.hardMode ? 1.35 : 1.0);
          const mat = gCone.material as THREE.MeshBasicMaterial;
          if (cow.disguise === 'royal') {
            mat.color.set('#73cf8c');
            mat.opacity = 0.11;
          } else {
            mat.color.set(world.hardMode ? '#f06e48' : '#f5b84c');
            mat.opacity = 0.22;
          }
        }
      }
    }

    // 3. Prize Shortbread Tin (L1) / Prize Berry Pie (L2) / Haggis Trophy / Tea Tray / Mega Shortbread
    const tin = world.tin;
    if (tinMesh) {
      if (tin.heldByFarmer) {
        if (!tinParentIsFarmer) {
          farmerRig.heldTinSlot.add(tinMesh);
          tinParentIsFarmer = true;
        }
        tinMesh.visible = true;
        tinMesh.scale.setScalar(1);
        tinMesh.position.set(0, -0.14, 0);
        tinMesh.rotation.set(0, 0, 0);
        tinHintRing.visible = false;
      } else {
        if (tinParentIsFarmer) {
          levelGroup.add(tinMesh);
          tinParentIsFarmer = false;
        }
        const tx = toThreeX(tin.x);
        const tz = toThreeZ(tin.y);
        if (world.level === 5 && tin.inPond) {
          // Plunge downward through the open Center Sky Hatch toward the clouds below!
          const dropY = (tin.dropDepth ?? 0) * WORLD_SCALE;
          tinMesh.visible = dropY < 16.5;
          tinMesh.position.set(tx, 0.12 - dropY, tz);
          tinMesh.rotation.set(dropY * 1.4, -tin.rot, dropY * 0.95);
          tinMesh.scale.setScalar(Math.max(0.16, 1 - dropY / 18));
        } else {
          tinMesh.visible = true;
          tinMesh.scale.setScalar(1);
          const waterBaseY = tin.inPond ? (world.level === 2 ? 0.34 : 0.14) : 0.06;
          const bob = tin.inPond ? Math.sin(t * 3.4 + tin.bobPhase) * 0.05 : 0;
          tinMesh.position.set(tx, waterBaseY + toThreeY(tin.z) + bob, tz);
          tinMesh.rotation.set(
            tin.inPond ? Math.sin(t * 2.5) * 0.14 : 0,
            -tin.rot,
            tin.inPond ? Math.cos(t * 2.1) * 0.12 : 0
          );
        }

        tinHintRing.visible = !tin.inPond;
        if (!tin.inPond) {
          tinHintRing.position.set(tx, 0.06, tz);
          tinHintRing.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
        }
      }
    }

    // 4. Flat Cap (L1) / Chef Toque (L2 — floats in fountain!) / Captain Hat / Powdered Wig / Goggles
    const cap = world.cap;
    if (capMesh) {
      if (cap.wornByFarmer) {
        if (!capParentIsFarmer) {
          farmerRig.wornCapSlot.add(capMesh);
          capParentIsFarmer = true;
        }
        capMesh.position.set(0, 0, 0);
        capMesh.rotation.set(0, 0, -0.06);
      } else {
        if (capParentIsFarmer) {
          levelGroup.add(capMesh);
          capParentIsFarmer = false;
        }
        const capBaseY = cap.inPond ? (world.level === 2 ? 0.34 : 0.14) : 0.06;
        const capBob = cap.inPond ? Math.sin(t * 3.1 + (cap.bobPhase ?? 0)) * 0.05 : 0;
        capMesh.position.set(toThreeX(cap.x), capBaseY + toThreeY(cap.z) + capBob, toThreeZ(cap.y));
        capMesh.rotation.set(
          cap.inPond ? Math.sin(t * 2.3) * 0.18 : 0,
          -cap.rot,
          cap.inPond ? Math.cos(t * 2.0) * 0.15 : cap.z > 4 ? cap.rot * 0.45 : 0
        );
      }
    }

    // 5. Level 1 Specific: Cottage Door, Clothesline, Brass Gate Key, & Meadow Gate
    if (world.level === 1) {
      if (cottageRig) {
        cottageRig.doorPivot.rotation.y = -world.cottage.doorOpen * 1.45;
        const showPorchBeacon =
          world.todos.finaleUnlocked && world.cow.disguisedAsMissus && !world.todos.getGateKey;
        cottageRig.porchGlow.visible = showPorchBeacon;
        if (showPorchBeacon) {
          cottageRig.porchGlow.scale.setScalar(1 + Math.sin(t * 4.5) * 0.12);
        }
      }

      if (clotheslineRig && fallenSweaterGroup) {
        const cl = world.clothesline;
        const breeze = Math.sin(qt * 2.8) * 0.12 + cl.sway * 0.35;
        clotheslineRig.sockLeft.rotation.x = breeze * 1.2;
        clotheslineRig.sockRight.rotation.x = -breeze * 1.1;

        clotheslineRig.hangingDressPivot.visible = cl.dressHanging;
        if (cl.dressHanging) {
          clotheslineRig.hangingDressPivot.rotation.x = breeze * 1.05;
          const finalePulse = world.todos.finaleUnlocked ? 1 + Math.sin(t * 5) * 0.07 : 1;
          clotheslineRig.hangingDressPivot.scale.setScalar(finalePulse);
        }

        clotheslineRig.hangingSweaterPivot.visible = cl.sweaterHanging;
        if (cl.sweaterHanging) {
          clotheslineRig.hangingSweaterPivot.rotation.x = breeze;
          clotheslineRig.hangingSweaterPivot.rotation.z = Math.sin(qt * 2.1) * 0.05;
          fallenSweaterGroup.visible = false;
        } else {
          fallenSweaterGroup.visible = true;
          fallenSweaterGroup.position.set(
            toThreeX(cl.sweaterX),
            0.05 + toThreeY(cl.sweaterZ),
            toThreeZ(cl.sweaterY)
          );
          fallenSweaterGroup.rotation.set(
            cl.sweaterZ > 6 ? cl.sweaterRot * 0.6 : 0,
            -cl.sweaterRot,
            0
          );
        }
      }

      // Brass Gate Key sync (on grass vs proudly carried in Angus's snout!)
      const key = world.key;
      if (keyMesh) {
        keyMesh.visible = key.visible;
        if (key.visible && key.carriedByCow) {
          if (!keyParentIsCow) {
            angusRig.heldKeySlot.add(keyMesh);
            keyParentIsCow = true;
          }
          keyMesh.position.set(0, 0, 0);
          keyMesh.rotation.set(0, Math.PI * 0.5, 0);
          keyHintRing.visible = false;
        } else if (key.visible) {
          if (keyParentIsCow) {
            levelGroup.add(keyMesh);
            keyParentIsCow = false;
          }
          const kx = toThreeX(key.x);
          const kz = toThreeZ(key.y);
          keyMesh.position.set(kx, 0.14 + toThreeY(key.z), kz);
          keyMesh.rotation.set(0, t * 2.4, 0);
          keyHintRing.visible = true;
          keyHintRing.position.set(kx, 0.07, kz);
          keyHintRing.scale.setScalar(1 + Math.sin(t * 6) * 0.14);
        } else {
          keyHintRing.visible = false;
        }
      }

      // Meadow Gate leaves + padlock + beacon
      if (gateRig) {
        const g = world.gate;
        gateRig.padlock.visible = !g.unlocked;
        gateRig.leftLeaf.rotation.y = g.openProgress * 1.45;
        gateRig.rightLeaf.rotation.y = -g.openProgress * 1.45;
        gateRig.beaconRing.visible = cow.hasGateKey || g.unlocked;
        if (gateRig.beaconRing.visible) {
          gateRig.beaconRing.scale.setScalar(1 + Math.sin(t * 4.8) * 0.12);
        }
      }
    } else if (world.level === 2) {
      if (bandstandRig) {
        const w = world.bandstand.drumWobble;
        if (w > 0.01) {
          bandstandRig.drumPivot.rotation.z = Math.sin(t * 34) * w * 0.34;
          bandstandRig.drumPivot.scale.set(1 + w * 0.14, 1 - w * 0.08, 1 + w * 0.14);
        } else {
          bandstandRig.drumPivot.rotation.z = 0;
          bandstandRig.drumPivot.scale.set(1, 1, 1);
        }
      }
      if (finaleBeaconRing) {
        const showJudgeCarpet = !world.todos.pumpkinOnTable;
        finaleBeaconRing.visible = showJudgeCarpet;
        if (showJudgeCarpet) {
          finaleBeaconRing.scale.setScalar(1 + Math.sin(t * 4.8) * 0.1);
        }
      }
      // Level 2 East Loch Trail Exit Gate swings open once Fair is completed!
      if (gateRig) {
        const g = world.gate;
        gateRig.padlock.visible = !g.unlocked;
        gateRig.leftLeaf.rotation.y = g.openProgress * 1.45;
        gateRig.rightLeaf.rotation.y = -g.openProgress * 1.45;
        gateRig.beaconRing.visible = g.unlocked;
        if (g.unlocked) {
          gateRig.beaconRing.scale.setScalar(1 + Math.sin(t * 4.8) * 0.12);
        }
      }
      keyHintRing.visible = false;
    } else {
      // Levels 3, 4, 5 Interactive Gadget, Costume Station, Finale Beacon, Exit Gate, Airship Hoist & Deck Tilt!
      keyHintRing.visible = false;
      const g = world.gadget;

      // Level 3 South Castle Road Exit Gate swings open once Loch Woolness Hoax is completed!
      if (world.level === 3 && gateRig) {
        const gt = world.gate;
        gateRig.padlock.visible = !gt.unlocked;
        gateRig.leftLeaf.rotation.y = gt.openProgress * 1.45;
        gateRig.rightLeaf.rotation.y = -gt.openProgress * 1.45;
        gateRig.beaconRing.visible = gt.unlocked;
        if (gt.unlocked) {
          gateRig.beaconRing.scale.setScalar(1 + Math.sin(t * 4.8) * 0.12);
        }
      }

      // Level 4 -> 5 Golden Airship Hoist Rig rises with Her Royal Cow-ness!
      if (world.level === 4 && airshipLiftRig) {
        const lifting = world.transitionMode === 'castle_to_airship';
        airshipLiftRig.visible = lifting;
        if (lifting) {
          airshipLiftRig.position.set(cowX, cowFlightY, cowZ);
          airshipLiftRig.rotation.y = t * 1.1;
        }
      }

      if (gadgetRig) {
        gadgetRig.beaconRing.visible = !g.activated;
        if (!g.activated) {
          gadgetRig.beaconRing.scale.setScalar(1 + Math.sin(t * 4.5) * 0.08);
        }
        if (world.level === 3) {
          // Caber Log topples sideways & bounces!
          const targetRot = g.activated ? 1.46 : Math.sin(t * 2.2) * 0.03;
          gadgetRig.actionPivot.rotation.z = THREE.MathUtils.damp(
            gadgetRig.actionPivot.rotation.z,
            targetRot,
            8,
            dt
          );
        } else if (world.level === 4) {
          // Brass Dinner Gong swings wildly when bonked/mooed!
          gadgetRig.actionPivot.rotation.x = Math.sin(t * 24) * g.wobble * 0.55;
        } else if (world.level === 5) {
          // Giant Foghorn pulses & shakes when blasted!
          const s = 1 + g.wobble * 0.18 * Math.abs(Math.sin(t * 28));
          gadgetRig.actionPivot.scale.set(s, 1 + g.wobble * 0.1, s);
          gadgetRig.actionPivot.rotation.z = Math.sin(t * 32) * g.wobble * 0.16;
        } else if (world.level === 6) {
          // North Brass Sky-Bell swings exuberantly when rung!
          gadgetRig.actionPivot.rotation.z =
            Math.sin(t * 22) * g.wobble * 0.62 + (g.activated ? Math.sin(t * 4) * 0.08 : 0);
        }
      }

      if (corgiCarpetRing && world.level === 4) {
        const needCorgis = world.todos.corgisOnCarpet < 3;
        corgiCarpetRing.visible = needCorgis;
        if (needCorgis) {
          corgiCarpetRing.scale.setScalar(1 + Math.sin(t * 3.8) * 0.07);
        }
      }

      if (costumeStationRig) {
        costumeStationRig.costumeProp.visible = !g.costumeTaken;
        if (!g.costumeTaken) {
          costumeStationRig.costumeProp.position.y = Math.sin(t * 3.5) * 0.06;
        }
        const highlightCostume = !g.costumeTaken && (world.todos.finaleUnlocked || world.started);
        costumeStationRig.beaconRing.visible = highlightCostume;
        if (highlightCostume) {
          costumeStationRig.beaconRing.scale.setScalar(1 + Math.sin(t * 5) * 0.1);
        }
      }

      if (finaleBeaconRing) {
        const showFinale = g.costumeTaken && !g.finalePerformed;
        finaleBeaconRing.visible = showFinale;
        if (showFinale) {
          finaleBeaconRing.scale.setScalar(1 + Math.sin(t * 5.2) * 0.12);
        }
      }

      if (lochBoatGroup) {
        lochBoatGroup.position.y = 0.08 + Math.sin(t * 2.1) * 0.06;
        lochBoatGroup.rotation.z = Math.sin(t * 1.6) * 0.045;
      }

      if (world.level === 5) {
        levelGroup.rotation.z = g.deckTilt;
        if (skyCloudsGroup) {
          skyCloudsGroup.position.x = Math.sin(t * 0.18) * 2.2;
        }
      } else if (world.level === 6) {
        if (skyCloudsGroup) {
          skyCloudsGroup.position.x = Math.sin(t * 0.16) * 2.6;
        }
        if (twilightStarsGroup) {
          twilightStarsGroup.rotation.y = t * 0.025;
        }
        if (moonArchRig) {
          const highlightMoon = world.todos.finaleUnlocked && !g.finalePerformed;
          moonArchRig.beaconRing.visible = highlightMoon;
          if (highlightMoon) {
            moonArchRig.beaconRing.scale.setScalar(1 + Math.sin(t * 5.4) * 0.14);
          }
        }
        // Animate Level 6 Golden Sky Rings!
        for (const ring of world.skyRings) {
          const rr = skyRingRigs.get(ring.id);
          if (!rr) continue;
          rr.root.position.y = 2.15 + Math.sin(t * 2.4 + ring.x * 0.01) * 0.18;
          rr.ringPivot.rotation.z += dt * (0.9 + ring.spinBoost * 7.5);
          if (ring.passed) {
            rr.innerGlowMat.color.set('#6be8a8');
            rr.innerGlowMat.opacity = 0.16;
          } else {
            rr.innerGlowMat.color.set('#ffe07d');
            rr.innerGlowMat.opacity = 0.24 + Math.sin(t * 4.2) * 0.08;
          }
        }
        // Animate Level 6 Tartan Hot-Air Balloons!
        for (const b of world.skyBalloons) {
          const bm = skyBalloonMeshes.get(b.id);
          if (!bm) continue;
          bm.position.set(
            toThreeX(b.x),
            2.15 + Math.sin(t * 2.2 + b.bobPhase) * 0.28,
            toThreeZ(b.y)
          );
          if (b.wobble > 0.01) {
            bm.rotation.z = Math.sin(t * 22) * b.wobble * 0.28;
            bm.scale.set(
              1 + b.wobble * 0.14,
              1 - b.wobble * 0.1,
              1 + b.wobble * 0.14
            );
          } else {
            bm.rotation.z = Math.sin(t * 1.4 + b.bobPhase) * 0.06;
            bm.scale.set(1, 1, 1);
          }
        }
      }
    }

    // 6. Hide Spots
    for (const spot of world.hideSpots) {
      const m = hideMeshes.get(spot.id);
      if (!m) continue;
      const baseScale = world.level === 6 ? 1.3 : 1;
      if (spot.wobble > 0.01) {
        m.rotation.z = Math.sin(t * 28) * spot.wobble * 0.14;
        m.scale.set(
          baseScale * (1 + spot.wobble * 0.07),
          baseScale * (1 - spot.wobble * 0.05),
          baseScale * (1 + spot.wobble * 0.07)
        );
      } else {
        m.rotation.z = 0;
        m.scale.setScalar(baseScale);
      }
    }

    // 7. Swaying Yard Felt Trees
    for (const tree of world.trees) {
      const m = treeMeshes.get(tree.id);
      if (!m) continue;
      const sway = Math.sin(qt * 2.1 + tree.phase) * 0.045;
      const shiv = tree.shiver > 0 ? Math.sin(t * 36) * tree.shiver * 0.09 : 0;
      m.rotation.z = sway + shiv;
    }

    // 8. Plump Felt Turnips, Cabbages, Giant Rolling Pumpkin (L2), & Falling Sandbags (L5)!
    for (const v of world.veggies) {
      const m = veggieMeshes.get(v.id);
      if (!m) continue;

      if (v.giant) {
        m.visible = true;
        m.position.set(toThreeX(v.x), 0.04, toThreeZ(v.y));
        m.rotation.set(0, -(v.rollHeading ?? Math.PI), 0);
        const rollPivot = m.userData.rollPivot as THREE.Object3D | undefined;
        if (rollPivot) {
          rollPivot.rotation.z = -(v.rollAngle ?? 0);
        }
        continue;
      }

      if (world.level === 5 && v.inPond) {
        // Sandbags plunge straight down through the open Center Sky Hatch toward the clouds below!
        const dropY = (v.dropDepth ?? 0) * WORLD_SCALE;
        m.visible = dropY < 16.5;
        m.position.set(toThreeX(v.x), 0.1 - dropY, toThreeZ(v.y));
        m.rotation.set(dropY * 1.35, -v.rot, dropY * 0.9);
        m.scale.setScalar(Math.max(0.16, 1 - dropY / 18));
        continue;
      }

      m.visible = true;
      m.scale.setScalar(1);
      const baseY = v.inPond ? (world.level === 2 ? 0.3 : 0.1) : 0.06;
      const bob = v.inPond ? Math.sin(t * 3.1 + v.bobPhase) * 0.05 : 0;
      m.position.set(toThreeX(v.x), baseY + toThreeY(v.z) + bob, toThreeZ(v.y));
      m.rotation.set(
        v.inPond ? Math.sin(t * 2.4 + v.bobPhase) * 0.18 : Math.sin(v.rot) * 0.22,
        -v.rot,
        Math.cos(v.rot) * 0.14
      );
    }

    // 9. Bobbing Pond Lily Pads (Level 1)
    for (const lp of lilyPads) {
      lp.group.position.y = lp.baseY + Math.sin(t * 2.2 + lp.phase) * 0.03;
      lp.group.rotation.z = Math.sin(t * 1.7 + lp.phase) * 0.05;
    }

    // 10. Pooled 3D Particles
    let sIdx = 0;
    let rIdx = 0;
    let cIdx = 0;

    for (const p of world.particles) {
      const lifeRatio = Math.max(0, Math.min(1, p.life / p.maxLife));
      const px = toThreeX(p.x);
      const py = Math.max(0.08, toThreeY(p.z));
      const pz = toThreeZ(p.y);

      if (p.kind === 'mooRing' || p.kind === 'ripple') {
        if (rIdx >= ringPool.length) continue;
        const rm = ringPool[rIdx++];
        rm.visible = true;
        const rippleY = world.level === 2 ? 0.42 : 0.16;
        rm.position.set(px, p.kind === 'ripple' ? rippleY : Math.max(0.75, py), pz);
        rm.scale.setScalar(Math.max(0.15, p.size * WORLD_SCALE));
        const mat = rm.material as THREE.MeshBasicMaterial;
        mat.color.set(p.color);
        mat.opacity = lifeRatio * 0.72;
      } else if (p.kind === 'confetti' || p.kind === 'chargeLines') {
        if (cIdx >= chipPool.length) continue;
        const cm = chipPool[cIdx++];
        cm.visible = true;
        cm.position.set(px, py + 0.15, pz);
        cm.rotation.set(p.rot * 0.7, p.rot, p.rot * 0.5);
        cm.scale.setScalar(Math.max(0.08, p.size * WORLD_SCALE * 0.75));
        const mat = cm.material as THREE.MeshStandardMaterial;
        mat.color.set(p.color);
        mat.opacity = lifeRatio;
      } else {
        if (sIdx >= spherePool.length) continue;
        const sm = spherePool[sIdx++];
        sm.visible = true;
        sm.position.set(px, py, pz);
        const sc = Math.max(0.06, p.size * WORLD_SCALE * (p.kind === 'smoke' ? 0.85 : 0.78));
        sm.scale.set(sc, p.kind === 'sweat' ? sc * 1.45 : sc, sc);
        const mat = sm.material as THREE.MeshStandardMaterial;
        TMP_COLOR.set(p.color);
        mat.color.copy(TMP_COLOR);
        mat.opacity = p.kind === 'smoke' ? lifeRatio * 0.45 : Math.min(1, lifeRatio * 1.15);
      }
    }

    for (let i = sIdx; i < spherePool.length; i++) spherePool[i].visible = false;
    for (let i = rIdx; i < ringPool.length; i++) ringPool[i].visible = false;
    for (let i = cIdx; i < chipPool.length; i++) chipPool[i].visible = false;

    // 11. Floating Sunlit Wool / Dust Motes
    const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < Math.min(moteCount, world.dustMotes.length); i++) {
      const m = world.dustMotes[i];
      posAttr.setXYZ(
        i,
        toThreeX(m.x),
        moteHeights[i] + Math.sin(t * 1.3 + m.phase) * 0.25,
        toThreeZ(m.y)
      );
    }
    posAttr.needsUpdate = true;

    // 12. Smooth Zoomed-In 3D Follow Camera (or Cozy Orbit on Main Menu!) + Dynamic Shadow Centering
    const [offY, offZ] = getCamOffset(camera.aspect);
    if (!world.started) {
      // Hero Diorama Showcase Camera: frames Angus & chapter setpiece in the open right/upper viewport!
      const sway = Math.sin(t * 0.24) * 0.42;
      const isWide = camera.aspect >= 1.15;
      const anchorX =
        world.level === 6
          ? toThreeX(cow.x * 0.65 + 1050 * 0.35)
          : toThreeX(cow.x * 0.72 + 940 * 0.28);
      const anchorZ =
        world.level === 6
          ? toThreeZ(cow.y * 0.65 + 680 * 0.35)
          : toThreeZ(cow.y * 0.72 + 640 * 0.28);
      const desktopShiftX = isWide ? -3.1 : 0;
      const mobileShiftZ = isWide ? 0.35 : 2.5;
      camDesiredTarget.set(
        anchorX + desktopShiftX,
        world.level === 6 ? 2.15 : 0.95,
        anchorZ + mobileShiftZ
      );
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 3.6, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 3.6, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 3.6, dt);

      const radius = isWide ? 11.8 : 13.6;
      const height = isWide ? (world.level === 6 ? 7.0 : 7.6) : 9.4;
      const desiredCamX = camTarget.x + Math.sin(sway + 0.24) * radius;
      const desiredCamY = camTarget.y + height + Math.sin(t * 0.38) * 0.35;
      const desiredCamZ = camTarget.z + Math.cos(sway + 0.24) * radius;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 3.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 3.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 3.2, dt);
      camera.lookAt(camTarget);
    } else if (world.transitionMode === 'moon_leap') {
      // Majestic "Cow Jumped Over the Moon" Camera!
      camDesiredTarget.set(cowX + 0.8, 1.8 + cowFlightY * 0.72, cowZ);
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 4.4, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 4.4, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 4.4, dt);
      camera.position.set(
        camTarget.x - 5.2,
        camTarget.y + offY * 0.56,
        camTarget.z + offZ * 1.28
      );
      camera.lookAt(camTarget);
    } else if (world.transitionMode === 'airship_takeoff') {
      // Heroic Fly-Off Camera: tracks Aviator Angus soaring eastward off the East Bow into the clouds!
      camDesiredTarget.set(cowX + 1.8, 0.85 + cowFlightY * 0.82, cowZ);
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 4.8, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 4.8, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 4.8, dt);
      camera.position.set(
        camTarget.x - 4.2,
        camTarget.y + offY * 0.72,
        camTarget.z + offZ * 1.15
      );
      camera.lookAt(camTarget);
    } else if (world.transitionMode === 'castle_to_airship') {
      // Regal Ascent Camera: tilts up watching Her Royal Cow-ness hoist skyward toward the Airship!
      camDesiredTarget.set(cowX, 0.85 + cowFlightY * 0.72, cowZ);
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 4.6, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 4.6, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 4.6, dt);
      camera.position.set(
        camTarget.x,
        Math.max(5.5, camTarget.y + offY * 0.68),
        camTarget.z + offZ * 1.05
      );
      camera.lookAt(camTarget);
    } else if (world.peekOverview) {
      // Tabletop Diorama Overview Peek: smoothly pulls back like leaning over a miniature craft table!
      camDesiredTarget.set(0, world.level === 6 ? 1.8 : 0.6, 0.2);
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 5.2, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 5.2, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 5.2, dt);

      const overH = camera.aspect < 1.0 ? 37.5 : 29.5;
      const overZ = camera.aspect < 1.0 ? 25.5 : 20.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, camTarget.x, 5.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, overH, 5.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, overZ, 5.2, dt);
      camera.lookAt(camTarget);
    } else {
      const lookAheadX = cow.vx * WORLD_SCALE * (world.level === 6 ? 0.36 : 0.3);
      const lookAheadZ = cow.vy * WORLD_SCALE * (world.level === 6 ? 0.3 : 0.24);
      camDesiredTarget.set(
        THREE.MathUtils.clamp(cowX + lookAheadX, minWX + 5.0, maxWX - 4.5),
        world.level === 6 ? 1.85 : 0.75,
        THREE.MathUtils.clamp(cowZ + lookAheadZ, minWZ + 4.5, maxWZ - 4.5)
      );
      camTarget.x = THREE.MathUtils.damp(camTarget.x, camDesiredTarget.x, 5.8, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, camDesiredTarget.y, 5.8, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, camDesiredTarget.z, 5.8, dt);

      const shakeMag = world.screenShake * WORLD_SCALE * 0.8;
      const shakeX = shakeMag > 0.001 ? Math.sin(t * 62) * shakeMag : 0;
      const shakeY = shakeMag > 0.001 ? Math.cos(t * 74) * shakeMag * 0.65 : 0;

      const flyPullY = world.level === 6 ? 1.7 : 0;
      const flyPullZ = world.level === 6 ? 1.6 : 0;
      const desiredCamX = camTarget.x + shakeX;
      const desiredCamY = camTarget.y + offY + flyPullY + shakeY;
      const desiredCamZ = camTarget.z + offZ + flyPullZ;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 7.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 7.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 7.5, dt);
      camera.lookAt(camTarget.x + shakeX * 0.4, camTarget.y, camTarget.z);
    }

    keyLight.target.position.set(camTarget.x, 0, camTarget.z);
    keyLight.position.set(camTarget.x - 16, 26, camTarget.z + 18);

    // 13. Project Character Speech Bubbles to Screen Space (rendered ABOVE the To-Do list in React!)
    camera.updateMatrixWorld();
    const callouts: ProjectedCallout[] = [];
    const pushProjected = (
      id: string,
      worldX: number,
      worldY: number,
      worldZ: number,
      text: string,
      variant: CalloutVariant,
      speaker?: string,
      clampToScreen = false
    ) => {
      PROJ_VEC.set(worldX, worldY, worldZ).project(camera);
      if (PROJ_VEC.z > 1) return; // behind camera
      let sx = (PROJ_VEC.x * 0.5 + 0.5) * viewW;
      let sy = (-PROJ_VEC.y * 0.5 + 0.5) * viewH;
      if (clampToScreen) {
        const padX = Math.min(130, viewW * 0.28);
        sx = THREE.MathUtils.clamp(sx, padX, viewW - padX);
        sy = THREE.MathUtils.clamp(sy, 54, viewH - 96);
      } else {
        if (sx < -60 || sx > viewW + 60 || sy < -40 || sy > viewH + 40) return;
        sx = THREE.MathUtils.clamp(sx, 86, viewW - 86);
        sy = THREE.MathUtils.clamp(sy, 52, viewH - 92);
      }
      callouts.push({ id, speaker, text, variant, x: sx, y: sy });
    };

    if (!world.started && cow.mooTimer > 0.18) {
      pushProjected(
        'cow',
        cowX,
        2.55 + cowFlightY,
        cowZ,
        world.cowSkin === 'starlight'
          ? 'STARLIGHT MOOO!!'
          : world.cowSkin === 'golden'
            ? 'GOLDEN MOOO!!'
            : 'MOOO!!',
        world.cowSkin === 'starlight' || world.cowSkin === 'golden' ? 'gold' : 'cream'
      );
    }

    if (world.started) {
      // Angus status / Moo / Mega-Moo / Inhale bubble
      if (cow.megaMooTimer > 0.15) {
        pushProjected('cow', cowX, 2.75 + cowFlightY, cowZ, 'MEGA-MOOO!!', 'gold');
      } else if (cow.mooCharge > 0.25) {
        pushProjected('cow', cowX, 2.48 + cowFlightY, cowZ, 'Mmmm...', 'gold');
      } else if (cow.mooTimer > 0.22) {
        const mooText =
          cow.disguise === 'nessie'
            ? 'ROAR-MOOO!!'
            : cow.disguise === 'royal'
              ? 'ROYAL MOOO!!'
              : cow.disguise === 'aviator'
                ? 'TALLY-MOOO!!'
                : cow.disguisedAsMissus
                  ? 'Ahem... Mooo!'
                  : 'MOOO!!';
        pushProjected('cow', cowX, 2.55 + cowFlightY, cowZ, mooText, 'cream');
      } else if (cow.cowmouflaged) {
        const hideLabel =
          cow.hideKind === 'topiary'
            ? 'Royal Topiary Statue'
            : cow.hideKind === 'cloud'
              ? 'Cloud-mouflaged'
              : 'Cowmouflaged';
        pushProjected('cow', cowX, 2.35 + cowFlightY, cowZ, hideLabel, 'cowmo');
      } else if (cow.hasGateKey) {
        pushProjected('cow', cowX, 2.6, cowZ, 'Got Gate Key! → East Gate', 'gold');
      }

      // Antagonist words — clamped onto screen & rendered ABOVE To-Do list!
      const speakerName =
        world.level === 2
          ? 'Fair Judge'
          : world.level === 3
            ? 'Capt. MacMist'
            : world.level === 4
              ? 'Lady McFluff'
              : world.level === 5
                ? 'Prof. Woolsworth'
                : world.level === 6
                  ? 'Baron Von Wool'
                  : 'Farmer';

      const antagonistY = (world.level === 6 ? 4.4 : 2.85) + toThreeY(farmer.jumpZ);
      if (farmer.suspicion > 0.06 && farmer.mode === 'PATROL') {
        pushProjected(
          'farmer-suspicion',
          fX,
          antagonistY + 0.15,
          fZ,
          farmer.suspicion > 0.62 ? '??' : '?',
          'gold',
          undefined,
          true
        );
      } else if (farmer.calloutText && farmer.calloutTimer > 0) {
        const alertStyle =
          farmer.annoyedTimer > 0 ||
          farmer.mode === 'STARTLED' ||
          farmer.mode === 'PANIC' ||
          farmer.mode === 'DISMAY' ||
          farmer.mode === 'SHOO';
        pushProjected(
          'farmer',
          fX,
          antagonistY,
          fZ,
          farmer.calloutText,
          alertStyle ? 'alert' : farmer.insideCottage ? 'gold' : 'cream',
          speakerName,
          true
        );
      } else if (farmer.annoyedTimer > 0 && !farmer.insideCottage) {
        pushProjected('farmer-bang', fX, antagonistY, fZ, '!', 'alert');
      }

      // Villagers / Tourists / Royal Guards / Corgis / Clockwork Sheep bubbles
      for (const vil of world.villagers) {
        if (vil.calloutText && vil.calloutTimer > 0) {
          pushProjected(
            vil.id,
            toThreeX(vil.x),
            2.45 * vil.scale + toThreeY(vil.jumpZ),
            toThreeZ(vil.y),
            vil.calloutText,
            vil.panicTimer > 0 ? 'alert' : vil.cheerTimer > 0 ? 'gold' : 'villager',
            vil.name
          );
        }
      }

      // Level 1, 2, & 3 Exit Gate Indicators!
      if (world.level === 1 && gateRig) {
        const g = world.gate;
        if (g.unlocked) {
          pushProjected('gate', maxWX - 0.6, 3.85, toThreeZ(g.y), 'Open! Trot Through → Fair', 'gold', undefined, true);
        } else if (g.hintTimer > 0) {
          pushProjected('gate', maxWX - 0.8, 3.65, toThreeZ(g.y), 'Locked! Need Gate Key', 'alert');
        } else if (cow.hasGateKey) {
          pushProjected('gate', maxWX - 0.8, 3.65, toThreeZ(g.y), 'Unlock Gate! →', 'gold', undefined, true);
        }
      } else if (world.level === 2 && gateRig) {
        const g = world.gate;
        if (g.unlocked) {
          pushProjected('gate', maxWX - 0.6, 3.85, toThreeZ(g.y), 'Open! Trot Through → Loch Woolness!', 'gold', undefined, true);
        } else if (g.hintTimer > 0) {
          pushProjected('gate', maxWX - 0.8, 3.65, toThreeZ(g.y), 'Locked! Finish Fair To-Do!', 'alert');
        }
      } else if (world.level === 3 && gateRig) {
        const g = world.gate;
        if (g.unlocked) {
          pushProjected('gate', toThreeX(g.x), 3.85, maxWZ - 0.6, 'Open! Trot Through → Castle McFluff!', 'gold', undefined, true);
        } else if (g.hintTimer > 0) {
          pushProjected('gate', toThreeX(g.x), 3.65, maxWZ - 0.8, 'Locked! Finish Loch To-Do!', 'alert');
        }
      }

      // Level 2 Judging Carpet + Giant Pumpkin prompts!
      if (world.level === 2 && !world.todos.pumpkinOnTable) {
        pushProjected(
          'judge-carpet',
          toThreeX(world.gadget.finaleX),
          1.8,
          toThreeZ(world.gadget.finaleY),
          'Roll Giant Pumpkin Here!',
          'gold'
        );
        const giantPump = world.veggies.find((v) => v.giant);
        if (giantPump && Math.hypot(giantPump.x - 1680, giantPump.y - 695) < 90) {
          pushProjected(
            'giant-pumpkin',
            toThreeX(giantPump.x),
            2.35,
            toThreeZ(giantPump.y),
            'Push & Roll Slowly → Carpet',
            'gold'
          );
        }
      }

      // Level 3 Nessie Suit Kiosk prompt so players know they can grab it right away to photobomb tourists!
      if (world.level === 3 && !world.gadget.costumeTaken) {
        pushProjected(
          'nessie-kiosk',
          toThreeX(world.gadget.costumeX),
          2.2,
          toThreeZ(world.gadget.costumeY),
          'Nessie Suit Kiosk!',
          'gold'
        );
      }

      // Level 4 Red Carpet Corgi Herding prompt!
      if (
        world.level === 4 &&
        world.todos.corgisOnCarpet < 3 &&
        (world.todos.ringGong || world.villagers.some((u) => u.role === 'corgi' && u.followingCow))
      ) {
        pushProjected(
          'corgi-carpet',
          toThreeX(1050),
          1.7,
          toThreeZ(615),
          `Lead Corgis Here! (${world.todos.corgisOnCarpet}/3)`,
          'gold'
        );
      }

      // Levels 3, 4, 5, 6 Finale Stage golden prompt!
      if (
        world.level >= 3 &&
        world.gadget.costumeTaken &&
        !world.gadget.finalePerformed &&
        (world.level !== 6 || world.todos.finaleUnlocked)
      ) {
        const stageText =
          world.level === 3
            ? 'Moo on Pier Tip for Nessie Hoax!'
            : world.level === 4
              ? 'Moo at Velvet Throne!'
              : world.level === 5
                ? 'Moo on East Bow Launch Ramp!'
                : 'Soar & Moo Over the Harvest Moon!';
        pushProjected(
          'finale-stage',
          toThreeX(world.gadget.finaleX),
          world.level === 6 ? 5.2 : 2.6,
          toThreeZ(world.gadget.finaleY),
          stageText,
          'gold',
          undefined,
          world.level === 6
        );
      }

      if (world.level === 6 && !world.todos.ringSkyBell) {
        pushProjected(
          'sky-bell',
          toThreeX(world.gadget.x),
          4.8,
          toThreeZ(world.gadget.y),
          'Ring Brass Sky-Bell!',
          'gold'
        );
      }
    }

    // 14. Smart Off-Screen Edge Compass Pointers & Tabletop Map Peek Pins!
    const edgeMarkers: EdgeMarker[] = [];
    if (world.started && !world.victory) {
      const pushEdgeTarget = (
        id: string,
        label: string,
        wx: number,
        wy: number,
        wz: number,
        kind: 'goal' | 'thistle' = 'goal',
        alwaysInPeek = true
      ) => {
        PROJ_VEC.set(wx, wy, wz).project(camera);
        let sx = (PROJ_VEC.x * 0.5 + 0.5) * viewW;
        let sy = (-PROJ_VEC.y * 0.5 + 0.5) * viewH;
        const behind = PROJ_VEC.z > 1;
        if (behind) {
          sx = viewW - sx;
          sy = viewH - sy;
        }
        const marginX = 56;
        const marginTop = 76;
        const marginBottom = 88;
        const onScreen =
          !behind &&
          sx >= marginX &&
          sx <= viewW - marginX &&
          sy >= marginTop &&
          sy <= viewH - marginBottom;

        if (onScreen && !(world.peekOverview && alwaysInPeek)) return;

        if (onScreen) {
          edgeMarkers.push({ id, label, x: sx, y: sy, angle: 0, onScreen: true, kind });
          return;
        }

        const cx = viewW * 0.5;
        const cy = viewH * 0.5;
        const dx = sx - cx;
        const dy = sy - cy;
        const angle = Math.atan2(dy, dx);
        const halfW = Math.max(40, cx - marginX);
        const halfHTop = Math.max(40, cy - marginTop);
        const halfHBot = Math.max(40, viewH - marginBottom - cy);
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const tx = Math.abs(cosA) > 0.001 ? halfW / Math.abs(cosA) : 1e6;
        const ty =
          Math.abs(sinA) > 0.001 ? (sinA < 0 ? halfHTop : halfHBot) / Math.abs(sinA) : 1e6;
        const tEdge = Math.min(tx, ty);
        edgeMarkers.push({
          id,
          label,
          x: cx + cosA * tEdge,
          y: cy + sinA * tEdge,
          angle,
          onScreen: false,
          kind,
        });
      };

      const peek = world.peekOverview;

      if (world.level === 1) {
        if (peek && !world.todos.pullSweater) {
          const clX = (world.clothesline.leftX + world.clothesline.rightX) * 0.5;
          pushEdgeTarget('l1-line', 'Clothesline', toThreeX(clX), 1.8, toThreeZ(world.clothesline.y));
        }
        if (peek && world.todos.turnipsInPond < 3) {
          pushEdgeTarget('l1-pond', 'Pond', toThreeX(world.pond.x), 0.6, toThreeZ(world.pond.y));
        }
        if (world.todos.finaleUnlocked && !world.todos.wearDisguise) {
          const clX = (world.clothesline.leftX + world.clothesline.rightX) * 0.5;
          pushEdgeTarget('l1-bonnet', 'Bonnet', toThreeX(clX), 1.8, toThreeZ(world.clothesline.y));
        } else if (world.todos.wearDisguise && !world.todos.getGateKey) {
          pushEdgeTarget(
            'l1-porch',
            'Porch Key',
            toThreeX(world.cottage.x + world.cottage.w * 0.5),
            1.6,
            toThreeZ(world.cottage.porchY + 25)
          );
        } else if (world.todos.getGateKey && !world.todos.unlockGate) {
          pushEdgeTarget('l1-gate', 'East Gate', toThreeX(world.gate.x), 2.0, toThreeZ(world.gate.y));
        }
      } else if (world.level === 2) {
        if (peek && !world.todos.crashBandstand) {
          pushEdgeTarget('l2-band', 'Bandstand', toThreeX(world.bandstand.x), 2.1, toThreeZ(world.bandstand.y));
        }
        if (!world.todos.pumpkinOnTable) {
          const gp = world.veggies.find((v) => v.giant);
          if (gp) {
            pushEdgeTarget('l2-pump', 'Giant Pumpkin', toThreeX(gp.x), 1.4, toThreeZ(gp.y));
          }
          if (peek) {
            pushEdgeTarget('l2-carp', 'Judge Carpet', toThreeX(world.gadget.finaleX), 1.1, toThreeZ(world.gadget.finaleY));
          }
        }
      } else if (world.level === 3) {
        if (peek && !world.todos.toppleCaber) {
          pushEdgeTarget('l3-caber', 'Caber Toss', toThreeX(world.gadget.x), 1.8, toThreeZ(world.gadget.y));
        }
        if (!world.gadget.costumeTaken) {
          pushEdgeTarget('l3-nessie', 'Nessie Kiosk', toThreeX(world.gadget.costumeX), 1.8, toThreeZ(world.gadget.costumeY));
        } else if (world.todos.finaleUnlocked && !world.todos.nessieHoax) {
          pushEdgeTarget('l3-pier', 'Pier Tip Finale', toThreeX(world.gadget.finaleX), 1.8, toThreeZ(world.gadget.finaleY));
        }
      } else if (world.level === 4) {
        if (peek && !world.todos.ringGong) {
          pushEdgeTarget('l4-gong', 'Dinner Gong', toThreeX(world.gadget.x), 1.8, toThreeZ(world.gadget.y));
        }
        if (world.todos.finaleUnlocked && !world.gadget.costumeTaken) {
          pushEdgeTarget('l4-crown', 'Royal Crown', toThreeX(world.gadget.costumeX), 1.8, toThreeZ(world.gadget.costumeY));
        } else if (world.gadget.costumeTaken && !world.todos.royalMoo) {
          pushEdgeTarget('l4-throne', 'Velvet Throne', toThreeX(world.gadget.finaleX), 1.8, toThreeZ(world.gadget.finaleY));
        }
      } else if (world.level === 5) {
        if (peek && !world.todos.blastFoghorn) {
          pushEdgeTarget('l5-horn', 'Foghorn', toThreeX(world.gadget.x), 1.8, toThreeZ(world.gadget.y));
        }
        if (peek && (world.todos.sandbagsDropped < 3 || !world.todos.launchMegaShortbread)) {
          pushEdgeTarget('l5-hatch', 'Sky Hatch', toThreeX(world.pond.x), 0.9, toThreeZ(world.pond.y));
        }
        if (world.todos.finaleUnlocked && !world.gadget.costumeTaken) {
          pushEdgeTarget('l5-trunk', 'Aviator Trunk', toThreeX(world.gadget.costumeX), 1.8, toThreeZ(world.gadget.costumeY));
        } else if (world.gadget.costumeTaken && !world.todos.skyFinale) {
          pushEdgeTarget('l5-ramp', 'Launch Ramp', toThreeX(world.gadget.finaleX), 1.8, toThreeZ(world.gadget.finaleY));
        }
      } else if (world.level === 6) {
        const remainingRings = world.skyRings.filter((r) => !r.passed);
        if (remainingRings.length > 0 && (peek || remainingRings.length <= 2)) {
          for (const r of remainingRings) {
            pushEdgeTarget(`l6-${r.id}`, 'Sky Ring', toThreeX(r.x), 2.4, toThreeZ(r.y));
          }
        }
        const remainingBalloons = world.skyBalloons.filter((b) => !b.bumped);
        if (remainingBalloons.length > 0 && (peek || remainingBalloons.length === 1)) {
          for (const b of remainingBalloons) {
            pushEdgeTarget(`l6-${b.id}`, 'Balloon', toThreeX(b.x), 2.6, toThreeZ(b.y));
          }
        }
        if (!world.todos.ringSkyBell && (peek || remainingRings.length === 0)) {
          pushEdgeTarget('l6-bell', 'Sky-Bell', toThreeX(world.gadget.x), 3.6, toThreeZ(world.gadget.y));
        }
        if (world.todos.finaleUnlocked && !world.todos.moonLeapFinale) {
          pushEdgeTarget('l6-moon', 'Harvest Moon!', toThreeX(world.gadget.finaleX), 3.8, toThreeZ(world.gadget.finaleY));
        }
      }

      // Show subtle Golden Thistle pin ONLY during Tabletop Map Peek!
      if (peek && !world.goldenThistle.collected) {
        pushEdgeTarget(
          'secret-thistle',
          'Golden Thistle',
          toThreeX(world.goldenThistle.x),
          toThreeY(world.goldenThistle.z) + 1.2,
          toThreeZ(world.goldenThistle.y),
          'thistle',
          true
        );
      }
    }

    return { callouts, edgeMarkers };
  };

  const render = () => {
    renderer.render(scene, camera);
  };

  const resize = (width: number, height: number) => {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    viewW = w;
    viewH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const rebuildForWorld = (world: WorldState) => {
    buildLevelEnvironment(world);
    snapCameraToWorld(world);
  };

  const gl2 = renderer.getContext() as WebGL2RenderingContext;
  let activeFence: WebGLSync | null = null;
  let pendingTimerId = 0;
  const scheduleNext = (cb: () => void): number => {
    if (!isSoftwareGl || typeof gl2.fenceSync !== 'function') {
      return requestAnimationFrame(() => cb());
    }
    const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
    activeFence = sync;
    gl2.flush();
    const poll = () => {
      if (!sync || activeFence !== sync) return;
      const status = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
      if (status === gl2.UNSIGNALED) {
        pendingTimerId = window.setTimeout(poll, 5);
      } else {
        gl2.deleteSync(sync);
        activeFence = null;
        pendingTimerId = window.setTimeout(cb, 80);
      }
    };
    pendingTimerId = window.setTimeout(poll, 5);
    return pendingTimerId;
  };

  const cancelScheduled = (id: number) => {
    if (!isSoftwareGl || typeof gl2.fenceSync !== 'function') {
      cancelAnimationFrame(id);
    } else {
      window.clearTimeout(id);
      window.clearTimeout(pendingTimerId);
      pendingTimerId = 0;
      if (activeFence) {
        gl2.deleteSync(activeFence);
        activeFence = null;
      }
    }
  };

  const dispose = () => {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    clearLevelGroup();
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    farmerRig.headMat.dispose();
    sightMat.dispose();
    (tinHintRing.material as THREE.Material).dispose();
    (keyHintRing.material as THREE.Material).dispose();
    moteMat.dispose();
    for (const m of spherePool) (m.material as THREE.Material).dispose();
    for (const m of ringPool) (m.material as THREE.Material).dispose();
    for (const m of chipPool) (m.material as THREE.Material).dispose();
    mats.dispose();
    envTarget.dispose();
    pmrem.dispose();
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    syncFromWorld,
    render,
    resize,
    rebuildForWorld,
    snapCameraToWorld,
    isSoftwareGl,
    scheduleNext,
    cancelScheduled,
    dispose,
  };
}
