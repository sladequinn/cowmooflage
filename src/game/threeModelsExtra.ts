import * as THREE from 'three';
import type { FeltMaterialLibrary } from './threeMaterials';

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// ── NEW COWMOUFLAGE HIDE SPOTS ───────────────────────────────────────────────

/** Level 3: Coiled Orange Fisherman's Rope Pile */
export function createRopePileMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const r = 1.05 - i * 0.16;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r, 0.22, 10, 18), i % 2 === 0 ? mats.hayWool : mats.ropeCream);
    coil.rotation.x = Math.PI * 0.5;
    coil.position.y = 0.22 + i * 0.28;
    coil.rotation.z = i * 0.4;
    g.add(coil);
  }
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.redTartan);
  buoy.position.set(0.65, 0.34, 0.45);
  g.add(buoy);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Royal Stone Topiary Plinth + Flanking Sculpted Hedges */
export function createTopiaryPlinthMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 1.6), mats.stoneWall);
  base.position.y = 0.18;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.76), mats.creamWool);
  trim.position.y = 0.4;
  g.add(base, trim);

  // Two cute manicured spherical boxwood shrubs flanking the plinth
  for (const sx of [-0.95, 0.95]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.42, 10), mats.cottageDoor);
    pot.position.set(sx, 0.62, -0.45);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), mats.topiaryGreen);
    bush.position.set(sx, 1.15, -0.45);
    g.add(pot, bush);
  }
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.08), mats.goldBrass);
  plaque.position.set(0, 0.22, 0.82);
  g.add(plaque);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Fluffy Cumulus Wool-Cloud Puff Mound on Airship Deck */
export function createCloudPuffSpotMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const puffs: [number, number, number, number][] = [
    [-0.66, 0.56, 0.18, 0.64],
    [0.64, 0.54, -0.14, 0.62],
    [-0.12, 0.94, -0.1, 0.76],
    [0.36, 0.86, 0.22, 0.68],
    [0, 0.58, 0, 0.72],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), mats.cloudFluff);
    m.position.set(px, py, pz);
    g.add(m);
  }
  enableShadows(g, true, true);
  return g;
}

// ── NEW TREES / SCENERY ──────────────────────────────────────────────────────

/** Level 4: Sculpted Spiral Castle Courtyard Topiary Tree */
export function createManicuredHedgeMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const planter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.15), mats.stoneWall);
  planter.position.y = 0.36;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.0, 8), mats.darkWood);
  trunk.position.y = 1.05;
  const tier1 = new THREE.Mesh(new THREE.SphereGeometry(0.86, 12, 10), mats.topiaryGreen);
  tier1.position.y = 1.65;
  const tier2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mats.topiaryGreen);
  tier2.position.y = 2.55;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mats.goldBrass);
  crown.position.y = 3.22;
  g.add(planter, trunk, tier1, tier2, crown);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Brass Airship Deck Lantern & Rigging Bollard */
export function createSkyRiggingPillarMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.5, 10), mats.darkWood);
  base.position.y = 0.25;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.7, 10), mats.goldBrass);
  pole.position.y = 1.65;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.windowGlow);
  lamp.position.y = 3.12;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.3, 10), mats.goldBrass);
  cap.position.y = 3.45;
  g.add(base, pole, lamp, cap);
  enableShadows(g, true, true);
  return g;
}

// ── NEW KICKABLE / DUNKABLE PROPS ────────────────────────────────────────────

/** Level 3: Tartan Tourist Thermos Flask */
export function createThermosMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.72, 12), mats.redTartan);
  body.position.y = 0.36;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 12), mats.creamWool);
  collar.position.y = 0.74;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.2, 12), mats.goldBrass);
  cup.position.y = 0.88;
  g.add(body, collar, cup);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Glossy Blue-and-Cream Royal Porcelain Teapot */
