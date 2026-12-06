import * as THREE from 'three';

export interface FeltMaterialLibrary {
  meadow: THREE.MeshStandardMaterial;
  burlap: THREE.MeshStandardMaterial;
  corduroyWater: THREE.MeshPhysicalMaterial;
  pondBank: THREE.MeshStandardMaterial;
  gardenSoil: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  stoneWall: THREE.MeshStandardMaterial;
  cottageWall: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  cottageDoor: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  gingerWool: THREE.MeshPhysicalMaterial;
  gingerWoolDark: THREE.MeshPhysicalMaterial;
  creamWool: THREE.MeshPhysicalMaterial;
  hornCream: THREE.MeshStandardMaterial;
  snoutPink: THREE.MeshPhysicalMaterial;
  hoofDark: THREE.MeshStandardMaterial;
  buttonEye: THREE.MeshPhysicalMaterial;
  eyeHighlight: THREE.MeshBasicMaterial;
  hayWool: THREE.MeshPhysicalMaterial;
  heatherWool: THREE.MeshPhysicalMaterial;
  heatherBloom: THREE.MeshPhysicalMaterial;
  pineLight: THREE.MeshPhysicalMaterial;
  pineMid: THREE.MeshPhysicalMaterial;
  pineDark: THREE.MeshPhysicalMaterial;
  birchBark: THREE.MeshStandardMaterial;
  birchGold: THREE.MeshPhysicalMaterial;
  tweed: THREE.MeshPhysicalMaterial;
  trouserWool: THREE.MeshStandardMaterial;
  wellyBoot: THREE.MeshStandardMaterial;
  redTartan: THREE.MeshPhysicalMaterial;
  greenTartan: THREE.MeshPhysicalMaterial;
  goldBrass: THREE.MeshStandardMaterial;
  skinNormal: THREE.MeshPhysicalMaterial;
  mustacheGrey: THREE.MeshPhysicalMaterial;
  turnipPurple: THREE.MeshPhysicalMaterial;
  turnipCream: THREE.MeshPhysicalMaterial;
  cabbageGreen: THREE.MeshPhysicalMaterial;
  cabbageLight: THREE.MeshPhysicalMaterial;
  lilyPad: THREE.MeshStandardMaterial;
  lilyFlower: THREE.MeshStandardMaterial;
  ropeCream: THREE.MeshStandardMaterial;
  floralPink: THREE.MeshPhysicalMaterial;
  pumpkinOrange: THREE.MeshPhysicalMaterial;
  berryFilling: THREE.MeshPhysicalMaterial;
  pieCrust: THREE.MeshStandardMaterial;
  fairStripe: THREE.MeshPhysicalMaterial;
  chefWhite: THREE.MeshPhysicalMaterial;
  blueRibbon: THREE.MeshStandardMaterial;
  nessieGreen: THREE.MeshPhysicalMaterial;
  royalVelvet: THREE.MeshPhysicalMaterial;
  cloudFluff: THREE.MeshPhysicalMaterial;
  leatherBrown: THREE.MeshStandardMaterial;
  porcelainBlue: THREE.MeshPhysicalMaterial;
  airshipDeck: THREE.MeshStandardMaterial;
  topiaryGreen: THREE.MeshPhysicalMaterial;
  starlightWool: THREE.MeshPhysicalMaterial;
  starlightWoolDark: THREE.MeshPhysicalMaterial;
  starlightHorn: THREE.MeshStandardMaterial;
  harvestMoon: THREE.MeshStandardMaterial;
  skyTeal: THREE.MeshPhysicalMaterial;
  goldenFleece: THREE.MeshPhysicalMaterial;
  goldenFleeceDark: THREE.MeshPhysicalMaterial;
  thistlePurple: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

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

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function drawFibers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: string[],
  count: number,
  seed: number,
  minLen = 6,
  maxLen = 16
): void {
  const rand = mulberry32(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const a = rand() * Math.PI * 2;
    const len = minLen + rand() * (maxLen - minLen);
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len;
    const cx = x + dx * 0.5 + (rand() - 0.5) * 4;
    const cy = y + dy * 0.5 + (rand() - 0.5) * 4;
    ctx.strokeStyle = colors[Math.floor(rand() * colors.length)];
    ctx.lineWidth = 0.9 + rand() * 1.1;
    for (const ox of [-w, 0, w]) {
      for (const oy of [-h, 0, h]) {
        const sx = x + ox;
        const sy = y + oy;
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx + ox, cy + oy, sx + dx, sy + dy);
        ctx.stroke();
      }
    }
  }
}

