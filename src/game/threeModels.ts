import * as THREE from 'three';
import type { FeltMaterialLibrary } from './threeMaterials';
import type { CowSkin, VillagerRole } from './types';

export const WORLD_SCALE = 1 / 36;

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export interface AngusRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  bangsPivot: THREE.Group;
  jawMesh: THREE.Mesh;
  tailPivot: THREE.Group;
  earLeft: THREE.Mesh;
  earRight: THREE.Mesh;
  legs: THREE.Group[]; // [FL, FR, BL, BR]
  haySprigs: THREE.Group;
  heatherBlooms: THREE.Group;
  topiarySprigs: THREE.Group;
  cloudSprigs: THREE.Group;
  collarGroup: THREE.Group;
  missusDisguise: THREE.Group;
  nessieDisguise: THREE.Group;
  royalDisguise: THREE.Group;
  aviatorDisguise: THREE.Group;
  heldKeySlot: THREE.Group;
  applySkin: (skin: CowSkin) => void;
}

/** Sculpted 3D Needle-Felted Angus the Highland Cow (faces +X in local space, grounded at y=0) */
export function createAngusRig(mats: FeltMaterialLibrary): AngusRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const woolPrimaryMeshes: THREE.Mesh[] = [];
  const woolDarkMeshes: THREE.Mesh[] = [];
  const hornMeshes: THREE.Mesh[] = [];
  const hoofMeshes: THREE.Mesh[] = [];

  // 1. Chunky Sculpted Highland Barrel Torso + Cozy Shoulder Hump & Rump (unified ginger fleece!)
  const torsoGeo = new THREE.CapsuleGeometry(0.57, 0.74, 14, 20);
  torsoGeo.rotateZ(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, mats.gingerWool);
  torso.position.set(-0.04, 0.84, 0);
  torso.scale.set(1.05, 0.97, 1.07);
  bodyPivot.add(torso);
  woolPrimaryMeshes.push(torso);

  // Broad shaggy Highland shoulders & cozy neck ruff (blends body smoothly into head)
  const shoulderRuff = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), mats.gingerWool);
  shoulderRuff.position.set(0.38, 0.94, 0);
  shoulderRuff.scale.set(0.92, 1.02, 1.05);
  bodyPivot.add(shoulderRuff);
  woolPrimaryMeshes.push(shoulderRuff);

  // Plush rounded rump wool puff
  const rumpPuff = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), mats.gingerWool);
  rumpPuff.position.set(-0.56, 0.86, 0);
  rumpPuff.scale.set(0.95, 0.94, 1.02);
  bodyPivot.add(rumpPuff);
  woolPrimaryMeshes.push(rumpPuff);

  // Layered Highland wool coat fringe draping cleanly around belly, chest & flanks (cohesive ginger!)
  const tuftGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const tuftPositions: [number, number, number, number, boolean][] = [
    [-0.58, 0.56, 0.36, 1.04, false],
    [-0.22, 0.52, 0.5, 1.14, false],
    [0.18, 0.53, 0.49, 1.12, false],
    [0.5, 0.58, 0.34, 1.0, false],
    [-0.58, 0.56, -0.36, 1.04, false],
    [-0.22, 0.52, -0.5, 1.14, false],
    [0.18, 0.53, -0.49, 1.12, false],
    [0.5, 0.58, -0.34, 1.0, false],
    [-0.7, 0.72, 0, 1.15, true],
    [0.6, 0.66, 0, 1.12, false],
    // Soft upper flank shaggy wool waves
    [-0.1, 0.82, 0.54, 1.06, false],
    [0.24, 0.88, 0.48, 0.96, false],
    [-0.1, 0.82, -0.54, 1.06, false],
    [0.24, 0.88, -0.48, 0.96, false],
  ];
  for (const [tx, ty, tz, ts, subtleShade] of tuftPositions) {
    const tuft = new THREE.Mesh(tuftGeo, subtleShade ? mats.gingerWoolDark : mats.gingerWool);
    tuft.position.set(tx, ty, tz);
    tuft.scale.set(ts, ts * 1.16, ts * 0.94);
    bodyPivot.add(tuft);
    if (subtleShade) woolDarkMeshes.push(tuft);
    else woolPrimaryMeshes.push(tuft);
  }

  // Charming Stitched Red-Tartan Collar & Tiny Brass Cowbell tucked snugly at Angus's neck crease
  const collarGroup = new THREE.Group();
  const collarGeo = new THREE.TorusGeometry(0.43, 0.062, 10, 22);
  collarGeo.rotateY(Math.PI * 0.5);
  const collar = new THREE.Mesh(collarGeo, mats.redTartan);
  collar.position.set(0.62, 0.99, 0);
  collar.rotation.z = 0.36;
  collarGroup.add(collar);

  const bellLoop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10), mats.goldBrass);
  bellLoop.position.set(0.81, 0.59, 0);
  collarGroup.add(bellLoop);

  const cowbell = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.115, 0.16, 12), mats.goldBrass);
  cowbell.position.set(0.84, 0.49, 0);
  cowbell.rotation.z = 0.18;
  collarGroup.add(cowbell);

  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mats.hoofDark);
  clapper.position.set(0.86, 0.41, 0);
  collarGroup.add(clapper);

  // Starlight Skin Exclusive: Glowing Golden Crescent-Moon Charm & Shooting-Star Halo!
  const starlightCharm = new THREE.Group();
  const moonCharm = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI * 1.45),
    mats.starlightHorn
  );
  moonCharm.position.set(0.89, 0.52, 0);
  moonCharm.rotation.set(0, Math.PI * 0.5, 0.4);
  starlightCharm.add(moonCharm);
  // Subtle shimmering constellation crown-stars floating above Angus's shoulder ruff
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const starDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), mats.harvestMoon);
    starDot.position.set(0.12 + Math.cos(a) * 0.56, 1.56 + Math.sin(a * 2) * 0.06, Math.sin(a) * 0.52);
    starlightCharm.add(starDot);
  }
  starlightCharm.visible = false;
  bodyPivot.add(starlightCharm);
  bodyPivot.add(collarGroup);

  // 2. Four Articulated Fluffy Legs + Shaggy Fetlock Cuffs + Glossy Dark Hooves
  const legCoords: [number, number][] = [
    [0.42, 0.3], // FL
    [0.42, -0.3], // FR
    [-0.46, 0.3], // BL
    [-0.46, -0.3], // BR
  ];
  const legs: THREE.Group[] = [];
  const upperLegGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.44, 12);
  const fetlockGeo = new THREE.SphereGeometry(0.165, 10, 8);
  const hoofGeo = new THREE.CylinderGeometry(0.125, 0.145, 0.15, 12);

  for (const [lx, lz] of legCoords) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.56, lz);

    const upper = new THREE.Mesh(upperLegGeo, mats.gingerWool);
    upper.position.y = -0.22;
    legPivot.add(upper);
    woolPrimaryMeshes.push(upper);

    // Shaggy wool ankle cuff draping over the hoof
    const cuff = new THREE.Mesh(fetlockGeo, mats.gingerWoolDark);
    cuff.position.y = -0.37;
    cuff.scale.set(1.06, 0.72, 1.06);
    legPivot.add(cuff);
    woolDarkMeshes.push(cuff);

    const hoof = new THREE.Mesh(hoofGeo, mats.hoofDark);
    hoof.position.y = -0.49;
    legPivot.add(hoof);
    hoofMeshes.push(hoof);

    bodyPivot.add(legPivot);
    legs.push(legPivot);
  }

  // 3. Swishing Fluffy Highland Tail (cohesive ginger!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.78, 0.94, 0);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.22, -0.14, 0),
    new THREE.Vector3(-0.28, -0.42, 0),
  ]);
  const tailStem = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.06, 8, false), mats.gingerWool);
  tailPivot.add(tailStem);
  woolPrimaryMeshes.push(tailStem);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), mats.gingerWoolDark);
  tailTuft.position.set(-0.29, -0.47, 0);
  tailTuft.scale.set(0.92, 1.32, 0.92);
  tailPivot.add(tailTuft);
  woolDarkMeshes.push(tailTuft);
  bodyPivot.add(tailPivot);

  // 4. Sculpted Hero Head Group (pivots at neck for Charge horn-lower & Moo tilt!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0.74, 1.04, 0);
  bodyPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), mats.gingerWool);
  cranium.scale.set(1.06, 0.99, 1.06);
  headPivot.add(cranium);
  woolPrimaryMeshes.push(cranium);

  // Fluffy ginger cheek tufts framing Angus's snout
  const cheekGeo = new THREE.SphereGeometry(0.22, 10, 8);
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, mats.gingerWool);
    cheek.position.set(0.16, -0.13, side * 0.31);
    cheek.scale.set(0.95, 0.88, 0.85);
    headPivot.add(cheek);
    woolPrimaryMeshes.push(cheek);
  }

  // Broad velvety blush-beige 3D snout + soft lower chin
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), mats.snoutPink);
  snout.position.set(0.37, -0.13, 0);
  snout.scale.set(0.86, 0.78, 1.24);
  headPivot.add(snout);

  // Stitched dark nostrils + cute tiny blush cheek spots
  const nostrilGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const nostL = new THREE.Mesh(nostrilGeo, mats.hoofDark);
  nostL.position.set(0.58, -0.08, 0.14);
  nostL.scale.set(0.75, 1.15, 0.85);
  const nostR = new THREE.Mesh(nostrilGeo, mats.hoofDark);
  nostR.position.set(0.58, -0.08, -0.14);
  nostR.scale.set(0.75, 1.15, 0.85);
  headPivot.add(nostL, nostR);

  // Expressive Moo mouth ("O" opens when Mooing!)
  const jawMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), mats.cottageDoor);
  jawMesh.position.set(0.49, -0.26, 0);
  jawMesh.scale.set(0.82, 0.15, 0.92);
  headPivot.add(jawMesh);

  // Glossy black glass-button eyes with crisp twin specular catchlights (hidden under bangs until Moo!)
  const eyeGeo = new THREE.SphereGeometry(0.082, 12, 10);
  const hiGeo = new THREE.SphereGeometry(0.026, 8, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mats.buttonEye);
    eye.position.set(0.35, 0.08, side * 0.215);
    headPivot.add(eye);

    const hi = new THREE.Mesh(hiGeo, mats.eyeHighlight);
    hi.position.set(0.415, 0.12, side * 0.225);
    headPivot.add(hi);
  }

  // Sweeping Curved 3D Cream Highland Horns with Wool Base Wraps & Dark Horn Tips!
  const hornBaseGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const hornTipGeo = new THREE.ConeGeometry(0.042, 0.14, 8);
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(hornBaseGeo, mats.gingerWool);
    hornBase.position.set(0.03, 0.25, side * 0.29);
    headPivot.add(hornBase);
    woolPrimaryMeshes.push(hornBase);

    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, 0.25, side * 0.3),
      new THREE.Vector3(0.1, 0.35, side * 0.6),
      new THREE.Vector3(0.25, 0.56, side * 0.78),
      new THREE.Vector3(0.38, 0.72, side * 0.75),
    ]);
    const hornGeo = new THREE.TubeGeometry(hornCurve, 16, 0.08, 10, false);
    const pos = hornGeo.attributes.position;
    const tip = new THREE.Vector3(0.38, 0.72, side * 0.75);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const d = Math.hypot(vx - tip.x, vy - tip.y, vz - tip.z);
      if (d < 0.28) {
        const shrink = Math.max(0.26, d / 0.28);
        pos.setXYZ(
          i,
          tip.x + (vx - tip.x) * shrink,
          tip.y + (vy - tip.y) * shrink,
          tip.z + (vz - tip.z) * shrink
        );
      }
    }
    hornGeo.computeVertexNormals();
    const horn = new THREE.Mesh(hornGeo, mats.hornCream);
    headPivot.add(horn);
    hornMeshes.push(horn);

    // Classic dark Highland horn tip!
    const darkTip = new THREE.Mesh(hornTipGeo, mats.hoofDark);
    darkTip.position.set(0.41, 0.76, side * 0.74);
    darkTip.rotation.z = -0.52;
    darkTip.rotation.x = side * -0.14;
    headPivot.add(darkTip);
    hoofMeshes.push(darkTip);
  }

  // Floppy Cohesive Ginger Ears with soft blush inner ear felt!
  const earGeo = new THREE.SphereGeometry(0.165, 10, 8);
  earGeo.scale(0.82, 0.42, 1.55);
  const innerEarGeo = new THREE.SphereGeometry(0.105, 8, 6);
  innerEarGeo.scale(0.75, 0.32, 1.25);

  const earLeft = new THREE.Mesh(earGeo, mats.gingerWool);
  earLeft.position.set(-0.04, 0.14, 0.47);
  earLeft.rotation.x = 0.35;
  const innerL = new THREE.Mesh(innerEarGeo, mats.snoutPink);
  innerL.position.set(0.03, -0.02, 0.02);
  earLeft.add(innerL);
  woolPrimaryMeshes.push(earLeft);

  const earRight = new THREE.Mesh(earGeo, mats.gingerWool);
  earRight.position.set(-0.04, 0.14, -0.47);
  earRight.rotation.x = -0.35;
  const innerR = new THREE.Mesh(innerEarGeo, mats.snoutPink);
  innerR.position.set(0.03, -0.02, -0.02);
  earRight.add(innerR);
  woolPrimaryMeshes.push(earRight);
  headPivot.add(earLeft, earRight);

  // Lush Layered Shaggy Highland Bangs Hinge (covers eyes; flips straight up during Moo!)
  const bangsPivot = new THREE.Group();
  bangsPivot.position.set(0.24, 0.35, 0);
  headPivot.add(bangsPivot);

  // Fluffy crown forelock cushion on top of brow
  const crownTuft = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mats.gingerWool);
  crownTuft.position.set(-0.04, 0.05, 0);
  crownTuft.scale.set(1.05, 0.72, 1.35);
  bangsPivot.add(crownTuft);
  woolPrimaryMeshes.push(crownTuft);

  const lockGeo = new THREE.CapsuleGeometry(0.112, 0.3, 8, 12);
  const lockSpecs: [number, number, number, number, number, boolean][] = [
    [0.14, -0.23, -0.28, 0.22, 0.2, false],
    [0.18, -0.26, -0.15, 0.13, 0.09, true],
    [0.21, -0.27, 0.0, 0.08, 0.0, false],
    [0.18, -0.26, 0.15, 0.13, -0.09, true],
    [0.14, -0.23, 0.28, 0.22, -0.2, false],
    [0.09, -0.13, -0.18, -0.12, 0.14, false],
    [0.11, -0.14, 0.0, -0.08, 0.0, false],
    [0.09, -0.13, 0.18, -0.12, -0.14, false],
  ];
  for (const [lx, ly, lz, rz, rx, warmHighlight] of lockSpecs) {
    const lock = new THREE.Mesh(lockGeo, warmHighlight ? mats.gingerWoolDark : mats.gingerWool);
    lock.position.set(lx, ly, lz);
    lock.rotation.set(rx, 0, rz);
    bangsPivot.add(lock);
    if (warmHighlight) woolDarkMeshes.push(lock);
    else woolPrimaryMeshes.push(lock);
  }

  // 5. Cowmouflage 3D Disguise Sprigs (toggled visible when hiding in hay or heather!)
  const haySprigs = new THREE.Group();
  const strawGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.56, 6);
  const strawPos: [number, number, number, number, number][] = [
    [-0.28, 1.46, 0.16, 0.3, 0.4],
    [0.05, 1.5, -0.14, -0.35, -0.25],
    [0.36, 1.54, 0.2, 0.25, -0.45],
    [0.74, 1.6, 0.04, 0.35, 0.25],
    [-0.5, 1.36, -0.22, -0.4, 0.5],
  ];
  for (const [sx, sy, sz, rx, rz] of strawPos) {
    const s = new THREE.Mesh(strawGeo, mats.hayWool);
    s.position.set(sx, sy, sz);
    s.rotation.set(rx, 0, rz);
    haySprigs.add(s);
  }
  haySprigs.visible = false;
  bodyPivot.add(haySprigs);

  const heatherBlooms = new THREE.Group();
  const bloomGeo = new THREE.SphereGeometry(0.145, 8, 8);
  const bloomPos: [number, number, number][] = [
    [-0.28, 1.46, 0.18],
    [0.06, 1.5, -0.18],
    [0.36, 1.54, 0.22],
    [0.74, 1.62, -0.06],
    [0.82, 1.54, 0.18],
    [-0.5, 1.36, -0.14],
  ];
  for (let i = 0; i < bloomPos.length; i++) {
    const [bx, by, bz] = bloomPos[i];
    const b = new THREE.Mesh(bloomGeo, i % 2 === 0 ? mats.heatherBloom : mats.heatherWool);
    b.position.set(bx, by, bz);
    heatherBlooms.add(b);
  }
  heatherBlooms.visible = false;
  bodyPivot.add(heatherBlooms);

  // Level 4: Sculpted Boxwood Topiary Statue leaves on Angus's back
  const topiarySprigs = new THREE.Group();
  const topLeafGeo = new THREE.SphereGeometry(0.17, 9, 8);
  const topPos: [number, number, number][] = [
    [-0.36, 1.48, 0.22],
    [0.02, 1.54, -0.2],
    [0.34, 1.58, 0.22],
    [0.72, 1.62, 0.0],
    [-0.12, 1.58, 0.02],
    [-0.54, 1.38, -0.16],
  ];
  for (const [tx, ty, tz] of topPos) {
    const tl = new THREE.Mesh(topLeafGeo, mats.topiaryGreen);
    tl.position.set(tx, ty, tz);
    topiarySprigs.add(tl);
  }
  topiarySprigs.visible = false;
  bodyPivot.add(topiarySprigs);

  // Level 5: Fluffy Cumulus Wool-Cloud puffs on Angus's back
  const cloudSprigs = new THREE.Group();
  const clPuffGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const clPos: [number, number, number][] = [
    [-0.32, 1.5, 0.22],
    [0.06, 1.58, -0.18],
    [0.38, 1.6, 0.18],
    [0.7, 1.62, -0.05],
    [-0.54, 1.38, -0.1],
  ];
  for (const [cx, cy, cz] of clPos) {
    const cp = new THREE.Mesh(clPuffGeo, mats.cloudFluff);
    cp.position.set(cx, cy, cz);
    cloudSprigs.add(cp);
  }
  cloudSprigs.visible = false;
  bodyPivot.add(cloudSprigs);

  // 6. Hilarious "Mrs. McWool" Disguise (Tailored Floral Shawl + Scalloped Lace Hem + Pearl Necklace + Frilly Bonnet!)
  const missusDisguise = new THREE.Group();

  // Sculpted floral shawl tailored smoothly over Angus's spine, broad Highland shoulder ruff & shaggy flanks
  const shawlLen = 1.18;
  const shawlGeo = new THREE.CylinderGeometry(1, 1, shawlLen, 24, 10, true, -0.2, Math.PI + 0.4);
  shawlGeo.rotateZ(Math.PI / 2); // cylinder axis now runs along X (-0.59 rump to +0.59 shoulders), +Y is spine
  const sPos = shawlGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const uy = sPos.getY(i); // sin(theta): +1 at spine, -0.199 at bottom side hems
    const uz = sPos.getZ(i); // cos(theta): +1 left flank, -1 right flank
    const t = THREE.MathUtils.clamp((vx + shawlLen * 0.5) / shawlLen, 0, 1);
    const belly = Math.sin(t * Math.PI);
    const cy = 0.86 + t * 0.1; // rises cleanly over Angus's shoulder ruff
    const ry = 0.61 + belly * 0.035;
    const hemFlare = uy < 0.25 ? (0.25 - uy) * 0.09 : 0;
    const rz = 0.69 + belly * 0.175 + hemFlare;
    // Gentle curved shawl scallop along bottom edge
    const hemWave = uy < 0 ? Math.sin(t * Math.PI * 5) * 0.025 : 0;
    sPos.setXYZ(i, vx, cy + uy * ry + hemWave, uz * rz);
  }
  shawlGeo.computeVertexNormals();
  const shawl = new THREE.Mesh(shawlGeo, mats.floralPink);
  missusDisguise.add(shawl);

  // Scalloped cream felt lace trim beading along both left & right shawl side hems
  const laceBeadGeo = new THREE.SphereGeometry(0.068, 8, 6);
  const hemUy = Math.sin(-0.2);
  const hemUz = Math.cos(-0.2);
  const hemFlare = (0.25 - hemUy) * 0.09;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const vx = -shawlLen * 0.5 + t * shawlLen;
      const belly = Math.sin(t * Math.PI);
      const cy = 0.86 + t * 0.1;
      const ry = 0.61 + belly * 0.035;
      const rz = 0.69 + belly * 0.175 + hemFlare;
      const bead = new THREE.Mesh(laceBeadGeo, mats.creamWool);
      bead.position.set(vx, cy + hemUy * ry - 0.02, side * hemUz * rz);
      bead.scale.set(1.15, 0.9, 0.85);
      missusDisguise.add(bead);
    }
  }

  // Soft folded cream lace collar trim along the front shoulder edge of the shawl
  for (let i = 0; i <= 8; i++) {
    const theta = -0.18 + (i / 8) * (Math.PI + 0.36);
    const uy = Math.sin(theta);
    const uz = Math.cos(theta);
    const rf = uy < 0.25 ? (0.25 - uy) * 0.09 : 0;
    const collarPuff = new THREE.Mesh(laceBeadGeo, mats.creamWool);
    collarPuff.position.set(shawlLen * 0.5 + 0.01, 0.96 + uy * 0.61, uz * (0.69 + rf));
    collarPuff.scale.set(0.95, 0.95, 0.95);
    missusDisguise.add(collarPuff);
  }

  // Glossy Pearl Necklace draped cleanly outside Angus's chest & neck crease (replaces cowbell collar!)
  const pearlGeo = new THREE.SphereGeometry(0.064, 10, 8);
  for (let i = 0; i <= 10; i++) {
    const u = -1 + (i / 10) * 2; // -1 (right neck) through 0 (front chest) to +1 (left neck)
    const a = u * 1.38;
    const px = 0.62 + Math.cos(a) * 0.31;
    const py = 0.94 - Math.cos(a) * 0.31;
    const pz = Math.sin(a) * 0.48;
    const pearl = new THREE.Mesh(pearlGeo, mats.creamWool);
    pearl.position.set(px, py, pz);
    missusDisguise.add(pearl);
  }
  // Tiny brass oval brooch clasp right at the center front of the necklace
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), mats.goldBrass);
  brooch.position.set(0.95, 0.62, 0);
  brooch.scale.set(0.65, 1.05, 0.95);
  missusDisguise.add(brooch);

  missusDisguise.visible = false;
  bodyPivot.add(missusDisguise);

  // Frilly Lace Bonnet perched snugly on top of Angus's crown between his sweeping horns (moves with headPivot!)
  const bonnetGroup = new THREE.Group();
  bonnetGroup.position.set(0.05, 0.49, 0);
  bonnetGroup.rotation.z = 0.08;

  const bonnetCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.creamWool
  );
  bonnetCap.scale.set(1.08, 0.84, 0.94);
  bonnetGroup.add(bonnetCap);

  // Plush floral-pink ruffled brim ringing the crown & framing Angus's shaggy bangs
  const bonnetRuffle = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.075, 10, 22), mats.floralPink);
  bonnetRuffle.rotation.x = Math.PI * 0.5;
  bonnetRuffle.scale.set(1.08, 0.94, 1.0);
  bonnetRuffle.position.y = 0.02;
  bonnetGroup.add(bonnetRuffle);

  // Cute scalloped front lace halo peeking over Angus's brow
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.26;
    const frill = new THREE.Mesh(laceBeadGeo, mats.creamWool);
    frill.position.set(Math.cos(a) * 0.46, 0.03, Math.sin(a) * 0.39);
    frill.scale.set(0.85, 0.85, 0.85);
    bonnetGroup.add(frill);
  }

  // Soft floral-pink satin bonnet side ribbons tucking cleanly behind the horn bases
  const ribbonGeo = new THREE.BoxGeometry(0.09, 0.36, 0.04);
  for (const side of [-1, 1]) {
    const rib = new THREE.Mesh(ribbonGeo, mats.floralPink);
    rib.position.set(-0.14, -0.14, side * 0.38);
    rib.rotation.z = -0.22;
    rib.rotation.x = side * 0.24;
    bonnetGroup.add(rib);
  }

  // Felt daisy flower sitting proudly atop the cream bonnet dome
  const daisyGroup = new THREE.Group();
  daisyGroup.position.set(0.24, 0.32, 0.16);
  daisyGroup.rotation.set(0.32, 0, -0.45);
  const daisyCenter = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.goldBrass);
  daisyGroup.add(daisyCenter);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const pet = new THREE.Mesh(new THREE.SphereGeometry(0.056, 7, 6), mats.creamWool);
    pet.position.set(Math.cos(a) * 0.105, 0.01, Math.sin(a) * 0.105);
    pet.scale.set(1.1, 0.55, 0.9);
    daisyGroup.add(pet);
  }
  bonnetGroup.add(daisyGroup);

  bonnetGroup.visible = false;
  headPivot.add(bonnetGroup);
  // Link bonnet visibility cleanly via userData so toggling missusDisguise shows both!
  missusDisguise.userData.bonnet = bonnetGroup;

  // Helper to build a smoothly tailored spine cape matching Angus's broad Highland coat!
  const buildTailoredCapeGeo = (len: number, flareExtra = 0.09): THREE.BufferGeometry => {
    const geo = new THREE.CylinderGeometry(1, 1, len, 24, 10, true, -0.2, Math.PI + 0.4);
    geo.rotateZ(Math.PI / 2);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const uy = posAttr.getY(i);
      const uz = posAttr.getZ(i);
      const t = THREE.MathUtils.clamp((vx + len * 0.5) / len, 0, 1);
      const belly = Math.sin(t * Math.PI);
      const cy = 0.86 + t * 0.1;
      const ry = 0.61 + belly * 0.035;
      const hf = uy < 0.25 ? (0.25 - uy) * flareExtra : 0;
      const rz = 0.69 + belly * 0.175 + hf;
      posAttr.setXYZ(i, vx, cy + uy * ry, uz * rz);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // 7. Level 3 "Nessie-mouflage" Disguise (Emerald Knit Cape + Dorsal Fins + Googly Nessie Crest!)
  const nessieDisguise = new THREE.Group();
  const nessieCape = new THREE.Mesh(buildTailoredCapeGeo(1.22, 0.09), mats.nessieGreen);
  nessieDisguise.add(nessieCape);

  // Cute serrated emerald felt dorsal fins running along Angus's spine
  const finGeo = new THREE.ConeGeometry(0.14, 0.36, 7);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? mats.nessieGreen : mats.goldBrass);
    fin.position.set(-0.42 + i * 0.3, 1.63 + i * 0.02, 0);
    fin.rotation.z = -0.18;
    nessieDisguise.add(fin);
  }
  // Cozy knitted emerald sea-monster scarf around neck crease
  const nessieScarfGeo = new THREE.TorusGeometry(0.45, 0.082, 10, 22);
  nessieScarfGeo.rotateY(Math.PI * 0.5);
  const nessieScarf = new THREE.Mesh(nessieScarfGeo, mats.nessieGreen);
  nessieScarf.position.set(0.62, 0.98, 0);
  nessieScarf.rotation.z = 0.36;
  nessieDisguise.add(nessieScarf);
  nessieDisguise.visible = false;
  bodyPivot.add(nessieDisguise);

  // Googly-Eyed Plush Nessie Headband Crest perched between horns on headPivot!
  const nessieHeadProp = new THREE.Group();
  nessieHeadProp.position.set(0.05, 0.5, 0);
  const nessieCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.nessieGreen
  );
  nessieCap.scale.set(1.06, 0.85, 0.94);
  nessieHeadProp.add(nessieCap);
  const crestFin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 7), mats.goldBrass);
  crestFin.position.set(-0.08, 0.42, 0);
  crestFin.rotation.z = 0.25;
  nessieHeadProp.add(crestFin);
  for (const side of [-1, 1]) {
    const gWhite = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mats.chefWhite);
    gWhite.position.set(0.24, 0.26, side * 0.16);
    const gPupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.buttonEye);
    gPupil.position.set(0.34, 0.26, side * 0.17);
    nessieHeadProp.add(gWhite, gPupil);
  }
  nessieHeadProp.visible = false;
  headPivot.add(nessieHeadProp);
  nessieDisguise.userData.headProp = nessieHeadProp;

  // 8. Level 4 "Her Royal Cow-ness" Disguise (Crimson Velvet Cape + Ermine Trim + Brass Crown!)
  const royalDisguise = new THREE.Group();
  const royalCape = new THREE.Mesh(buildTailoredCapeGeo(1.24, 0.11), mats.royalVelvet);
  royalDisguise.add(royalCape);

  // Plush cream ermine trim along both side hems & shoulder collar
  const ermineGeo = new THREE.SphereGeometry(0.08, 8, 6);
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const vx = -0.62 + t * 1.24;
      const belly = Math.sin(t * Math.PI);
      const cy = 0.86 + t * 0.1;
      const ry = 0.61 + belly * 0.035;
      const rz = 0.69 + belly * 0.175 + 0.05;
      const puff = new THREE.Mesh(ermineGeo, mats.chefWhite);
      puff.position.set(vx, cy - 0.12 * ry, side * 0.98 * rz);
      royalDisguise.add(puff);
    }
  }
  // Golden royal cloak chain across chest
  const chainGeo = new THREE.TorusGeometry(0.45, 0.055, 8, 20);
  chainGeo.rotateY(Math.PI * 0.5);
  const chain = new THREE.Mesh(chainGeo, mats.goldBrass);
  chain.position.set(0.62, 0.98, 0);
  chain.rotation.z = 0.36;
  royalDisguise.add(chain);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), mats.goldBrass);
  medal.rotation.z = Math.PI * 0.5;
  medal.position.set(0.96, 0.64, 0);
  royalDisguise.add(medal);
  royalDisguise.visible = false;
  bodyPivot.add(royalDisguise);

  // Jaunty Tilted Gleaming Brass Crown perched snugly between Angus's horns!
  const royalHeadProp = new THREE.Group();
  royalHeadProp.position.set(0.06, 0.52, 0);
  royalHeadProp.rotation.set(0.12, 0, -0.14);
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.24, 12), mats.goldBrass);
  crownBand.position.y = 0.12;
  const crownCap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), mats.royalVelvet);
  crownCap.position.y = 0.22;
  crownCap.scale.set(1, 0.65, 1);
  royalHeadProp.add(crownBand, crownCap);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), mats.goldBrass);
    spike.position.set(Math.cos(a) * 0.27, 0.3, Math.sin(a) * 0.27);
    royalHeadProp.add(spike);
  }
  royalHeadProp.visible = false;
  headPivot.add(royalHeadProp);
  royalDisguise.userData.headProp = royalHeadProp;

  // 9. Level 5 "Cow Over the Moon" Aviator Disguise (Biplane Wings + Silk Scarf + Aviator Helmet!)
  const aviatorDisguise = new THREE.Group();
  // Leather harness strap snugly hugging barrel torso
  const harnessGeo = new THREE.TorusGeometry(0.68, 0.055, 8, 22);
  harnessGeo.rotateY(Math.PI * 0.5);
  const harness = new THREE.Mesh(harnessGeo, mats.leatherBrown);
  harness.position.set(0.08, 0.9, 0);
  harness.scale.set(1, 0.94, 1.08);
  aviatorDisguise.add(harness);

  // Cute tiny striped wooden-and-cream biplane wings mounted cleanly above shoulder line!
  const upperWing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 2.35), mats.creamWool);
  upperWing.position.set(0.06, 1.66, 0);
  const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 2.15), mats.fairStripe);
  lowerWing.position.set(0.06, 1.38, 0);
  aviatorDisguise.add(upperWing, lowerWing);
  for (const sz of [-0.85, 0.85]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.32, 6), mats.goldBrass);
    strut.position.set(0.06, 1.52, sz);
    aviatorDisguise.add(strut);
  }
  // Flowing cream aviator scarf around neck crease with trailing streamer
  const avScarfGeo = new THREE.TorusGeometry(0.45, 0.075, 10, 22);
  avScarfGeo.rotateY(Math.PI * 0.5);
  const avScarf = new THREE.Mesh(avScarfGeo, mats.chefWhite);
  avScarf.position.set(0.62, 0.98, 0);
  avScarf.rotation.z = 0.36;
  const streamer = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.22), mats.chefWhite);
  streamer.position.set(-0.22, 1.52, 0.32);
  streamer.rotation.set(0.15, 0.28, 0.14);
  aviatorDisguise.add(avScarf, streamer);
  aviatorDisguise.visible = false;
  bodyPivot.add(aviatorDisguise);

  // Leather Aviator Helmet + Shiny Brass Flight Goggles on headPivot!
  const aviatorHeadProp = new THREE.Group();
  aviatorHeadProp.position.set(0.05, 0.49, 0);
  const avHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.leatherBrown
  );
  avHelmet.scale.set(1.06, 0.86, 0.95);
  aviatorHeadProp.add(avHelmet);
  for (const side of [-1, 1]) {
    const gRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 8, 14), mats.goldBrass);
    gRim.rotation.y = Math.PI * 0.5;
    gRim.position.set(0.36, 0.12, side * 0.15);
    const gLens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 12), mats.porcelainBlue);
    gLens.rotation.z = Math.PI * 0.5;
    gLens.position.set(0.36, 0.12, side * 0.15);
    aviatorHeadProp.add(gRim, gLens);
  }
  aviatorHeadProp.visible = false;
  headPivot.add(aviatorHeadProp);
  aviatorDisguise.userData.headProp = aviatorHeadProp;

  // Slot right in Angus's snout for proudly carrying the Brass Gate Key
  const heldKeySlot = new THREE.Group();
  heldKeySlot.position.set(0.68, -0.22, 0);
  headPivot.add(heldKeySlot);

  enableShadows(root, true, true);

  let appliedSkin: CowSkin = 'classic';
  const applySkin = (skin: CowSkin) => {
    if (appliedSkin === skin) return;
    appliedSkin = skin;
    const isStar = skin === 'starlight';
    const isGold = skin === 'golden';
    const primaryMat = isStar
      ? mats.starlightWool
      : isGold
        ? mats.goldenFleece
        : mats.gingerWool;
    const darkMat = isStar
      ? mats.starlightWoolDark
      : isGold
        ? mats.goldenFleeceDark
        : mats.gingerWoolDark;
    const hornMat = isStar || isGold ? mats.starlightHorn : mats.hornCream;
    const hoofMat = isStar || isGold ? mats.starlightHorn : mats.hoofDark;

    for (const m of woolPrimaryMeshes) m.material = primaryMat;
    for (const m of woolDarkMeshes) m.material = darkMat;
    for (const m of hornMeshes) m.material = hornMat;
    for (const m of hoofMeshes) m.material = hoofMat;
    collar.material = isStar ? mats.royalVelvet : isGold ? mats.greenTartan : mats.redTartan;
    starlightCharm.visible = isStar || isGold;
  };

  return {
    root,
    bodyPivot,
    headPivot,
    bangsPivot,
    jawMesh,
    tailPivot,
    earLeft,
    earRight,
    legs,
    haySprigs,
    heatherBlooms,
    topiarySprigs,
    cloudSprigs,
    collarGroup,
    missusDisguise,
    nessieDisguise,
    royalDisguise,
    aviatorDisguise,
    heldKeySlot,
    applySkin,
  };
}