export function createTeapotMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), mats.porcelainBlue);
  belly.position.y = 0.34;
  belly.scale.set(1.06, 0.88, 1.06);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 8, 18), mats.goldBrass);
  band.rotation.x = Math.PI * 0.5;
  band.position.y = 0.36;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12), mats.porcelainBlue);
  lid.position.y = 0.63;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), mats.goldBrass);
  knob.position.y = 0.72;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.34, 8), mats.porcelainBlue);
  spout.position.set(0.36, 0.4, 0);
  spout.rotation.z = -0.85;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 8, 12, Math.PI * 1.25), mats.porcelainBlue);
  handle.position.set(-0.32, 0.38, 0);
  handle.rotation.z = Math.PI * 0.45;
  g.add(belly, band, lid, knob, spout, handle);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Plump Stitched Burlap Airship Ballast Sandbag */
export function createSandbagMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mats.burlap);
  sack.position.y = 0.34;
  sack.scale.set(1.05, 0.92, 0.95);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 14), mats.redTartan);
  tie.rotation.x = Math.PI * 0.5;
  tie.position.y = 0.64;
  const ruffle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 9), mats.burlap);
  ruffle.rotation.x = Math.PI;
  ruffle.position.y = 0.74;
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), mats.goldBrass);
  tag.position.set(0.26, 0.36, 0.26);
  g.add(sack, tie, ruffle, tag);
  enableShadows(g, true, true);
  return g;
}

// ── ANTAGONIST PRIZES & HATS (LEVELS 3, 4, 5) ────────────────────────────────

/** Level 3: Golden Haggis Trophy Cup carried by Captain MacMist */
export function createHaggisTrophyMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12), mats.darkWood);
  base.position.y = 0.07;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 10), mats.goldBrass);
  stem.position.y = 0.24;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.34, 14), mats.goldBrass);
  cup.position.y = 0.48;
  for (const side of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 10), mats.goldBrass);
    h.position.set(side * 0.28, 0.5, 0);
    g.add(h);
  }
  const haggis = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.hayWool);
  haggis.position.y = 0.66;
  haggis.scale.set(1.15, 0.85, 0.95);
  g.add(base, stem, cup, haggis);
  enableShadows(g, true, true);
  return g;
}

/** Level 3: Captain MacMist's Naval Peak Hat + Brass Monocle */
export function createCaptainHatMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.29, 0.18, 14), mats.blueRibbon);
  band.position.y = 0.09;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.18, 14), mats.chefWhite);
  crown.position.y = 0.26;
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 12), mats.wellyBoot);
  visor.position.set(0.24, 0.03, 0);
  visor.rotation.z = -0.12;
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.goldBrass);
  badge.position.set(0.3, 0.16, 0);
  g.add(band, crown, visor, badge);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Gold-Rimmed Royal Porcelain Tea Service carried by Lady McFluff */
export function createRoyalTeaTrayMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.07, 16), mats.goldBrass);
  tray.position.y = 0.05;
  const pot = createTeapotMesh(mats);
  pot.scale.setScalar(0.75);
  pot.position.set(-0.08, 0.08, 0);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 10), mats.porcelainBlue);
  cup.position.set(0.24, 0.15, 0.12);
  g.add(tray, pot, cup);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Lady Pompous McFluff's Towering Powdered Beehive Wig */
export function createPowderedWigMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const tier1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), mats.chefWhite);
  tier1.position.y = 0.16;
  tier1.scale.set(1.05, 0.9, 1.08);
  const tier2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mats.chefWhite);
  tier2.position.y = 0.44;
  const tier3 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.chefWhite);
  tier3.position.y = 0.66;
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.048, 8, 16), mats.floralPink);
  ribbon.rotation.x = Math.PI * 0.5;
  ribbon.position.y = 0.34;
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.goldBrass);
  jewel.position.set(0.26, 0.38, 0);
  g.add(tier1, tier2, tier3, ribbon, jewel);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: World's Largest Prize Shortbread Tin */