export function createFeltMaterials(renderer: THREE.WebGLRenderer): FeltMaterialLibrary {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const regTex = (
    canvas: HTMLCanvasElement,
    repeatX: number,
    repeatY: number,
    isColor: boolean
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared fuzzy felt fiber bump map (gives all wool & felt genuine needle-felted tactility!)
  const [bumpCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  drawFibers(
    bCtx,
    256,
    256,
    ['#b8b8b8', '#dcdcdc', '#545454', '#383838'],
    560,
    11,
    5,
    15
  );
  const feltBump = regTex(bumpCanvas, 2, 2, false);
  const feltBumpGround = regTex(bumpCanvas, 18, 14, false);

  // 1. Meadow Highland Felt
  const [meadowC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#7b9b56';
  mCtx.fillRect(0, 0, 256, 256);
  const mRand = mulberry32(101);
  for (let i = 0; i < 60; i++) {
    mCtx.fillStyle = i % 2 === 0 ? 'rgba(154,186,105,0.18)' : 'rgba(79,108,52,0.16)';
    mCtx.beginPath();
    mCtx.arc(mRand() * 256, mRand() * 256, 14 + mRand() * 26, 0, Math.PI * 2);
    mCtx.fill();
  }
  drawFibers(
    mCtx,
    256,
    256,
    [
      'rgba(182,206,128,0.45)',
      'rgba(86,118,58,0.38)',
      'rgba(228,228,176,0.22)',
      'rgba(62,86,40,0.3)',
    ],
    420,
    102
  );
  const meadowTex = regTex(meadowC, 16, 12, true);

  // 2. Woven Oatmeal Burlap Path
  const [burlapC, buCtx] = makeCanvas(128, 128);
  buCtx.fillStyle = '#d8c4a0';
  buCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    buCtx.fillStyle = y % 16 === 0 ? 'rgba(168,140,104,0.32)' : 'rgba(250,242,222,0.25)';
    buCtx.fillRect(0, y, 128, 4);
  }
  for (let x = 0; x < 128; x += 8) {
    buCtx.fillStyle = x % 16 === 0 ? 'rgba(156,128,92,0.28)' : 'rgba(250,242,222,0.18)';
    buCtx.fillRect(x, 0, 4, 128);
  }
  drawFibers(buCtx, 128, 128, ['rgba(124,96,64,0.28)', 'rgba(255,248,232,0.3)'], 120, 202, 4, 9);
  const burlapTex = regTex(burlapC, 8, 8, true);

  // 3. Corduroy Pond Water (Color + Ribbed Bump)
  const [cordC, cCtx] = makeCanvas(128, 128);
  const [cordBumpC, cbCtx] = makeCanvas(128, 128);
  cCtx.fillStyle = '#4c7b96';
  cCtx.fillRect(0, 0, 128, 128);
  cbCtx.fillStyle = '#505050';
  cbCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) {
    cCtx.fillStyle = '#6298b5';
    cCtx.fillRect(x + 2, 0, 6, 128);
    cCtx.fillStyle = '#7bb2cf';
    cCtx.fillRect(x + 4, 0, 3, 128);
    cCtx.fillStyle = '#33586e';
    cCtx.fillRect(x + 12, 0, 4, 128);

    cbCtx.fillStyle = '#e8e8e8';
    cbCtx.fillRect(x + 3, 0, 6, 128);
    cbCtx.fillStyle = '#181818';
    cbCtx.fillRect(x + 12, 0, 4, 128);
  }
  drawFibers(cCtx, 128, 128, ['rgba(200,235,250,0.22)', 'rgba(30,58,74,0.2)'], 120, 303, 4, 8);
  const cordTex = regTex(cordC, 4, 4, true);
  const cordBump = regTex(cordBumpC, 4, 4, false);

  // 4. Shaggy Highland Copper-Ginger Wool (Angus — cohesive rich combed fleece)
  const [gingerC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#c96b2b';
  gCtx.fillRect(0, 0, 256, 256);
  const gRand = mulberry32(403);
  for (let i = 0; i < 42; i++) {
    gCtx.fillStyle =
      i % 2 === 0 ? 'rgba(232,146,74,0.22)' : 'rgba(164,78,28,0.18)';
    gCtx.beginPath();
    gCtx.arc(gRand() * 256, gRand() * 256, 18 + gRand() * 34, 0, Math.PI * 2);
    gCtx.fill();
  }
  drawFibers(
    gCtx,
    256,
    256,
    [
      'rgba(244,168,94,0.52)',
      'rgba(182,86,32,0.42)',
      'rgba(255,212,148,0.34)',
      'rgba(154,68,24,0.28)',
    ],
    520,
    404,
    7,
    18
  );
  const gingerTex = regTex(gingerC, 2, 2, true);

  // 5. Orange Hay Bale Wool
  const [hayC, hCtx] = makeCanvas(128, 128);
  hCtx.fillStyle = '#d9872b';
  hCtx.fillRect(0, 0, 128, 128);
  drawFibers(
    hCtx,
    128,
    128,
    ['rgba(248,205,108,0.6)', 'rgba(182,94,22,0.5)', 'rgba(255,230,152,0.4)'],
    320,
    505,
    6,
    16
  );
  const hayTex = regTex(hayC, 2, 2, true);

  // 6. Purple Heather Wool
  const [heatherC, heCtx] = makeCanvas(128, 128);
  heCtx.fillStyle = '#7f548c';
  heCtx.fillRect(0, 0, 128, 128);
  drawFibers(
    heCtx,
    128,
    128,
    ['rgba(178,128,194,0.55)', 'rgba(90,52,102,0.5)', 'rgba(226,174,224,0.38)'],
    300,
    606,
    5,
    12
  );
  const heatherTex = regTex(heatherC, 2, 2, true);

  // 7. Herringbone Tweed (Farmer)
  const [tweedC, tCtx] = makeCanvas(128, 128);
  tCtx.fillStyle = '#6f644d';
  tCtx.fillRect(0, 0, 128, 128);
  tCtx.strokeStyle = 'rgba(84,74,55,0.72)';
  tCtx.lineWidth = 3;
  for (let y = -32; y < 160; y += 12) {
    for (let x = 0; x < 128; x += 32) {
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.lineTo(x + 16, y + 10);
      tCtx.lineTo(x + 32, y);
      tCtx.stroke();
    }
  }
  const tRand = mulberry32(707);
  for (let i = 0; i < 160; i++) {
    tCtx.fillStyle =
      i % 3 === 0
        ? 'rgba(206,144,68,0.48)'
        : i % 3 === 1
          ? 'rgba(240,228,200,0.36)'
          : 'rgba(48,42,30,0.42)';
    tCtx.fillRect(tRand() * 128, tRand() * 128, 3, 2);
  }
  const tweedTex = regTex(tweedC, 2, 2, true);

  // 8. Red Prize Tartan (Shortbread Tin & Scarf)
  const [redTC, rtCtx] = makeCanvas(128, 128);
  rtCtx.fillStyle = '#b9342b';
  rtCtx.fillRect(0, 0, 128, 128);
  rtCtx.fillStyle = 'rgba(28,74,52,0.56)';
  rtCtx.fillRect(0, 40, 128, 32);
  rtCtx.fillRect(40, 0, 32, 128);
  rtCtx.fillStyle = 'rgba(248,214,116,0.85)';
  rtCtx.fillRect(0, 52, 128, 6);
  rtCtx.fillRect(52, 0, 6, 128);
  rtCtx.fillStyle = 'rgba(24,24,28,0.48)';
  rtCtx.fillRect(0, 16, 128, 6);
  rtCtx.fillRect(16, 0, 6, 128);
  const redTartanTex = regTex(redTC, 2, 2, true);

  // 9. Forest-Green Knit Tartan (Clothesline Sweater)
  const [grnTC, gtCtx] = makeCanvas(128, 128);
  gtCtx.fillStyle = '#2d5e44';
  gtCtx.fillRect(0, 0, 128, 128);
  gtCtx.fillStyle = 'rgba(186,52,44,0.68)';
  gtCtx.fillRect(0, 40, 128, 28);
  gtCtx.fillRect(40, 0, 28, 128);
  gtCtx.fillStyle = 'rgba(248,214,118,0.86)';
  gtCtx.fillRect(0, 51, 128, 6);
  gtCtx.fillRect(51, 0, 6, 128);
  const greenTartanTex = regTex(grnTC, 2, 2, true);

  // 10. Slate Shingle Roof
  const [slateC, sCtx] = makeCanvas(128, 128);
  sCtx.fillStyle = '#58626e';
  sCtx.fillRect(0, 0, 128, 128);
  sCtx.strokeStyle = 'rgba(34,40,48,0.52)';
  sCtx.lineWidth = 2.4;
  for (let row = 0; row < 4; row++) {
    const y = row * 32;
    const off = row % 2 === 0 ? 0 : 16;
    for (let x = -16; x < 144; x += 32) {
      sCtx.fillStyle = (x + row * 7) % 3 === 0 ? '#65707d' : '#505964';
      sCtx.beginPath();
      sCtx.roundRect(x + off + 1, y + 1, 30, 30, [0, 0, 9, 9]);
      sCtx.fill();
      sCtx.stroke();
    }
  }
  const slateTex = regTex(slateC, 3, 2, true);

  // 11. Garden Soil Corduroy Furrows
  const [soilC, soCtx] = makeCanvas(128, 128);
  soCtx.fillStyle = '#5c402c';
  soCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 32) {
    soCtx.fillStyle = '#6f4e36';
    soCtx.fillRect(0, y + 4, 128, 16);
    soCtx.fillStyle = '#442e1e';
    soCtx.fillRect(0, y + 24, 128, 8);
  }
  drawFibers(soCtx, 128, 128, ['rgba(136,100,68,0.36)', 'rgba(48,30,18,0.36)'], 160, 808, 4, 9);
  const soilTex = regTex(soilC, 3, 2, true);

  // 12. Wooden Planks (Porch & Pond Dock)
  const [plankC, plCtx] = makeCanvas(128, 128);
  plCtx.fillStyle = '#ac8155';
  plCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 24) {
    plCtx.fillStyle = y % 48 === 0 ? '#b78b5e' : '#9f7449';
    plCtx.fillRect(0, y, 128, 22);
    plCtx.fillStyle = '#6b492b';
    plCtx.fillRect(0, y + 22, 128, 2);
  }
  drawFibers(plCtx, 128, 128, ['rgba(236,208,166,0.24)', 'rgba(80,52,28,0.24)'], 90, 909, 6, 15);
  const plankTex = regTex(plankC, 2, 2, true);

  // 13. Dry-Stone Felt Wall
  const [stoneC, stCtx] = makeCanvas(128, 128);
  stCtx.fillStyle = '#7e796e';
  stCtx.fillRect(0, 0, 128, 128);
  const stRand = mulberry32(999);
  for (let row = 0; row < 4; row++) {
    const y = row * 32;
    let x = -8;
    while (x < 136) {
      const w = 24 + stRand() * 26;
      const shade = 128 + Math.floor(stRand() * 44);
      stCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
      stCtx.beginPath();
      stCtx.roundRect(x + 2, y + 2, w - 4, 28, 8);
      stCtx.fill();
      stCtx.strokeStyle = '#534f47';
      stCtx.lineWidth = 2.4;
      stCtx.stroke();
      x += w;
    }
  }
  const stoneTex = regTex(stoneC, 4, 1, true);

  return {
    meadow: regMat(
      new THREE.MeshStandardMaterial({
        map: meadowTex,
        bumpMap: feltBumpGround,
        bumpScale: 0.04,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    burlap: regMat(
      new THREE.MeshStandardMaterial({
        map: burlapTex,
        bumpMap: feltBump,
        bumpScale: 0.03,
        roughness: 0.92,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    ),
    corduroyWater: regMat(
      new THREE.MeshPhysicalMaterial({
        map: cordTex,
        bumpMap: cordBump,
        bumpScale: 0.12,
        roughness: 0.34,
        metalness: 0.04,
        clearcoat: 0.42,
        clearcoatRoughness: 0.25,
      })
    ),
    pondBank: regMat(
      new THREE.MeshStandardMaterial({
        color: '#cbbd9a',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.92,
      })
    ),
    gardenSoil: regMat(
      new THREE.MeshStandardMaterial({
        map: soilTex,
        bumpMap: feltBump,
        bumpScale: 0.08,
        roughness: 0.95,
      })
    ),
    woodPlank: regMat(
      new THREE.MeshStandardMaterial({
        map: plankTex,
        bumpMap: feltBump,
        bumpScale: 0.03,
        roughness: 0.82,
      })
    ),
    darkWood: regMat(
      new THREE.MeshStandardMaterial({
        color: '#7a5434',
        bumpMap: feltBump,
        bumpScale: 0.03,
        roughness: 0.86,
      })
    ),
    stoneWall: regMat(
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        bumpMap: feltBump,
        bumpScale: 0.07,
        roughness: 0.92,
      })
    ),
    cottageWall: regMat(
      new THREE.MeshStandardMaterial({
        color: '#f0e6d2',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.9,
      })
    ),
    slateRoof: regMat(
      new THREE.MeshStandardMaterial({
        map: slateTex,
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.78,
      })
    ),
    cottageDoor: regMat(
      new THREE.MeshStandardMaterial({
        color: '#9e4c34',
        roughness: 0.75,
      })
    ),
    windowGlow: regMat(
      new THREE.MeshStandardMaterial({
        color: '#f9d876',
        emissive: '#f5b942',
        emissiveIntensity: 0.55,
        roughness: 0.35,
      })
    ),
    gingerWool: regMat(
      new THREE.MeshPhysicalMaterial({
        map: gingerTex,
        bumpMap: feltBump,
        bumpScale: 0.065,
        roughness: 0.91,
        sheen: 0.85,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color('#fbd09c'),
      })
    ),
    gingerWoolDark: regMat(
      new THREE.MeshPhysicalMaterial({
        map: gingerTex,
        color: '#ebcfb8',
        bumpMap: feltBump,
        bumpScale: 0.065,
        roughness: 0.93,
        sheen: 0.78,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color('#f4c490'),
      })
    ),
    creamWool: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f2e8d4',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.92,
        sheen: 0.7,
        sheenColor: new THREE.Color('#ffffff'),
      })
    ),
    hornCream: regMat(
      new THREE.MeshStandardMaterial({
        color: '#efe2c2',
        roughness: 0.52,
        metalness: 0.02,
      })
    ),
    snoutPink: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e6bda0',
        bumpMap: feltBump,
        bumpScale: 0.03,
        roughness: 0.82,
        sheen: 0.35,
      })
    ),
    hoofDark: regMat(
      new THREE.MeshStandardMaterial({
        color: '#342116',
        roughness: 0.42,
      })
    ),
    buttonEye: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#14100e',
        roughness: 0.1,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    ),
    eyeHighlight: regMat(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
    hayWool: regMat(
      new THREE.MeshPhysicalMaterial({
        map: hayTex,
        bumpMap: feltBump,
        bumpScale: 0.08,
        roughness: 0.94,
        sheen: 0.72,
        sheenColor: new THREE.Color('#fce29c'),
      })
    ),
    heatherWool: regMat(
      new THREE.MeshPhysicalMaterial({
        map: heatherTex,
        bumpMap: feltBump,
        bumpScale: 0.08,
        roughness: 0.94,
        sheen: 0.76,
        sheenColor: new THREE.Color('#e3b8eb'),
      })
    ),
    heatherBloom: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e6b2e8',
        roughness: 0.86,
        sheen: 0.7,
        sheenColor: new THREE.Color('#fff0ff'),
      })
    ),
    pineLight: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#63925b',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.92,
        sheen: 0.65,
        sheenColor: new THREE.Color('#a8d29c'),
      })
    ),
    pineMid: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#4e7d4b',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.92,
        sheen: 0.6,
        sheenColor: new THREE.Color('#8ec284'),
      })
    ),
    pineDark: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#3e683e',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.94,
        sheen: 0.55,
      })
    ),
    birchBark: regMat(
      new THREE.MeshStandardMaterial({
        color: '#e5ddcb',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.85,
      })
    ),
    birchGold: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#df9e3a',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.9,
        sheen: 0.7,
        sheenColor: new THREE.Color('#ffe094'),
      })
    ),
    tweed: regMat(
      new THREE.MeshPhysicalMaterial({
        map: tweedTex,
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.92,
        sheen: 0.65,
        sheenColor: new THREE.Color('#c9bda2'),
      })
    ),
    trouserWool: regMat(
      new THREE.MeshStandardMaterial({
        color: '#3f463b',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.9,
      })
    ),
    wellyBoot: regMat(
      new THREE.MeshStandardMaterial({
        color: '#2b2017',
        roughness: 0.28,
        metalness: 0.05,
      })
    ),
    redTartan: regMat(
      new THREE.MeshPhysicalMaterial({
        map: redTartanTex,
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.84,
        sheen: 0.6,
        sheenColor: new THREE.Color('#f4a89e'),
      })
    ),
    greenTartan: regMat(
      new THREE.MeshPhysicalMaterial({
        map: greenTartanTex,
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.88,
        sheen: 0.68,
        sheenColor: new THREE.Color('#a4d4b8'),
      })
    ),
    goldBrass: regMat(
      new THREE.MeshStandardMaterial({
        color: '#e8c15d',
        roughness: 0.24,
        metalness: 0.84,
      })
    ),
    skinNormal: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f2c5a2',
        bumpMap: feltBump,
        bumpScale: 0.025,
        roughness: 0.82,
        sheen: 0.35,
      })
    ),
    mustacheGrey: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ece6da',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.94,
        sheen: 0.72,
      })
    ),
    turnipPurple: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8f509c',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.84,
        sheen: 0.6,
        sheenColor: new THREE.Color('#dfaee8'),
      })
    ),
    turnipCream: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f2e8d2',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.88,
        sheen: 0.55,
      })
    ),
    cabbageGreen: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#5a914c',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.88,
        sheen: 0.62,
        sheenColor: new THREE.Color('#b0db98'),
      })
    ),
    cabbageLight: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8ec472',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.86,
        sheen: 0.65,
      })
    ),
    lilyPad: regMat(
      new THREE.MeshStandardMaterial({
        color: '#578b4d',
        roughness: 0.82,
      })
    ),
    lilyFlower: regMat(
      new THREE.MeshStandardMaterial({
        color: '#f2b8c9',
        roughness: 0.72,
      })
    ),
    ropeCream: regMat(
      new THREE.MeshStandardMaterial({
        color: '#ebe0c4',
        roughness: 0.92,
      })
    ),
    floralPink: (() => {
      const [fc, fctx] = makeCanvas(128, 128);
      fctx.fillStyle = '#e595a8';
      fctx.fillRect(0, 0, 128, 128);
      const fr = mulberry32(1212);
      for (let i = 0; i < 24; i++) {
        const fx = fr() * 128;
        const fy = fr() * 128;
        fctx.fillStyle = '#fff5e6';
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          fctx.beginPath();
          fctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
          fctx.fill();
        }
        fctx.fillStyle = '#f2c75c';
        fctx.beginPath();
        fctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
        fctx.fill();
      }
      drawFibers(fctx, 128, 128, ['rgba(255,236,242,0.4)', 'rgba(176,84,108,0.35)'], 140, 1213, 4, 10);
      const fTex = regTex(fc, 2, 2, true);
      return regMat(
        new THREE.MeshPhysicalMaterial({
          map: fTex,
          bumpMap: feltBump,
          bumpScale: 0.05,
          roughness: 0.88,
          sheen: 0.72,
          sheenColor: new THREE.Color('#ffdce6'),
          side: THREE.DoubleSide,
        })
      );
    })(),
    pumpkinOrange: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#de7322',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.84,
        sheen: 0.65,
        sheenColor: new THREE.Color('#ffbe78'),
      })
    ),
    berryFilling: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#6b2248',
        roughness: 0.28,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
      })
    ),
    pieCrust: regMat(
      new THREE.MeshStandardMaterial({
        color: '#d9a459',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.78,
      })
    ),
    fairStripe: (() => {
      const [sc, sctx] = makeCanvas(128, 128);
      for (let x = 0; x < 128; x += 32) {
        sctx.fillStyle = '#c23a2f';
        sctx.fillRect(x, 0, 16, 128);
        sctx.fillStyle = '#f5ead3';
        sctx.fillRect(x + 16, 0, 16, 128);
      }
      drawFibers(sctx, 128, 128, ['rgba(255,248,236,0.28)', 'rgba(120,30,22,0.22)'], 120, 1313, 4, 9);
      const sTex = regTex(sc, 3, 1, true);
      return regMat(
        new THREE.MeshPhysicalMaterial({
          map: sTex,
          bumpMap: feltBump,
          bumpScale: 0.04,
          roughness: 0.88,
          sheen: 0.5,
        })
      );
    })(),
    chefWhite: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#faf6ec',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.88,
        sheen: 0.65,
        sheenColor: new THREE.Color('#ffffff'),
      })
    ),
    blueRibbon: regMat(
      new THREE.MeshStandardMaterial({
        color: '#2e5d9f',
        roughness: 0.55,
      })
    ),
    nessieGreen: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#2e8a6b',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.86,
        sheen: 0.78,
        sheenColor: new THREE.Color('#8ee8c4'),
        side: THREE.DoubleSide,
      })
    ),
    royalVelvet: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8f1f34',
        bumpMap: feltBump,
        bumpScale: 0.04,
        roughness: 0.84,
        sheen: 0.92,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#f0788c'),
        side: THREE.DoubleSide,
      })
    ),
    cloudFluff: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f8f6f0',
        bumpMap: feltBump,
        bumpScale: 0.055,
        roughness: 0.92,
        sheen: 0.85,
        sheenColor: new THREE.Color('#ffffff'),
      })
    ),
    leatherBrown: regMat(
      new THREE.MeshStandardMaterial({
        color: '#5c3820',
        bumpMap: feltBump,
        bumpScale: 0.035,
        roughness: 0.52,
        metalness: 0.08,
      })
    ),
    porcelainBlue: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#d8e9f5',
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
      })
    ),
    airshipDeck: regMat(
      new THREE.MeshStandardMaterial({
        map: plankTex,
        color: '#d9b589',
        bumpMap: feltBump,
        bumpScale: 0.035,
        roughness: 0.78,
      })
    ),
    topiaryGreen: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#467c46',
        bumpMap: feltBump,
        bumpScale: 0.075,
        roughness: 0.92,
        sheen: 0.7,
        sheenColor: new THREE.Color('#9ed48a'),
      })
    ),
    // Unlockable Reward Skin: Starlight Moon-Cow needle-felted cosmic indigo wool with stitched golden stars!
    starlightWool: (() => {
      const [sc, sctx] = makeCanvas(256, 256);
      sctx.fillStyle = '#252c58';
      sctx.fillRect(0, 0, 256, 256);
      const sr = mulberry32(6061);
      for (let i = 0; i < 48; i++) {
        sctx.fillStyle = i % 2 === 0 ? 'rgba(72,90,168,0.28)' : 'rgba(20,24,58,0.28)';
        sctx.beginPath();
        sctx.arc(sr() * 256, sr() * 256, 16 + sr() * 34, 0, Math.PI * 2);
        sctx.fill();
      }
      drawFibers(
        sctx,
        256,
        256,
        [
          'rgba(116,144,232,0.45)',
          'rgba(48,58,122,0.45)',
          'rgba(248,220,126,0.34)',
          'rgba(168,188,255,0.28)',
        ],
        480,
        6062,
        7,
        16
      );
      // Stitched 4-point golden constellation stars across the felt fleece!
      for (let i = 0; i < 34; i++) {
        const sx = sr() * 256;
        const sy = sr() * 256;
        const r = 2.2 + sr() * 3.4;
        sctx.fillStyle = i % 3 === 0 ? '#fff5cc' : '#ffd86b';
        sctx.beginPath();
        sctx.arc(sx, sy, r * 0.45, 0, Math.PI * 2);
        sctx.fill();
        sctx.strokeStyle = i % 3 === 0 ? 'rgba(255,248,214,0.88)' : 'rgba(255,216,107,0.82)';
        sctx.lineWidth = 1.25;
        sctx.beginPath();
        sctx.moveTo(sx - r * 1.4, sy);
        sctx.lineTo(sx + r * 1.4, sy);
        sctx.moveTo(sx, sy - r * 1.4);
        sctx.lineTo(sx, sy + r * 1.4);
        sctx.stroke();
      }
      const starTex = regTex(sc, 2, 2, true);
      return regMat(
        new THREE.MeshPhysicalMaterial({
          map: starTex,
          bumpMap: feltBump,
          bumpScale: 0.065,
          roughness: 0.82,
          metalness: 0.08,
          sheen: 1.0,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color('#ffd97a'),
          emissive: new THREE.Color('#1c2454'),
          emissiveIntensity: 0.35,
        })
      );
    })(),
    starlightWoolDark: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#1b2148',
        bumpMap: feltBump,
        bumpScale: 0.065,
        roughness: 0.86,
        metalness: 0.1,
        sheen: 0.92,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color('#8ea8ff'),
        emissive: new THREE.Color('#13193b'),
        emissiveIntensity: 0.28,
      })
    ),
    starlightHorn: regMat(
      new THREE.MeshStandardMaterial({
        color: '#f8d568',
        roughness: 0.2,
        metalness: 0.88,
        emissive: new THREE.Color('#b88218'),
        emissiveIntensity: 0.22,
      })
    ),
    harvestMoon: regMat(
      new THREE.MeshStandardMaterial({
        color: '#fff1b8',
        bumpMap: feltBump,
        bumpScale: 0.08,
        roughness: 0.72,
        emissive: new THREE.Color('#f7c654'),
        emissiveIntensity: 0.52,
      })
    ),
    skyTeal: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#34899e',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.84,
        sheen: 0.72,
        sheenColor: new THREE.Color('#9ee8f5'),
      })
    ),
    // Unlockable 6-Thistle Reward Coat: Spun Golden Fleece with stitched shimmer!
    goldenFleece: (() => {
      const [gc, gctx] = makeCanvas(256, 256);
      gctx.fillStyle = '#e5b23e';
      gctx.fillRect(0, 0, 256, 256);
      const gr = mulberry32(7771);
      for (let i = 0; i < 44; i++) {
        gctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,148,0.34)' : 'rgba(186,126,24,0.22)';
        gctx.beginPath();
        gctx.arc(gr() * 256, gr() * 256, 18 + gr() * 32, 0, Math.PI * 2);
        gctx.fill();
      }
      drawFibers(
        gctx,
        256,
        256,
        [
          'rgba(255,246,196,0.65)',
          'rgba(246,204,88,0.55)',
          'rgba(178,120,22,0.38)',
          'rgba(255,255,236,0.45)',
        ],
        520,
        7772,
        7,
        18
      );
      const gTex = regTex(gc, 2, 2, true);
      return regMat(
        new THREE.MeshPhysicalMaterial({
          map: gTex,
          bumpMap: feltBump,
          bumpScale: 0.06,
          roughness: 0.62,
          metalness: 0.24,
          sheen: 1.0,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color('#fff5c2'),
          emissive: new THREE.Color('#7a5108'),
          emissiveIntensity: 0.2,
        })
      );
    })(),
    goldenFleeceDark: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#c48d22',
        bumpMap: feltBump,
        bumpScale: 0.06,
        roughness: 0.68,
        metalness: 0.2,
        sheen: 0.9,
        sheenRoughness: 0.52,
        sheenColor: new THREE.Color('#ffe89c'),
        emissive: new THREE.Color('#5c3c05'),
        emissiveIntensity: 0.16,
      })
    ),
    thistlePurple: regMat(
      new THREE.MeshPhysicalMaterial({
        color: '#8f3ca8',
        bumpMap: feltBump,
        bumpScale: 0.05,
        roughness: 0.78,
        sheen: 0.95,
        sheenColor: new THREE.Color('#f4b6ff'),
        emissive: new THREE.Color('#4a145c'),
        emissiveIntensity: 0.28,
      })
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