export interface FarmerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfCollar: THREE.Mesh;
  scarfTail: THREE.Mesh;
  coatMesh: THREE.Mesh;
  sleeveMeshes: THREE.Mesh[];
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  mustacheGroup: THREE.Group;
  ladyAccessories: THREE.Group;
  hairTuft: THREE.Group;
  heldTinSlot: THREE.Group;
  wornCapSlot: THREE.Group;
  headMat: THREE.MeshPhysicalMaterial;
}

/** Sculpted 3D Tweed Scottish Farmer (faces +X in local space, grounded at y=0) */
export function createFarmerRig(mats: FeltMaterialLibrary): FarmerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. Articulated Legs + Glossy Scottish Wellies
  const legGeo = new THREE.CylinderGeometry(0.12, 0.105, 0.44, 10);
  const bootShaftGeo = new THREE.CylinderGeometry(0.12, 0.115, 0.28, 10);
  const bootFootGeo = new THREE.CapsuleGeometry(0.105, 0.14, 6, 10);
  bootFootGeo.rotateZ(Math.PI / 2);

  const makeLeg = (zOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.68, zOff);

    const trouser = new THREE.Mesh(legGeo, mats.trouserWool);
    trouser.position.y = -0.22;
    pivot.add(trouser);

    const shaft = new THREE.Mesh(bootShaftGeo, mats.wellyBoot);
    shaft.position.y = -0.5;
    pivot.add(shaft);

    const foot = new THREE.Mesh(bootFootGeo, mats.wellyBoot);
    foot.position.set(0.08, -0.59, 0);
    pivot.add(foot);

    return pivot;
  };

  const leftLeg = makeLeg(0.17);
  const rightLeg = makeLeg(-0.17);
  bodyPivot.add(leftLeg, rightLeg);

  // 2. Sculpted Bell-Tapered Herringbone Tweed Coat (LatheGeometry)
  const coatProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.39, 0.35),
    new THREE.Vector2(0.35, 0.72),
    new THREE.Vector2(0.32, 0.88),
    new THREE.Vector2(0.18, 0.94),
    new THREE.Vector2(0.02, 0.95),
  ];
  const coatGeo = new THREE.LatheGeometry(coatProfile, 16);
  const coat = new THREE.Mesh(coatGeo, mats.tweed);
  coat.position.y = 0.56;
  coat.scale.set(0.92, 1.0, 1.08);
  bodyPivot.add(coat);

  // Leather belt & brass buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), mats.wellyBoot);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.94;
  belt.scale.set(0.94, 1.08, 1);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.13), mats.goldBrass);
  buckle.position.set(0.34, 0.94, 0);
  bodyPivot.add(buckle);

  // Brass coat buttons down chest
  const btnGeo = new THREE.SphereGeometry(0.04, 8, 8);
  for (const by of [1.14, 1.32]) {
    const btn = new THREE.Mesh(btnGeo, mats.goldBrass);
    btn.position.set(0.33, by, 0);
    bodyPivot.add(btn);
  }

  // 3. Red Tartan Scarf Collar & Fluttering Tail
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.095, 10, 18), mats.redTartan);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.y = 1.48;
  bodyPivot.add(scarfCollar);

  const scarfTailGeo = new THREE.BoxGeometry(0.12, 0.44, 0.18);
  scarfTailGeo.translate(0, -0.2, 0);
  const scarfTail = new THREE.Mesh(scarfTailGeo, mats.redTartan);
  scarfTail.position.set(-0.26, 1.46, 0.08);
  scarfTail.rotation.z = -0.35;
  bodyPivot.add(scarfTail);

  // 4. Articulated Left & Right Tweed Arms + Peg Hands
  const sleeveGeo = new THREE.CapsuleGeometry(0.115, 0.4, 8, 10);
  const handGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const sleeveMeshes: THREE.Mesh[] = [];
  const makeArm = (zOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0.04, 1.36, zOff);

    const sleeve = new THREE.Mesh(sleeveGeo, mats.tweed);
    sleeve.position.y = -0.24;
    pivot.add(sleeve);
    sleeveMeshes.push(sleeve);

    const hand = new THREE.Mesh(handGeo, mats.skinNormal);
    hand.position.y = -0.5;
    pivot.add(hand);

    return pivot;
  };
  const leftArm = makeArm(0.41);
  const rightArm = makeArm(-0.41);
  bodyPivot.add(leftArm, rightArm);

  // Aristocratic Lady McFluff Accessories (Pearls + Velvet Capelet — visible only on Level 4!)
  const ladyAccessories = new THREE.Group();
  const pearlGeo = new THREE.SphereGeometry(0.046, 8, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    const pearl = new THREE.Mesh(pearlGeo, mats.creamWool);
    pearl.position.set(Math.cos(a) * 0.25, 1.47, Math.sin(a) * 0.25);
    ladyAccessories.add(pearl);
  }
  const brooch = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.goldBrass);
  brooch.position.set(0.28, 1.43, 0);
  const capelet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.44, 0.34, 14, 1, true),
    mats.floralPink
  );
  capelet.position.y = 1.32;
  ladyAccessories.add(brooch, capelet);
  ladyAccessories.visible = false;
  bodyPivot.add(ladyAccessories);

  // Slot where the Prize Shortbread Tin sits in front of his hands while patrolling
  const heldTinSlot = new THREE.Group();
  heldTinSlot.position.set(0.62, 1.06, 0);
  bodyPivot.add(heldTinSlot);

  // 5. Sculpted Expressive Head (clones skin material so face turns RED when annoyed!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0.02, 1.78, 0);
  bodyPivot.add(headPivot);

  const headMat = mats.skinNormal.clone();
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), headMat);
  headPivot.add(headMesh);

  // Plump Scottish nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), headMat);
  nose.position.set(0.31, -0.02, 0);
  headPivot.add(nose);

  // Glossy Button Eyes + Articulated Knit Eyebrows
  const eyeGeo = new THREE.SphereGeometry(0.046, 10, 8);
  const hiGeo = new THREE.SphereGeometry(0.016, 6, 6);
  const browGeo = new THREE.CapsuleGeometry(0.028, 0.1, 6, 8);
  browGeo.rotateX(Math.PI / 2);

  const eyeL = new THREE.Mesh(eyeGeo, mats.buttonEye);
  eyeL.position.set(0.26, 0.06, 0.12);
  const eyeR = new THREE.Mesh(eyeGeo, mats.buttonEye);
  eyeR.position.set(0.26, 0.06, -0.12);
  const hiL = new THREE.Mesh(hiGeo, mats.eyeHighlight);
  hiL.position.set(0.3, 0.08, 0.125);
  const hiR = new THREE.Mesh(hiGeo, mats.eyeHighlight);
  hiR.position.set(0.3, 0.08, -0.125);
  headPivot.add(eyeL, eyeR, hiL, hiR);

  const browLeft = new THREE.Mesh(browGeo, mats.mustacheGrey);
  browLeft.position.set(0.27, 0.15, 0.13);
  const browRight = new THREE.Mesh(browGeo, mats.mustacheGrey);
  browRight.position.set(0.27, 0.15, -0.13);
  headPivot.add(browLeft, browRight);

  // Big Bushy Sculpted White-Grey Walrus Mustache (hidden on Level 4 for Lady McFluff!)
  const mustacheGroup = new THREE.Group();
  const stacheGeo = new THREE.CapsuleGeometry(0.075, 0.18, 8, 10);
  stacheGeo.rotateX(Math.PI / 2);
  const stacheL = new THREE.Mesh(stacheGeo, mats.mustacheGrey);
  stacheL.position.set(0.29, -0.11, 0.11);
  stacheL.rotation.set(0.25, -0.22, -0.12);
  const stacheR = new THREE.Mesh(stacheGeo, mats.mustacheGrey);
  stacheR.position.set(0.29, -0.11, -0.11);
  stacheR.rotation.set(-0.25, 0.22, -0.12);
  mustacheGroup.add(stacheL, stacheR);
  headPivot.add(mustacheGroup);

  // Wild grey wool hair tufts visible when Flat Cap is knocked off!
  const hairTuft = new THREE.Group();
  const tGeo = new THREE.ConeGeometry(0.055, 0.18, 7);
  const h1 = new THREE.Mesh(tGeo, mats.mustacheGrey);
  h1.position.set(-0.04, 0.34, 0.05);
  h1.rotation.z = 0.25;
  const h2 = new THREE.Mesh(tGeo, mats.mustacheGrey);
  h2.position.set(0.04, 0.35, -0.04);
  h2.rotation.z = -0.2;
  hairTuft.add(h1, h2);
  headPivot.add(hairTuft);

  const wornCapSlot = new THREE.Group();
  wornCapSlot.position.set(0.02, 0.28, 0);
  headPivot.add(wornCapSlot);

  enableShadows(root, true, true);

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfCollar,
    scarfTail,
    coatMesh: coat,
    sleeveMeshes,
    browLeft,
    browRight,
    mustacheGroup,
    ladyAccessories,
    hairTuft,
    heldTinSlot,
    wornCapSlot,
    headMat,
  };
}