export function createMegaShortbreadMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.58), mats.redTartan);
  body.position.y = 0.22;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.64), mats.goldBrass);
  lid.position.y = 0.46;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 12), mats.blueRibbon);
  bow.position.y = 0.58;
  g.add(body, lid, bow);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Professor Woolsworth's Leather Aviator Cap & Brass Goggles */
export function createAviatorGogglesHatMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.leatherBrown
  );
  dome.position.y = 0.04;
  g.add(dome);
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 14), mats.goldBrass);
    rim.rotation.y = Math.PI * 0.5;
    rim.position.set(0.32, 0.16, side * 0.13);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12), mats.porcelainBlue);
    lens.rotation.z = Math.PI * 0.5;
    lens.position.set(0.32, 0.16, side * 0.13);
    g.add(rim, lens);
  }
  enableShadows(g, true, true);
  return g;
}

// ── INTERACTIVE CENTERPIECE GADGETS & LANDMARKS (LEVELS 3, 4, 5) ─────────────

export interface GadgetRig {
  root: THREE.Group;
  actionPivot: THREE.Group;
  beaconRing: THREE.Mesh;
}

/** Level 3: Highland Games Balanced Caber Log + Tartan Picnic Table */
export function createCaberArenaRig(mats: FeltMaterialLibrary): GadgetRig {
  const root = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.24, 12), mats.burlap);
  base.position.y = 0.12;
  root.add(base);

  // Tartan banner posts
  for (const sx of [-1.85, 1.85]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 8), mats.darkWood);
    p.position.set(sx, 1.3, -1.2);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.08), mats.greenTartan);
    flag.position.set(sx, 2.35, -1.2);
    root.add(p, flag);
  }

  // Tall balanced Highland Caber Log (topples crashing sideways when Angus charges or Moos!)
  const actionPivot = new THREE.Group();
  actionPivot.position.set(0, 0.24, 0);
  const caber = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.6, 12), mats.leatherBrown);
  caber.position.y = 1.8;
  const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 14), mats.redTartan);
  band1.rotation.x = Math.PI * 0.5;
  band1.position.y = 1.2;
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 14), mats.goldBrass);
  band2.rotation.x = Math.PI * 0.5;
  band2.position.y = 2.6;
  actionPivot.add(caber, band1, band2);
  root.add(actionPivot);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.55, 24),
    new THREE.MeshBasicMaterial({ color: '#f8d568', side: THREE.DoubleSide, transparent: true, opacity: 0.65, depthWrite: false })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.09;
  root.add(beaconRing);

  enableShadows(root, true, true);
  beaconRing.castShadow = false;
  return { root, actionPivot, beaconRing };
}

/** Level 4: Ornate Castle Timber Frame + Hanging Shimmering Brass Dinner Gong */
export function createBrassGongRig(mats: FeltMaterialLibrary): GadgetRig {
  const root = new THREE.Group();
  for (const sx of [-1.6, 1.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.3, 10), mats.darkWood);
    post.position.set(sx, 1.65, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 1.15), mats.darkWood);
    foot.position.set(sx, 0.14, 0);
    root.add(post, foot);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.3, 0.34), mats.royalVelvet);
  beam.position.y = 3.25;
  root.add(beam);

  // Swinging Giant Brass Gong Disc
  const actionPivot = new THREE.Group();
  actionPivot.position.set(0, 3.1, 0);
  for (const sx of [-0.55, 0.55]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6), mats.ropeCream);
    cord.position.set(sx, -0.45, 0);
    actionPivot.add(cord);
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.14, 22), mats.goldBrass);
  disc.rotation.x = Math.PI * 0.5;
  disc.position.y = -1.48;
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.goldBrass);
  boss.position.set(0, -1.48, 0.1);
  boss.scale.set(1, 1, 0.45);
  actionPivot.add(disc, boss);
  root.add(actionPivot);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.25, 24),
    new THREE.MeshBasicMaterial({ color: '#f8d568', side: THREE.DoubleSide, transparent: true, opacity: 0.65, depthWrite: false })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.09;
  root.add(beaconRing);

  enableShadows(root, true, true);
  beaconRing.castShadow = false;
  return { root, actionPivot, beaconRing };
}