/** 3D Tartan Prize Shortbread Biscuit Tin with Brushed Gold Lid */
export function createShortbreadTinMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.44), mats.redTartan);
  body.position.y = 0.17;
  g.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.48), mats.goldBrass);
  lid.position.y = 0.36;
  g.add(lid);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.26), mats.creamWool);
  label.position.y = 0.41;
  g.add(label);

  enableShadows(g, true, true);
  return g;
}

/** 3D Tweed Scottish Flat Cap */
export function createFlatCapMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.tweed);
  dome.scale.set(1.16, 0.52, 1.0);
  dome.position.set(-0.02, 0.02, 0);
  g.add(dome);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.045, 12), mats.trouserWool);
  brim.scale.set(1.05, 1, 0.9);
  brim.position.set(0.22, 0.02, 0);
  brim.rotation.z = -0.08;
  g.add(brim);

  const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.trouserWool);
  topBtn.position.set(-0.04, 0.19, 0);
  g.add(topBtn);

  enableShadows(g, true, true);
  return g;
}

/** 3D Knitted Tartan Sweater (hanging on clothesline OR crumpled on grass) */
export function createTartanSweaterMesh(mats: FeltMaterialLibrary, withPins: boolean): THREE.Group {
  const g = new THREE.Group();

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.22), mats.greenTartan);
  torso.position.y = -0.5;
  g.add(torso);

  const sleeveGeo = new THREE.BoxGeometry(0.54, 0.24, 0.2);
  const sleeveL = new THREE.Mesh(sleeveGeo, mats.greenTartan);
  sleeveL.position.set(-0.56, -0.26, 0);
  sleeveL.rotation.z = 0.48;
  const sleeveR = new THREE.Mesh(sleeveGeo, mats.greenTartan);
  sleeveR.position.set(0.56, -0.26, 0);
  sleeveR.rotation.z = -0.48;
  g.add(sleeveL, sleeveR);

  // Cream ribbed collar & bottom hem
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.25), mats.creamWool);
  collar.position.y = -0.04;
  const hem = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.24), mats.creamWool);
  hem.position.y = -0.96;
  g.add(collar, hem);

  if (withPins) {
    const pinGeo = new THREE.BoxGeometry(0.08, 0.22, 0.12);
    for (const px of [-0.34, 0.34]) {
      const pin = new THREE.Mesh(pinGeo, mats.woodPlank);
      pin.position.set(px, 0.08, 0);
      g.add(pin);
    }
  }

  enableShadows(g, true, true);
  return g;
}

/** Plump 3D Purple-and-Cream Felt Turnip */
export function createTurnipMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), mats.turnipCream);
  lower.position.y = 0.32;
  const upper = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.turnipPurple);
  upper.position.y = 0.32;
  g.add(lower, upper);

  // Tiny tapered root tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 8), mats.turnipCream);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.04;
  g.add(tip);

  // Leafy felt sprouts on top
  const leafGeo = new THREE.ConeGeometry(0.11, 0.44, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI * 2) / 4 + 0.3;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.cabbageGreen : mats.cabbageLight);
    leaf.position.set(Math.cos(a) * 0.08, 0.78, Math.sin(a) * 0.08);
    leaf.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42);
    g.add(leaf);
  }

  enableShadows(g, true, true);
  return g;
}

/** Fluffy Multi-Layered 3D Felt Cabbage */
export function createCabbageMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mats.cabbageLight);
  core.position.y = 0.34;
  g.add(core);

  const leafGeo = new THREE.SphereGeometry(0.24, 10, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const leaf = new THREE.Mesh(leafGeo, mats.cabbageGreen);
    leaf.position.set(Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22);
    leaf.scale.set(0.85, 1.15, 0.85);
    g.add(leaf);
  }

  enableShadows(g, true, true);
  return g;
}

/** Chunky 3D Orange Hay Bale with Twine Straps */
export function createHayBaleMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.38, 1.48), mats.hayWool);
  body.position.y = 0.69;
  g.add(body);

  // Rounded pillow caps so it feels hand-felted, not sharp!
  const sideCapGeo = new THREE.CylinderGeometry(0.69, 0.69, 1.48, 12);
  sideCapGeo.rotateX(Math.PI / 2);
  const capL = new THREE.Mesh(sideCapGeo, mats.hayWool);
  capL.position.set(-1.14, 0.69, 0);
  capL.scale.set(0.32, 1, 1);
  const capR = new THREE.Mesh(sideCapGeo, mats.hayWool);
  capR.position.set(1.14, 0.69, 0);
  capR.scale.set(0.32, 1, 1);
  g.add(capL, capR);

  // Two hemp twine binding belts
  const twineGeo = new THREE.BoxGeometry(0.11, 1.44, 1.54);
  for (const sx of [-0.54, 0.54]) {
    const strap = new THREE.Mesh(twineGeo, mats.darkWood);
    strap.position.set(sx, 0.7, 0);
    g.add(strap);
  }

  enableShadows(g, true, true);
  return g;
}