/** Level 5: Giant Curving Brass Airship Steam Foghorn */
export function createAirshipFoghornRig(mats: FeltMaterialLibrary): GadgetRig {
  const root = new THREE.Group();
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.72, 12), mats.darkWood);
  pedestal.position.y = 0.36;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.15, 14), mats.redTartan);
  boiler.position.y = 1.2;
  root.add(pedestal, boiler);

  const actionPivot = new THREE.Group();
  actionPivot.position.set(0, 1.75, 0);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.85, 0),
    new THREE.Vector3(0.45, 1.45, 0.35),
    new THREE.Vector3(1.15, 1.55, 0.65),
  ]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.24, 12, false), mats.goldBrass);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.05, 18, 1, true), mats.goldBrass);
  bell.position.set(1.42, 1.58, 0.8);
  bell.rotation.z = Math.PI * 0.45;
  bell.rotation.y = -0.5;
  actionPivot.add(tube, bell);
  root.add(actionPivot);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.15, 24),
    new THREE.MeshBasicMaterial({ color: '#f8d568', side: THREE.DoubleSide, transparent: true, opacity: 0.65, depthWrite: false })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.09;
  root.add(beaconRing);

  enableShadows(root, true, true);
  beaconRing.castShadow = false;
  return { root, actionPivot, beaconRing };
}

export interface CostumeStationRig {
  root: THREE.Group;
  costumeProp: THREE.Group;
  beaconRing: THREE.Mesh;
}

/** Disguise Pickup Station for Level 3 (Nessie Kiosk), Level 4 (Royal Hamper), Level 5 (Aviator Chest) */
export function createCostumeStationRig(
  mats: FeltMaterialLibrary,
  kind: 'nessie' | 'royal' | 'aviator'
): CostumeStationRig {
  const root = new THREE.Group();
  const costumeProp = new THREE.Group();

  if (kind === 'nessie') {
    // Souvenir Kiosk with Nessie Scarf & Plush Head on display
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.4), mats.woodPlank);
    counter.position.y = 0.525;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 1.9), mats.nessieGreen);
    awning.position.set(0, 2.55, 0.1);
    awning.rotation.x = 0.18;
    for (const sx of [-1.45, 1.45]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.5, 8), mats.darkWood);
      p.position.set(sx, 1.25, -0.5);
      root.add(p);
    }
    root.add(counter, awning);

    const nessieHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mats.nessieGreen);
    nessieHead.position.set(0, 1.48, 0.1);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.12, 8, 14), mats.nessieGreen);
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.set(0, 1.18, 0.1);
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.chefWhite);
      eyeW.position.set(side * 0.14, 1.66, 0.34);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.buttonEye);
      pupil.position.set(side * 0.14, 1.66, 0.43);
      costumeProp.add(eyeW, pupil);
    }
    costumeProp.add(nessieHead, scarf);
  } else if (kind === 'royal') {
    // Velvet Royal Wardrobe Hamper with Draped Crimson Cape & Crown!
    const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.35), mats.darkWood);
    chest.position.y = 0.475;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.42), mats.goldBrass);
    trim.position.y = 0.96;
    root.add(chest, trim);

    const capeFold = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.95), mats.royalVelvet);
    capeFold.position.y = 1.2;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.32, 10), mats.goldBrass);
    crown.position.y = 1.54;
    costumeProp.add(capeFold, crown);
  } else {
    // Aviator Steamer Trunk with Leather Helmet, Goggles & Tiny Biplane Wings!
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.3), mats.redTartan);
    trunk.position.y = 0.475;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.18, 1.36), mats.leatherBrown);
    strap.position.y = 0.5;
    root.add(trunk, strap);

    const wings = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.46), mats.creamWool);
    wings.position.y = 1.12;
    const cap = createAviatorGogglesHatMesh(mats);
    cap.position.y = 1.24;
    costumeProp.add(wings, cap);
  }

  root.add(costumeProp);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.98, 24),
    new THREE.MeshBasicMaterial({ color: '#ffe07d', side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.09;
  beaconRing.visible = false;
  root.add(beaconRing);

  enableShadows(root, true, true);
  beaconRing.castShadow = false;
  return { root, costumeProp, beaconRing };
}

/** Level 3: Moored Tartan Loch Woolness Tour Boat */
export function createLochBoatMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 2.0), mats.woodPlank);
  hull.position.y = 0.45;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.22, 2.06), mats.redTartan);
  stripe.position.y = 0.68;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 1.55), mats.creamWool);
  cabin.position.set(-0.4, 1.35, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.75), mats.blueRibbon);
  roof.position.set(-0.4, 2.02, 0);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 10), mats.goldBrass);
  stack.position.set(0.15, 2.45, 0);
  g.add(hull, stripe, cabin, roof, stack);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Castle McFluff Stone Battlement Gatehouse & Velvet Throne Stage */