/** Lush 3D Needle-Felted Purple Heather Bush */
export function createHeatherBushMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();

  const puffs: [number, number, number, number][] = [
    [-0.68, 0.56, 0.22, 0.64],
    [0.68, 0.54, -0.18, 0.62],
    [-0.2, 0.92, -0.14, 0.74],
    [0.34, 0.84, 0.26, 0.68],
    [0, 0.58, 0, 0.72],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), mats.heatherWool);
    m.position.set(px, py, pz);
    g.add(m);
  }

  // Lavender wool blossom French knots
  const knotGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const knots: [number, number, number][] = [
    [-0.86, 0.88, 0.44],
    [-0.25, 1.56, -0.05],
    [0.44, 1.44, 0.35],
    [0.86, 0.92, -0.25],
    [0.12, 1.12, 0.66],
    [-0.54, 1.18, -0.42],
  ];
  for (const [kx, ky, kz] of knots) {
    const k = new THREE.Mesh(knotGeo, mats.heatherBloom);
    k.position.set(kx, ky, kz);
    g.add(k);
  }

  enableShadows(g, true, true);
  return g;
}

/** 3D Swaying Needle-Felted Scottish Pine or Golden Birch Tree */
export function createFeltTreeMesh(mats: FeltMaterialLibrary, kind: 'pine' | 'birch'): THREE.Group {
  const g = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.28, 1.35, 10),
    kind === 'birch' ? mats.birchBark : mats.darkWood
  );
  trunk.position.y = 0.67;
  g.add(trunk);

  if (kind === 'pine') {
    const tiers: [number, number, number, THREE.Material][] = [
      [1.35, 1.45, 1.45, mats.pineDark],
      [2.15, 1.15, 1.35, mats.pineMid],
      [2.9, 0.84, 1.25, mats.pineLight],
    ];
    for (const [y, r, h, mat] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 11), mat);
      cone.position.y = y;
      g.add(cone);
    }
  } else {
    const canopy: [number, number, number, number][] = [
      [-0.55, 1.85, 0.28, 0.72],
      [0.58, 1.92, -0.22, 0.68],
      [0, 2.48, 0, 0.86],
      [0.1, 1.85, 0.45, 0.66],
      [-0.2, 2.02, -0.45, 0.68],
    ];
    for (const [cx, cy, cz, cr] of canopy) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 10), mats.birchGold);
      puff.position.set(cx, cy, cz);
      g.add(puff);
    }
  }

  enableShadows(g, true, true);
  return g;
}

export interface CottageRig {
  root: THREE.Group;
  doorPivot: THREE.Group;
  porchGlow: THREE.Mesh;
}

/** 3D Scottish Felt Cottage + Swinging Door + Wooden Porch + Welcome Mat + Tea Stool */
export function createCottageMesh(mats: FeltMaterialLibrary): CottageRig {
  const g = new THREE.Group();

  const wallW = 6.4;
  const wallH = 3.1;
  const wallD = 4.2;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, wallD), mats.cottageWall);
  wall.position.set(0, wallH * 0.5, 0);
  g.add(wall);

  // Steep Pitched Gabled Slate Roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-wallW * 0.58, 0);
  roofShape.lineTo(0, 2.35);
  roofShape.lineTo(wallW * 0.58, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: wallD + 0.7,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  roofGeo.translate(0, wallH - 0.15, -(wallD + 0.7) * 0.5);
  const roof = new THREE.Mesh(roofGeo, mats.slateRoof);
  g.add(roof);

  // Stone felt chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.85), mats.stoneWall);
  chimney.position.set(2.05, wallH + 1.5, -0.55);
  g.add(chimney);

  // Warm interior doorway backing behind the swinging door
  const doorwayInterior = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.92, 0.08), mats.windowGlow);
  doorwayInterior.position.set(0, 0.97, wallD * 0.5 + 0.01);
  g.add(doorwayInterior);

  // Hinged Front Door Pivot (swings open in 3D!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.59, 0, wallD * 0.5 + 0.05);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.95, 0.14), mats.cottageDoor);
  door.position.set(0.59, 0.98, 0);
  doorPivot.add(door);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mats.goldBrass);
  knob.position.set(0.95, 0.95, 0.11);
  doorPivot.add(knob);
  g.add(doorPivot);

  // Glowing Cottage Windows + Heather Flower Boxes
  for (const wx of [-2.05, 2.05]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.12, 0.16), mats.darkWood);
    winFrame.position.set(wx, 1.75, wallD * 0.5 + 0.04);
    g.add(winFrame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.9, 0.18), mats.windowGlow);
    glass.position.set(wx, 1.75, wallD * 0.5 + 0.06);
    g.add(glass);

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 0.42), mats.darkWood);
    box.position.set(wx, 1.08, wallD * 0.5 + 0.22);
    g.add(box);

    for (const fx of [-0.42, 0, 0.42]) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.heatherBloom);
      fl.position.set(wx + fx, 1.3, wallD * 0.5 + 0.26);
      g.add(fl);
    }
  }

  // Raised Wooden Porch Deck + Front Step + Welcome Mat + Tea Stool
  const porch = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 2.05), mats.woodPlank);
  porch.position.set(0, 0.11, wallD * 0.5 + 1.0);
  g.add(porch);

  const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.46), mats.darkWood);
  step.position.set(0, 0.06, wallD * 0.5 + 2.15);
  g.add(step);

  const welcomeMat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.86), mats.burlap);
  welcomeMat.position.set(0, 0.24, wallD * 0.5 + 1.05);
  g.add(welcomeMat);

  // Subtle glowing porch ring shown when Farmer retreats inside during Finale
  const porchGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffe07d',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
  );
  porchGlow.rotation.x = -Math.PI * 0.5;
  porchGlow.position.set(0, 0.28, wallD * 0.5 + 1.25);
  porchGlow.visible = false;
  g.add(porchGlow);

  // Cute round tea stool on porch corner
  const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), mats.darkWood);
  stoolTop.position.set(2.0, 0.82, wallD * 0.5 + 0.95);
  const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.6, 10), mats.darkWood);
  stoolLeg.position.set(2.0, 0.5, wallD * 0.5 + 0.95);
  const doily = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 12), mats.creamWool);
  doily.position.set(2.0, 0.88, wallD * 0.5 + 0.95);
  g.add(stoolTop, stoolLeg, doily);

  enableShadows(g, true, true);
  porchGlow.castShadow = false;
  porchGlow.receiveShadow = false;
  return { root: g, doorPivot, porchGlow };
}

export interface ClotheslineRig {
  root: THREE.Group;
  hangingSweaterPivot: THREE.Group;
  hangingDressPivot: THREE.Group;
  sockLeft: THREE.Group;
  sockRight: THREE.Group;
}

/** 3D Clothesline Posts, Curved Rope, Socks, Tartan Sweater, and Mrs. McWool's Floral Shawl & Bonnet */
export function createClotheslineRig(
  mats: FeltMaterialLibrary,
  spanWorld: number
): ClotheslineRig {
  const root = new THREE.Group();
  const half = spanWorld * 0.5;

  const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.75, 10);
  const capGeo = new THREE.BoxGeometry(0.55, 0.16, 0.22);
  for (const px of [-half, half]) {
    const post = new THREE.Mesh(postGeo, mats.woodPlank);
    post.position.set(px, 1.375, 0);
    const cross = new THREE.Mesh(capGeo, mats.darkWood);
    cross.position.set(px, 2.6, 0);
    root.add(post, cross);
  }

  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-half, 2.48, 0),
    new THREE.Vector3(-half * 0.45, 2.22, 0),
    new THREE.Vector3(0, 2.12, 0),
    new THREE.Vector3(half * 0.45, 2.22, 0),
    new THREE.Vector3(half, 2.48, 0),
  ]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 20, 0.04, 6, false), mats.ropeCream);
  root.add(rope);

  const makeSock = (mat: THREE.Material, x: number, y: number): THREE.Group => {
    const sg = new THREE.Group();
    sg.position.set(x, y, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.14), mat);
    leg.position.y = -0.26;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.14), mat);
    foot.position.set(0.1, -0.44, 0);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), mats.woodPlank);
    pin.position.y = 0.02;
    sg.add(leg, foot, pin);
    return sg;
  };

  const sockLeft = makeSock(mats.gingerWool, -half * 0.72, 2.34);
  const sockRight = makeSock(mats.heatherWool, half * 0.72, 2.34);
  root.add(sockLeft, sockRight);

  // Hanging Tartan Sweater Pivot (left-center)
  const hangingSweaterPivot = new THREE.Group();
  hangingSweaterPivot.position.set(-half * 0.26, 2.16, 0);
  hangingSweaterPivot.add(createTartanSweaterMesh(mats, true));
  root.add(hangingSweaterPivot);

  // Hanging Mrs. McWool's Floral Shawl & Frilly Bonnet Pivot (right-center!)
  const hangingDressPivot = new THREE.Group();
  hangingDressPivot.position.set(half * 0.28, 2.17, 0);

  const dressSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.05, 10), mats.floralPink);
  dressSkirt.position.y = -0.56;
  dressSkirt.scale.set(1.0, 1.0, 0.36);
  const dressTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 0.28), mats.creamWool);
  dressTrim.position.y = -1.04;
  const hangingBonnet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mats.creamWool);
  hangingBonnet.position.set(0, -0.05, 0.12);
  hangingBonnet.scale.set(1.05, 0.75, 0.85);
  const bonnetBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 7, 14), mats.floralPink);
  bonnetBand.position.set(0, -0.05, 0.12);
  const pinA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), mats.woodPlank);
  pinA.position.set(-0.22, 0.08, 0);
  const pinB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.12), mats.woodPlank);
  pinB.position.set(0.22, 0.08, 0);
  hangingDressPivot.add(dressSkirt, dressTrim, hangingBonnet, bonnetBand, pinA, pinB);
  root.add(hangingDressPivot);

  enableShadows(root, true, true);
  return { root, hangingSweaterPivot, hangingDressPivot, sockLeft, sockRight };
}

/** 3D Crossroads Wooden Signpost */
export function createCrossroadsSignpostMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.15, 8), mats.darkWood);
  post.position.y = 1.07;
  g.add(post);

  const plank1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 0.12), mats.creamWool);
  plank1.position.set(0.15, 1.82, 0);
  plank1.rotation.y = 0.25;
  const plank2 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 0.12), mats.creamWool);
  plank2.position.set(-0.12, 1.42, 0);
  plank2.rotation.y = -0.35;
  g.add(plank1, plank2);

  enableShadows(g, true, true);
  return g;
}

/** Gleaming 3D Storybook Brass Meadow Gate Key */
export function createBrassKeyMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), mats.goldBrass);
  bow.position.set(-0.22, 0.16, 0);
  bow.rotation.x = Math.PI * 0.5;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 10), mats.goldBrass);
  shaft.rotation.z = Math.PI * 0.5;
  shaft.position.set(0.2, 0.16, 0);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.18), mats.goldBrass);
  tooth1.position.set(0.36, 0.16, 0.1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.14), mats.goldBrass);
  tooth2.position.set(0.48, 0.16, 0.08);
  g.add(bow, shaft, tooth1, tooth2);
  enableShadows(g, true, true);
  return g;
}

export interface MeadowGateRig {
  root: THREE.Group;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  padlock: THREE.Group;
  beaconRing: THREE.Mesh;
}

/** 3D Rustic Double Wooden Meadow Gate + Archway + Removable Brass Padlock (built into East Wall) */
export function createMeadowGateRig(mats: FeltMaterialLibrary): MeadowGateRig {
  const root = new THREE.Group();

  // Tall stone & timber gate pillars
  const pillarGeo = new THREE.BoxGeometry(0.92, 2.75, 0.92);
  const pNorth = new THREE.Mesh(pillarGeo, mats.stoneWall);
  pNorth.position.set(0, 1.375, -2.1);
  const pSouth = new THREE.Mesh(pillarGeo, mats.stoneWall);
  pSouth.position.set(0, 1.375, 2.1);
  root.add(pNorth, pSouth);

  // Overhead rustic wooden archway lintel + Village Fair sign plank
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 4.9), mats.darkWood);
  lintel.position.set(0, 2.75, 0);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 2.65), mats.creamWool);
  signBoard.position.set(-0.22, 3.16, 0);
  const ribbonTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 2.72), mats.redTartan);
  ribbonTrim.position.set(-0.22, 3.5, 0);
  root.add(lintel, signBoard, ribbonTrim);

  // Swinging Double Wooden Gate Leaves
  const makeLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, side * 1.68);
    const dir = -side;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.55, 0.18), mats.woodPlank);
    post.position.set(0, 0.84, dir * 0.1);
    const tipPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.42, 0.16), mats.woodPlank);
    tipPost.position.set(0, 0.78, dir * 1.52);
    pivot.add(post, tipPost);
    for (const ry of [0.42, 0.86, 1.28]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.58), mats.woodPlank);
      bar.position.set(0, ry, dir * 0.82);
      pivot.add(bar);
    }
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.72), mats.darkWood);
    diag.position.set(0, 0.85, dir * 0.82);
    diag.rotation.x = side * 0.48;
    pivot.add(diag);
    return pivot;
  };

  const leftLeaf = makeLeaf(-1);
  const rightLeaf = makeLeaf(1);
  root.add(leftLeaf, rightLeaf);

  // Gleaming 3D Brass Padlock hanging at the center latch
  const padlock = new THREE.Group();
  padlock.position.set(-0.26, 0.96, 0);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14, Math.PI), mats.goldBrass);
  shackle.position.y = 0.22;
  shackle.rotation.y = Math.PI * 0.5;
  const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.34), mats.goldBrass);
  const keyhole = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.hoofDark);
  keyhole.position.set(-0.11, 0, 0);
  padlock.add(shackle, lockBody, keyhole);
  root.add(padlock);

  // Ground beacon ring on yard side of the gate (glows when Angus holds the key!)
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.22, 24),
    new THREE.MeshBasicMaterial({
      color: '#f8d568',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.set(-1.75, 0.08, 0);
  beaconRing.visible = false;
  root.add(beaconRing);

  enableShadows(root, true, true);
  beaconRing.castShadow = false;
  beaconRing.receiveShadow = false;
  return { root, leftLeaf, rightLeaf, padlock, beaconRing };
}

/** Level 2: Plump Ribbed 3D Felt Fair Pumpkin */
export function createPumpkinMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const lobeGeo = new THREE.SphereGeometry(0.32, 10, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const lobe = new THREE.Mesh(lobeGeo, mats.pumpkinOrange);
    lobe.position.set(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14);
    lobe.scale.set(0.95, 1.05, 0.95);
    g.add(lobe);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.28, 7), mats.pineDark);
  stem.position.set(0.03, 0.72, 0);
  stem.rotation.z = -0.28;
  g.add(stem);
  enableShadows(g, true, true);
  return g;
}

/** Level 2: Prize Highland Berry Pie with Lattice Crust & Blue Ribbon */
export function createBerryPieMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.22, 16), mats.pieCrust);
  dish.position.y = 0.12;
  const filling = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), mats.berryFilling);
  filling.position.y = 0.22;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.065, 8, 18), mats.pieCrust);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.24;
  g.add(dish, filling, rim);

  // Lattice pastry strips
  const stripGeo = new THREE.BoxGeometry(0.68, 0.035, 0.07);
  for (const off of [-0.14, 0.14]) {
    const s1 = new THREE.Mesh(stripGeo, mats.pieCrust);
    s1.position.set(0, 0.265, off);
    const s2 = new THREE.Mesh(stripGeo, mats.pieCrust);
    s2.position.set(off, 0.27, 0);
    s2.rotation.y = Math.PI * 0.5;
    g.add(s1, s2);
  }
  // Tiny Blue Judge's Prize Ribbon rosette!
  const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10), mats.blueRibbon);
  rosette.position.set(0.36, 0.18, 0);
  rosette.rotation.z = Math.PI * 0.5;
  g.add(rosette);
  enableShadows(g, true, true);
  return g;
}

/** Level 2: Tall Puffed Pleated White Fair Judge / Baker Toque Hat */
export function createChefToqueMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.26, 14), mats.chefWhite);
  band.position.y = 0.14;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.06, 14), mats.blueRibbon);
  ribbon.position.y = 0.07;
  g.add(band, ribbon);

  const puffGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const puffs: [number, number, number][] = [
    [0, 0.44, 0],
    [0.16, 0.36, 0.12],
    [-0.16, 0.36, 0.12],
    [0.16, 0.36, -0.12],
    [-0.16, 0.36, -0.12],
  ];
  for (const [px, py, pz] of puffs) {
    const p = new THREE.Mesh(puffGeo, mats.chefWhite);
    p.position.set(px, py, pz);
    g.add(p);
  }
  enableShadows(g, true, true);
  return g;
}

/** Level 2: Striped Felt Market Stall with Timber Counter & Wool Baskets */
export function createMarketStallMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.6), mats.woodPlank);
  counter.position.y = 0.525;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.2, 1.7), mats.redTartan);
  cloth.position.y = 1.06;
  g.add(counter, cloth);

  const poleGeo = new THREE.CylinderGeometry(0.09, 0.1, 2.9, 8);
  for (const [px, pz] of [[-2.05, -0.7], [2.05, -0.7], [-2.05, 0.7], [2.05, 0.7]]) {
    const p = new THREE.Mesh(poleGeo, mats.darkWood);
    p.position.set(px, 1.45, pz);
    g.add(p);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 2.3), mats.fairStripe);
  awning.position.set(0, 2.92, 0.1);
  awning.rotation.x = 0.24;
  g.add(awning);

  // Cute yarn balls on the stall counter
  const yarnMats = [mats.gingerWool, mats.heatherWool, mats.hayWool, mats.greenTartan];
  for (let i = 0; i < 4; i++) {
    const yarn = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), yarnMats[i]);
    yarn.position.set(-1.35 + i * 0.9, 1.36, 0.15);
    g.add(yarn);
  }
  enableShadows(g, true, true);
  return g;
}

export interface BandstandRig {
  root: THREE.Group;
  drumPivot: THREE.Group;
}

/** Level 2: Octagonal Wooden Village Bandstand with Felt Bass Drum & Tartan Bagpipes */
export function createBandstandRig(mats: FeltMaterialLibrary): BandstandRig {
  const root = new THREE.Group();

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.75, 0.42, 8), mats.woodPlank);
  deck.position.y = 0.21;
  root.add(deck);

  const postGeo = new THREE.CylinderGeometry(0.09, 0.1, 2.7, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.25;
    const post = new THREE.Mesh(postGeo, mats.darkWood);
    post.position.set(Math.cos(a) * 2.25, 1.65, Math.sin(a) * 2.25);
    root.add(post);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.25, 1.65, 8), mats.slateRoof);
  roof.position.y = 3.72;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.goldBrass);
  finial.position.y = 4.58;
  root.add(roof, finial);

  // Big Comedic Highland Bass Drum + Stand (wobbles wildly when bonked!)
  const drumPivot = new THREE.Group();
  drumPivot.position.set(-0.25, 0.42, 0.1);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.72), mats.darkWood);
  stand.position.y = 0.32;
  const drumShell = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.56, 16), mats.redTartan);
  drumShell.rotation.z = Math.PI * 0.5;
  drumShell.position.y = 1.05;
  const drumHeadL = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.6, 16), mats.creamWool);
  drumHeadL.rotation.z = Math.PI * 0.5;
  drumHeadL.position.y = 1.05;
  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 8, 18), mats.goldBrass);
  brassRim.rotation.y = Math.PI * 0.5;
  brassRim.position.set(0.28, 1.05, 0);
  drumPivot.add(stand, drumShell, drumHeadL, brassRim);

  // Tartan Bagpipes leaning beside the drum
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.greenTartan);
  bag.position.set(0.95, 0.78, -0.35);
  bag.scale.set(1.25, 0.85, 0.8);
  drumPivot.add(bag);
  for (let i = 0; i < 3; i++) {
    const drone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 7), mats.darkWood);
    drone.position.set(0.95 + (i - 1) * 0.14, 1.35, -0.38);
    drone.rotation.z = (i - 1) * 0.18;
    drumPivot.add(drone);
  }
  root.add(drumPivot);

  enableShadows(root, true, true);
  return { root, drumPivot };
}

/** Level 2: Octagonal Stone Village Wishing Fountain with Ribbed Corduroy Water */
export function createWishingFountainMesh(
  mats: FeltMaterialLibrary,
  radiusWorld: number
): THREE.Group {
  const g = new THREE.Group();

  // Outer stone rim wall
  const rimSegments = 12;
  const segW = (Math.PI * 2 * radiusWorld) / rimSegments + 0.18;
  const segGeo = new THREE.BoxGeometry(segW, 0.68, 0.52);
  for (let i = 0; i < rimSegments; i++) {
    const a = (i * Math.PI * 2) / rimSegments;
    const seg = new THREE.Mesh(segGeo, mats.stoneWall);
    seg.position.set(Math.cos(a) * radiusWorld, 0.34, Math.sin(a) * radiusWorld);
    seg.rotation.y = -a + Math.PI * 0.5;
    g.add(seg);
  }

  // Sparkling corduroy water basin
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusWorld - 0.12, radiusWorld - 0.12, 0.32, 24),
    mats.corduroyWater
  );
  water.position.y = 0.24;
  g.add(water);

  // Central sculpted stone pedestal & tiered bowls
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 1.45, 10), mats.stoneWall);
  base.position.y = 0.72;
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.62, 0.36, 12), mats.stoneWall);
  bowl1.position.y = 1.42;
  const bowlWater = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.1, 12), mats.corduroyWater);
  bowlWater.position.y = 1.58;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.9, 10), mats.stoneWall);
  spire.position.y = 1.95;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.goldBrass);
  finial.position.y = 2.48;
  g.add(base, bowl1, bowlWater, spire, finial);

  enableShadows(g, true, true);
  return g;
}

/** Level 2: Fair Pie Judge's Trestle Table with Trophy Bell & Ribbon */
export function createJudgeTableMesh(mats: FeltMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.0), mats.woodPlank);
  top.position.y = 1.15;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.65, 2.12), mats.redTartan);
  cloth.position.y = 0.92;
  const legGeo = new THREE.BoxGeometry(0.18, 1.1, 0.18);
  for (const [lx, lz] of [[-2.3, -0.8], [2.3, -0.8], [-2.3, 0.8], [2.3, 0.8]]) {
    const l = new THREE.Mesh(legGeo, mats.darkWood);
    l.position.set(lx, 0.55, lz);
    g.add(l);
  }
  // Golden Judge Trophy Cup & Brass Bell on table
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.14, 0.45, 12), mats.goldBrass);
  cup.position.set(-1.6, 1.48, 0);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 10), mats.goldBrass);
  bell.position.set(1.65, 1.38, 0.2);
  g.add(top, cloth, cup, bell);

  enableShadows(g, true, true);
  return g;
}

/** Level 2: Overhead Festival Tartan Bunting String between two poles */
export function createBuntingStringMesh(
  mats: FeltMaterialLibrary,
  ax: number,
  az: number,
  bx: number,
  bz: number
): THREE.Group {
  const g = new THREE.Group();
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8);
  const pA = new THREE.Mesh(poleGeo, mats.darkWood);
  pA.position.set(ax, 1.8, az);
  const pB = new THREE.Mesh(poleGeo, mats.darkWood);
  pB.position.set(bx, 1.8, bz);
  g.add(pA, pB);

  const midX = (ax + bx) * 0.5;
  const midZ = (az + bz) * 0.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ax, 3.45, az),
    new THREE.Vector3(midX, 2.85, midZ),
    new THREE.Vector3(bx, 3.45, bz),
  ]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.03, 6, false), mats.ropeCream);
  g.add(rope);

  const flagMats = [mats.redTartan, mats.greenTartan, mats.goldBrass, mats.floralPink, mats.blueRibbon];
  const flagGeo = new THREE.ConeGeometry(0.22, 0.42, 3);
  flagGeo.rotateX(Math.PI);
  for (let i = 1; i <= 9; i++) {
    const pt = curve.getPoint(i / 10);
    const flag = new THREE.Mesh(flagGeo, flagMats[i % flagMats.length]);
    flag.position.set(pt.x, pt.y - 0.2, pt.z);
    g.add(flag);
  }

  enableShadows(g, true, false);
  return g;
}