export function createCastleGatehouseMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 3.6), mats.stoneWall);
  main.position.y = 1.8;
  g.add(main);
  for (const sx of [-3.1, 3.1]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 4.8, 12), mats.stoneWall);
    tower.position.set(sx, 2.4, 0.4);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.42, 2.0, 12), mats.slateRoof);
    spire.position.set(sx, 5.75, 0.4);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.08), mats.royalVelvet);
    flag.position.set(sx + 0.45, 6.85, 0.4);
    g.add(tower, spire, flag);
  }
  // Battlement crenels along top wall
  for (let x = -2.0; x <= 2.0; x += 1.0) {
    const cren = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.55, 0.55), mats.stoneWall);
    cren.position.set(x, 3.85, 1.5);
    g.add(cren);
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 0.25), mats.darkWood);
  arch.position.set(0, 1.2, 1.82);
  g.add(arch);
  enableShadows(g, true, true);
  return g;
}

/** Level 4: Crimson Velvet Royal Throne + Red Carpet Runner (Finale Stage!) */
export function createRoyalThroneMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 5.8), mats.royalVelvet);
  carpet.position.set(0, 0.04, 2.4);
  const dais = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 2.2), mats.stoneWall);
  dais.position.y = 0.14;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.52, 1.15), mats.royalVelvet);
  seat.position.set(0, 0.54, -0.2);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.05, 0.28), mats.royalVelvet);
  back.position.set(0, 1.38, -0.72);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.22, 0.16), mats.goldBrass);
  frame.position.set(0, 1.4, -0.82);
  g.add(carpet, dais, seat, back, frame);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Giant Airship Captain's Bridge Helm + Launch Ramp + Surrounding Sky Clouds */
export function createAirshipBridgeMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 3.2), mats.darkWood);
  deck.position.y = 0.25;
  const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 10), mats.goldBrass);
  helmPost.position.set(0, 1.1, 0.4);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 8, 16), mats.woodPlank);
  wheel.position.set(0, 1.55, 0.6);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.72, 0.14), mats.redTartan);
  banner.position.set(0, 0.75, 1.62);
  // Twin brass propellers spinning behind bridge
  for (const sx of [-2.3, 2.3]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.55, 10), mats.goldBrass);
    hub.rotation.x = Math.PI * 0.5;
    hub.position.set(sx, 1.65, -1.6);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 0.08), mats.woodPlank);
    blade.position.set(sx, 1.65, -1.9);
    g.add(hub, blade);
  }
  g.add(deck, helmPost, wheel, banner);
  enableShadows(g, true, true);
  return g;
}

/** Level 5: Sky Launch Ramp with Striped Tartan Runway (Ultimate Finale!) */
export function createSkyRampMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 2.6), mats.fairStripe);
  ramp.position.set(0, 0.48, 0);
  ramp.rotation.z = 0.22;
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 2.4), mats.darkWood);
  strut.position.set(1.25, 0.45, 0);
  g.add(ramp, strut);
  enableShadows(g, true, true);
  return g;
}