export interface VillagerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

/** Composite 3D needle-felted Scottish Villagers, Royal Corgis, Guards & Clockwork Sheep */
export function createVillagerRig(mats: FeltMaterialLibrary, role: VillagerRole): VillagerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Special Quadruped Critters: Royal Felt Corgi (Level 4) & Clockwork Felt Sheep (Level 5)!
  if (role === 'corgi' || role === 'clocksheep') {
    const isCorgi = role === 'corgi';
    const bodyMat = isCorgi ? mats.gingerWool : mats.cloudFluff;
    const faceMat = isCorgi ? mats.creamWool : mats.hoofDark;

    const torsoGeo = new THREE.CapsuleGeometry(isCorgi ? 0.24 : 0.34, isCorgi ? 0.44 : 0.38, 10, 14);
    torsoGeo.rotateZ(Math.PI / 2);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.set(0, isCorgi ? 0.38 : 0.52, 0);
    bodyPivot.add(torso);

    if (isCorgi) {
      // Fluffy white corgi chest & stubby wagging tail
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.chefWhite);
      chest.position.set(0.24, 0.34, 0);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.chefWhite);
      tail.position.set(-0.4, 0.48, 0);
      bodyPivot.add(chest, tail);
    } else {
      // Fluffy extra wool puffs + gleaming spinning brass wind-up key on sheep's back!
      const puffGeo = new THREE.SphereGeometry(0.18, 8, 6);
      for (const [px, py, pz] of [
        [-0.22, 0.66, 0.2],
        [0.12, 0.7, -0.18],
        [0.0, 0.78, 0.0],
        [-0.18, 0.54, -0.24],
      ]) {
        const pf = new THREE.Mesh(puffGeo, mats.cloudFluff);
        pf.position.set(px, py, pz);
        bodyPivot.add(pf);
      }
      const keyPivot = new THREE.Group();
      keyPivot.position.set(-0.04, 0.92, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 8), mats.goldBrass);
      stem.position.y = 0.12;
      const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 12), mats.goldBrass);
      loopL.position.set(0, 0.32, 0.11);
      const loopR = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 6, 12), mats.goldBrass);
      loopR.position.set(0, 0.32, -0.11);
      keyPivot.add(stem, loopL, loopR);
      bodyPivot.add(keyPivot);
      root.userData.windupKey = keyPivot;
    }

    const legH = isCorgi ? 0.24 : 0.32;
    const legGeo = new THREE.CylinderGeometry(0.068, 0.058, legH, 8);
    const makeQuadLeg = (lx: number, lz: number): THREE.Group => {
      const p = new THREE.Group();
      p.position.set(lx, legH, lz);
      const mesh = new THREE.Mesh(legGeo, isCorgi ? mats.chefWhite : mats.hoofDark);
      mesh.position.y = -legH * 0.5;
      p.add(mesh);
      return p;
    };
    const leftArm = makeQuadLeg(0.22, 0.15);
    const rightArm = makeQuadLeg(0.22, -0.15);
    const leftLeg = makeQuadLeg(-0.24, 0.15);
    const rightLeg = makeQuadLeg(-0.24, -0.15);
    bodyPivot.add(leftArm, rightArm, leftLeg, rightLeg);

    const headPivot = new THREE.Group();
    headPivot.position.set(isCorgi ? 0.38 : 0.42, isCorgi ? 0.56 : 0.64, 0);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(isCorgi ? 0.22 : 0.21, 12, 10), isCorgi ? mats.gingerWool : faceMat);
    headPivot.add(head);

    if (isCorgi) {
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mats.chefWhite);
      snout.position.set(0.2, -0.05, 0);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mats.buttonEye);
      nose.position.set(0.3, -0.02, 0);
      headPivot.add(snout, nose);
      // Iconic big pointy corgi ears!
      const earGeo = new THREE.ConeGeometry(0.085, 0.24, 6);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, mats.gingerWool);
        ear.position.set(-0.02, 0.24, side * 0.13);
        ear.rotation.x = side * 0.22;
        headPivot.add(ear);
      }
    } else {
      const topWool = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.cloudFluff);
      topWool.position.set(-0.02, 0.16, 0);
      headPivot.add(topWool);
      const earGeo = new THREE.SphereGeometry(0.09, 8, 6);
      earGeo.scale(0.6, 0.4, 1.5);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(earGeo, mats.hoofDark);
        ear.position.set(-0.04, 0.04, side * 0.22);
        headPivot.add(ear);
      }
    }

    const eyeGeo = new THREE.SphereGeometry(0.038, 8, 6);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, isCorgi ? mats.buttonEye : mats.goldBrass);
      eye.position.set(0.17, 0.05, side * 0.1);
      headPivot.add(eye);
    }

    root.userData.isQuadruped = true;
    enableShadows(root, true, true);
    return { root, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
  }

  // Humanoid Scottish Townsfolk, Tourists & Royal Bearskin Guards
  const coatMat =
    role === 'piper'
      ? mats.greenTartan
      : role === 'baker'
        ? mats.floralPink
        : role === 'elder'
          ? mats.hayWool
          : role === 'fairgoer'
            ? mats.heatherWool
            : role === 'tourist'
              ? mats.blueRibbon
              : role === 'guard'
                ? mats.royalVelvet
                : mats.redTartan;

  const trimMat =
    role === 'piper'
      ? mats.redTartan
      : role === 'baker'
        ? mats.chefWhite
        : role === 'elder'
          ? mats.tweed
          : role === 'fairgoer'
            ? mats.creamWool
            : role === 'tourist'
              ? mats.hayWool
              : role === 'guard'
                ? mats.goldBrass
                : mats.blueRibbon;

  // 1. Articulated Legs + Boots
  const legGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.42, 8);
  const bootGeo = new THREE.CapsuleGeometry(0.095, 0.12, 6, 8);
  bootGeo.rotateZ(Math.PI / 2);

  const makeLeg = (zOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.62, zOff);
    const leg = new THREE.Mesh(legGeo, mats.trouserWool);
    leg.position.y = -0.21;
    const boot = new THREE.Mesh(bootGeo, mats.wellyBoot);
    boot.position.set(0.06, -0.5, 0);
    pivot.add(leg, boot);
    return pivot;
  };
  const leftLeg = makeLeg(0.15);
  const rightLeg = makeLeg(-0.15);
  bodyPivot.add(leftLeg, rightLeg);

  // 2. Sculpted Bell Coat / Kilt Silhouette
  const coatProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.41, 0.02),
    new THREE.Vector2(0.37, 0.34),
    new THREE.Vector2(0.32, 0.68),
    new THREE.Vector2(0.28, 0.84),
    new THREE.Vector2(0.15, 0.9),
    new THREE.Vector2(0.02, 0.91),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 14), coatMat);
  coat.position.y = 0.52;
  coat.scale.set(0.92, 1.0, 1.06);
  bodyPivot.add(coat);

  // Role-specific torso detail
  if (role === 'baker') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.48), mats.chefWhite);
    apron.position.set(0.29, 0.86, 0);
    bodyPivot.add(apron);
  } else if (role === 'piper') {
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.62), mats.redTartan);
    sash.position.set(0.06, 1.12, 0);
    sash.rotation.x = 0.48;
    bodyPivot.add(sash);
  } else if (role === 'tourist') {
    // Dangling retro felt tourist camera!
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.26), mats.hoofDark);
    camBody.position.set(0.32, 1.06, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 10), mats.goldBrass);
    lens.rotation.z = Math.PI * 0.5;
    lens.position.set(0.42, 1.06, 0);
    bodyPivot.add(camBody, lens);
  } else if (role === 'guard') {
    // Crisp white cross-belt + brass buttons on royal guard tunic!
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 16), mats.chefWhite);
    belt.rotation.x = Math.PI * 0.5;
    belt.position.y = 0.92;
    bodyPivot.add(belt);
    for (const by of [1.08, 1.24]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), mats.goldBrass);
      btn.position.set(0.32, by, 0);
      bodyPivot.add(btn);
    }
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 14), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.4;
  bodyPivot.add(collar);

  // 3. Articulated Arms + Felt Mittens
  const armGeo = new THREE.CylinderGeometry(0.095, 0.085, 0.46, 8);
  const handGeo = new THREE.SphereGeometry(0.095, 8, 8);
  const makeArm = (zOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0.04, 1.32, zOff);
    const sleeve = new THREE.Mesh(armGeo, coatMat);
    sleeve.position.y = -0.22;
    const hand = new THREE.Mesh(handGeo, mats.skinNormal);
    hand.position.y = -0.48;
    pivot.add(sleeve, hand);
    return pivot;
  };
  const leftArm = makeArm(0.36);
  const rightArm = makeArm(-0.36);
  bodyPivot.add(leftArm, rightArm);

  if (role === 'piper') {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.redTartan);
    bag.scale.set(1.2, 0.85, 0.85);
    bag.position.set(0.16, -0.35, -0.06);
    leftArm.add(bag);
    const droneGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.68, 6);
    for (let i = 0; i < 2; i++) {
      const dr = new THREE.Mesh(droneGeo, mats.darkWood);
      dr.position.set(0.08 - i * 0.08, -0.02, -0.08 + i * 0.06);
      dr.rotation.z = 0.35 + i * 0.14;
      leftArm.add(dr);
    }
  }

  // 4. Head + Glossy Button Eyes + Distinct Scottish Hats!
  const headPivot = new THREE.Group();
  headPivot.position.set(0.02, 1.68, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.skinNormal);
  headPivot.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.skinNormal);
  nose.position.set(0.26, -0.02, 0);
  headPivot.add(nose);

  const eyeGeo = new THREE.SphereGeometry(0.044, 8, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mats.buttonEye);
    eye.position.set(0.23, 0.05, s * 0.11);
    headPivot.add(eye);
  }

  if (role === 'elder') {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.mustacheGrey);
    beard.scale.set(0.85, 1.15, 1.1);
    beard.position.set(0.18, -0.17, 0);
    headPivot.add(beard);

    const tam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.14, 14), mats.tweed);
    tam.position.set(-0.02, 0.25, 0);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.redTartan);
    pom.position.set(-0.02, 0.35, 0);
    headPivot.add(tam, pom);
  } else if (role === 'piper') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.24), mats.trouserWool);
    cap.position.set(0, 0.26, 0);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mats.redTartan);
    pom.position.set(0, 0.38, 0);
    headPivot.add(cap, pom);
  } else if (role === 'baker') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.gingerWoolDark);
    bun.position.set(-0.24, 0.08, 0);
    const scarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.chefWhite
    );
    scarf.position.y = 0.04;
    headPivot.add(bun, scarf);
  } else if (role === 'fairgoer') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 16), mats.creamWool);
    brim.position.y = 0.2;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12), mats.heatherBloom);
    crown.position.y = 0.3;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.goldBrass);
    flower.position.set(0.22, 0.27, 0.16);
    headPivot.add(brim, crown, flower);
  } else if (role === 'tourist') {
    // Cozy tweed bucket hat!
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 14), mats.tweed);
    brim.position.y = 0.22;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.2, 12), mats.tweed);
    top.position.y = 0.34;
    headPivot.add(brim, top);
  } else if (role === 'guard') {
    // Iconic Tall Fuzzy Black Bearskin Royal Guard Hat + brass chinstrap!
    const bearskin = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.52, 10, 14), mats.hoofDark);
    bearskin.position.set(0, 0.5, 0);
    const chinstrap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 14), mats.goldBrass);
    chinstrap.rotation.y = Math.PI * 0.5;
    chinstrap.position.set(0.05, 0.02, 0);
    headPivot.add(bearskin, chinstrap);
  } else {
    const tam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.26, 0.14, 14), mats.redTartan);
    tam.position.set(-0.02, 0.24, 0);
    tam.rotation.z = -0.14;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mats.goldBrass);
    pom.position.set(0, 0.35, 0);
    headPivot.add(tam, pom);
  }

  enableShadows(root, true, true);

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };
}

// ── LEVEL 6: SKY HIGHLANDS — FLYING COW COMPOSITE 3D MODELS ─────────────────

export interface SkyBaronBiplaneRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  propellerPivot: THREE.Group;
  scarfTail: THREE.Mesh;
}

/** Composite 3D Needle-Felted Red-Tartan Biplane piloted by Baron Von Wool (faces +X) */
export function createSkyBaronBiplaneRig(mats: FeltMaterialLibrary): SkyBaronBiplaneRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. Tapered Fuselage + Brass Nose Cowl
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.55, 14), mats.goldBrass);
  nose.rotation.z = -Math.PI * 0.5;
  nose.position.set(1.08, 0.85, 0);
  bodyPivot.add(nose);

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 1.55, 10, 16), mats.redTartan);
  fuselage.rotation.z = Math.PI * 0.5;
  fuselage.position.set(-0.08, 0.85, 0);
  bodyPivot.add(fuselage);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 12), mats.redTartan);
  tailCone.rotation.z = Math.PI * 0.5;
  tailCone.position.set(-1.38, 0.9, 0);
  bodyPivot.add(tailCone);

  // 2. Twin Biplane Wings + Brass Struts + Tail Stabilizers
  const upperWing = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 3.65), mats.fairStripe);
  upperWing.position.set(0.35, 1.68, 0);
  const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 3.25), mats.creamWool);
  lowerWing.position.set(0.3, 0.56, 0);
  bodyPivot.add(upperWing, lowerWing);

  for (const sz of [-1.25, -0.58, 0.58, 1.25]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.14, 6), mats.goldBrass);
    strut.position.set(0.32, 1.12, sz);
    bodyPivot.add(strut);
  }

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.09), mats.redTartan);
  tailFin.position.set(-1.62, 1.24, 0);
  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 1.38), mats.creamWool);
  tailPlane.position.set(-1.58, 0.96, 0);
  bodyPivot.add(tailFin, tailPlane);

  // Landing Gear Wheels
  for (const sz of [-0.46, 0.46]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.55, 6), mats.darkWood);
    leg.position.set(0.45, 0.28, sz * 0.75);
    leg.rotation.x = sz > 0 ? -0.35 : 0.35;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), mats.hoofDark);
    wheel.rotation.x = Math.PI * 0.5;
    wheel.position.set(0.48, 0.1, sz);
    bodyPivot.add(leg, wheel);
  }

  // 3. Spinning Brass Propeller Pivot
  const propellerPivot = new THREE.Group();
  propellerPivot.position.set(1.42, 0.85, 0);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 10), mats.goldBrass);
  spinner.rotation.z = -Math.PI * 0.5;
  spinner.position.x = 0.14;
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.16), mats.darkWood);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 1.32), mats.darkWood);
  propellerPivot.add(spinner, blade1, blade2);
  bodyPivot.add(propellerPivot);

  // 4. Baron Von Wool seated in Cockpit (Goggles, Mustache, Fluttering Scarf!)
  const cockpitRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 8, 16), mats.leatherBrown);
  cockpitRim.rotation.x = Math.PI * 0.5;
  cockpitRim.position.set(-0.22, 1.3, 0);
  bodyPivot.add(cockpitRim);

  const baronHead = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mats.skinNormal);
  baronHead.position.set(-0.2, 1.56, 0);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.leatherBrown
  );
  helmet.position.set(-0.2, 1.59, 0);
  bodyPivot.add(baronHead, helmet);

  for (const s of [-1, 1]) {
    const gog = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 6, 10), mats.goldBrass);
    gog.rotation.y = Math.PI * 0.5;
    gog.position.set(0.03, 1.6, s * 0.095);
    bodyPivot.add(gog);
  }
  const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 8), mats.mustacheGrey);
  stache.rotation.x = Math.PI * 0.5;
  stache.position.set(0.04, 1.46, 0);
  bodyPivot.add(stache);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.2), mats.chefWhite);
  scarfTail.position.set(-0.76, 1.48, 0.06);
  bodyPivot.add(scarfTail);

  enableShadows(root, true, true);
  return { root, bodyPivot, propellerPivot, scarfTail };
}

export interface SkyRingRig {
  root: THREE.Group;
  ringPivot: THREE.Group;
  innerGlowMat: THREE.MeshBasicMaterial;
}

/** Gleaming Brass & Tartan Aerial Sky Ring for Level 6 Flying Cow Circuit */
export function createSkyRingMesh(mats: FeltMaterialLibrary): SkyRingRig {
  const root = new THREE.Group();
  const ringPivot = new THREE.Group();
  root.add(ringPivot);

  // Outer brass hoop (hole faces along X axis in local space!)
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.16, 12, 28), mats.goldBrass);
  hoop.rotation.y = Math.PI * 0.5;
  ringPivot.add(hoop);

  // Tartan cloth accent bands around hoop
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI * 2) / 4;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.harvestMoon);
    star.position.set(0, Math.cos(a) * 2.12, Math.sin(a) * 2.12);
    ringPivot.add(star);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 12), mats.redTartan);
    band.position.set(0, Math.cos(a + Math.PI * 0.25) * 1.92, Math.sin(a + Math.PI * 0.25) * 1.92);
    band.rotation.x = a + Math.PI * 0.25;
    ringPivot.add(band);
  }

  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: '#ffe27a',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerDisc = new THREE.Mesh(new THREE.RingGeometry(1.38, 1.82, 24), innerGlowMat);
  innerDisc.rotation.y = Math.PI * 0.5;
  ringPivot.add(innerDisc);

  enableShadows(root, true, false);
  return { root, ringPivot, innerGlowMat };
}

/** Quilted 3D Needle-Felted Tartan Hot-Air Balloon for Level 6 */
export function createSkyBalloonMesh(mats: FeltMaterialLibrary, colorIndex: number): THREE.Group {
  const g = new THREE.Group();
  const envMat =
    colorIndex % 3 === 0 ? mats.redTartan : colorIndex % 3 === 1 ? mats.floralPink : mats.skyTeal;

  // Plump ribbed hot-air balloon envelope
  const envelope = new THREE.Mesh(new THREE.SphereGeometry(1.72, 18, 14), envMat);
  envelope.position.y = 2.65;
  envelope.scale.set(1.0, 1.18, 1.0);
  g.add(envelope);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.52, 0.9, 14), mats.creamWool);
  skirt.position.y = 1.08;
  g.add(skirt);

  // Decorative brass equator band + top finial
  const eqBand = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.08, 8, 24), mats.goldBrass);
  eqBand.rotation.x = Math.PI * 0.5;
  eqBand.position.y = 2.68;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.goldBrass);
  finial.position.y = 4.72;
  g.add(eqBand, finial);

  // Glowing warm burner flame inside throat
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 8), mats.windowGlow);
  flame.position.y = 0.68;
  g.add(flame);

  // Woven wicker gondola basket + 4 suspension ropes
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.92), mats.woodPlank);
  basket.position.y = -0.32;
  g.add(basket);

  for (const [rx, rz] of [
    [-0.4, -0.4],
    [0.4, -0.4],
    [-0.4, 0.4],
    [0.4, 0.4],
  ]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.05, 6), mats.ropeCream);
    rope.position.set(rx, 0.42, rz);
    g.add(rope);
  }

  enableShadows(g, true, true);
  return g;
}

/** Floating Highland Cloud-Spire Brass Sky-Bell (Level 6 Interactive Gadget!) */
export function createSkyBellSpireMesh(mats: FeltMaterialLibrary): {
  root: THREE.Group;
  actionPivot: THREE.Group;
  beaconRing: THREE.Mesh;
} {
  const root = new THREE.Group();

  // Fluffy Cloud-Island Pedestal
  for (const [ox, oy, oz, r] of [
    [0, -0.35, 0, 1.45],
    [-1.1, -0.5, 0.3, 1.05],
    [1.1, -0.48, -0.25, 1.08],
    [0, -0.55, 1.0, 0.95],
  ]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mats.cloudFluff);
    puff.position.set(ox, oy, oz);
    root.add(puff);
  }

  // Timber & Tartan Belfry Frame
  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.95, 8), mats.darkWood);
    post.position.set(sx, 1.45, 0);
    root.add(post);
  }
  const crossbeam = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 0.34), mats.darkWood);
  crossbeam.position.set(0, 2.88, 0);
  const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.92, 4), mats.redTartan);
  miniRoof.position.set(0, 3.45, 0);
  miniRoof.rotation.y = Math.PI * 0.25;
  root.add(crossbeam, miniRoof);

  // Swinging Giant Brass Sky-Bell!
  const actionPivot = new THREE.Group();
  actionPivot.position.set(0, 2.74, 0);
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.86, 1.15, 16), mats.goldBrass);
  bellBody.position.y = -0.68;
  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 8, 18), mats.goldBrass);
  bellLip.rotation.x = Math.PI * 0.5;
  bellLip.position.y = -1.24;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.hoofDark);
  clapper.position.y = -1.32;
  actionPivot.add(bellBody, bellLip, clapper);
  root.add(actionPivot);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 2.15, 28),
    new THREE.MeshBasicMaterial({
      color: '#ffe27a',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.45;
  root.add(beaconRing);

  enableShadows(root, true, true);
  return { root, actionPivot, beaconRing };
}

/** Giant Quilted Harvest Moon + Starry Leap Archway for Level 6 "Cow Jumped Over the Moon!" Finale */
export function createHarvestMoonArchMesh(mats: FeltMaterialLibrary): {
  root: THREE.Group;
  beaconRing: THREE.Mesh;
} {
  const root = new THREE.Group();

  // Giant Warm Quilted Felt Harvest Moon positioned just east of the Leap Zone!
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.35, 24, 20), mats.harvestMoon);
  moon.position.set(3.2, 2.4, 0);
  root.add(moon);

  // Cute recessed felt lunar crater rings on the moon's face
  const craterSpecs: [number, number, number, number][] = [
    [-0.95, 3.65, 1.45, 0.85],
    [-0.55, 1.55, -1.65, 0.65],
    [-1.12, 2.55, -0.35, 0.52],
    [-0.45, 4.1, -1.1, 0.48],
  ];
  for (const [ox, oy, oz, r] of craterSpecs) {
    const crater = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 8, 16), mats.pieCrust);
    crater.position.set(3.2 + ox * 3.85, oy, oz);
    crater.lookAt(0, oy, oz * 0.5);
    root.add(crater);
  }

  // Golden Starry Leap Archway right in front of the Moon!
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.18, 10, 28), mats.starlightHorn);
  arch.rotation.y = Math.PI * 0.5;
  arch.position.set(-1.6, 2.1, 0);
  root.add(arch);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.harvestMoon);
    star.position.set(-1.6, 2.1 + Math.cos(a) * 2.95, Math.sin(a) * 2.95);
    root.add(star);
  }

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.55, 28),
    new THREE.MeshBasicMaterial({
      color: '#fff1a8',
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconRing.rotation.y = Math.PI * 0.5;
  beaconRing.position.set(-1.6, 2.1, 0);
  root.add(beaconRing);

  enableShadows(root, false, false);
  return { root, beaconRing };
}

/** Secret Collectible: Needle-felted Scottish Golden Thistle with purple bloom tuft & spinning aura ring */
export function createGoldenThistleMesh(mats: FeltMaterialLibrary): THREE.Group {
  const root = new THREE.Group();

  // Golden Stem & Spiky Felt Leaves
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), mats.starlightHorn);
  stem.position.y = 0.42;
  root.add(stem);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 5), mats.starlightHorn);
    leaf.position.set(Math.cos(a) * 0.2, 0.34, Math.sin(a) * 0.2);
    leaf.rotation.z = -Math.cos(a) * 0.95;
    leaf.rotation.x = Math.sin(a) * 0.95;
    root.add(leaf);
  }

  // Sculpted Golden Calyx Cup
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.starlightHorn);
  bulb.position.y = 0.82;
  bulb.scale.set(1.0, 1.15, 1.0);
  root.add(bulb);

  // Fluffy Royal-Purple Scottish Thistle Plume!
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.42, 10), mats.thistlePurple);
  tuft.position.y = 1.16;
  tuft.rotation.x = Math.PI;
  root.add(tuft);
  const tuftCrown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mats.thistlePurple);
  tuftCrown.position.y = 1.24;
  tuftCrown.scale.set(1.05, 0.72, 1.05);
  root.add(tuftCrown);

  // Soft Glowing Ground Halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 22),
    new THREE.MeshBasicMaterial({
      color: '#ffe27a',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  halo.rotation.x = -Math.PI * 0.5;
  halo.position.y = 0.08;
  halo.name = 'thistleHalo';
  root.add(halo);

  enableShadows(root, true, false);
  return root;
}

