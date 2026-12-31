import * as THREE from '../vendor/three.module.min.js';
import { toonMat, addOutline } from './mechBuilder.js';

export const ARENA_HALF = 165; // 2x expanded default reference

export const STAGES = [
  {
    id: 'highway',
    name: 'SKYWAY OVERPASS',
    subtitle: '2× Mega Highway (92×390) · Wide Abyss Drop-Offs & Gantry Arches',
    topology: 'rect',
    halfX: 46,
    halfZ: 195,
    ceilingY: 64,
    abyssDrop: true,
    gravity: 38,
    sky: 0x4ca6f5,
    fog: 0x8ec9fa,
    floorBg: '#2e3545',
    floorGrid: 'rgba(250, 204, 21, 0.34)',
    stripeColor: '#facc15',
    wallCol: 0x475569,
    bulkheadCol: 0x334155,
    trimCol: 0xfacc15,
    accentCol: 0xf97316,
    structCol: 0x94a3b8,
    rubbleCol: 0x475569,
    padColor: 0x38e8ff,
    sunColor: 0xfff5e0,
    sunInt: 1.75,
    hemiTop: 0xdaf0ff,
    hemiBot: 0x475569,
    spawnP1: [0, 0, 128],
    spawnP2: [0, 0, -128],
  },
  {
    id: 'bunker',
    name: 'SUBTERRANEAN BUNKER',
    subtitle: '2× Low-Ceiling (18m) Tunnel Complex · Spaced Corridors & Blast Doors',
    topology: 'rect',
    halfX: 140,
    halfZ: 140,
    ceilingY: 18.0, // Enclosed underground complex — cannot fly over corridor bulkheads!
    abyssDrop: false,
    gravity: 42,
    sky: 0x111827,
    fog: 0x161f33,
    floorBg: '#2c3340',
    floorGrid: 'rgba(56, 232, 255, 0.25)',
    stripeColor: '#f59e0b',
    wallCol: 0x374151,
    bulkheadCol: 0x1f2937,
    trimCol: 0xf59e0b,
    accentCol: 0x38e8ff,
    structCol: 0x64748b,
    rubbleCol: 0x334155,
    padColor: 0x38e8ff,
    sunColor: 0xdbeafe,
    sunInt: 1.35,
    hemiTop: 0x93c5fd,
    hemiBot: 0x1e293b,
    spawnP1: [0, 0, 102],
    spawnP2: [0, 0, -102],
  },
  {
    id: 'amphitheater',
    name: 'TERRACED DAM BOWL',
    subtitle: '2× 3-Tier Stepped Dam Valley (330×330) · Huge Open Sightlines',
    topology: 'rect',
    halfX: 165,
    halfZ: 165,
    ceilingY: 68,
    abyssDrop: false,
    gravity: 40,
    sky: 0x69b8f5,
    fog: 0x9bd3fc,
    floorBg: '#d8cbb5',
    floorGrid: 'rgba(45, 55, 72, 0.26)',
    stripeColor: '#eab308',
    wallCol: 0xb7c0ca,
    bulkheadCol: 0x64748b,
    trimCol: 0x334155,
    accentCol: 0xf59e0b,
    structCol: 0xc9c0b1,
    rubbleCol: 0x8e8679,
    padColor: 0x38e8ff,
    sunColor: 0xfff6e5,
    sunInt: 1.7,
    hemiTop: 0xdaf0ff,
    hemiBot: 0x8f7d65,
    spawnP1: [0, 16, 132],
    spawnP2: [0, 16, -132],
  },
  {
    id: 'reactor',
    name: 'VERTICAL REACTOR SHAFT',
    subtitle: '2× Hollow Cylinder (220m Wide, Low-G) · Spiral Climbing Ledges to 64m',
    topology: 'cylinder',
    radius: 110,
    halfX: 110,
    halfZ: 110,
    ceilingY: 76,
    abyssDrop: false,
    gravity: 27,
    sky: 0x0b1020,
    fog: 0x151e36,
    floorBg: '#1e2638',
    floorGrid: 'rgba(249, 115, 22, 0.34)',
    stripeColor: '#f97316',
    wallCol: 0x263147,
    bulkheadCol: 0x334155,
    trimCol: 0xff6b1a,
    accentCol: 0xff6b1a,
    structCol: 0x475569,
    rubbleCol: 0x1e293b,
    padColor: 0xff922b,
    sunColor: 0xffd5a6,
    sunInt: 1.6,
    hemiTop: 0xff922b,
    hemiBot: 0x1e293b,
    spawnP1: [0, 0, 76],
    spawnP2: [0, 0, -76],
  },
];

function makeFloorTexture(cfg) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = cfg.floorBg;
  g.fillRect(0, 0, 512, 512);

  if (cfg.id === 'highway') {
    g.fillStyle = 'rgba(255,255,255,0.03)';
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#facc15';
    for (let y = 0; y < 512; y += 96) {
      g.fillRect(250, y, 12, 54);
    }
    g.fillStyle = '#e2e8f0';
    g.fillRect(20, 0, 8, 512);
    g.fillRect(484, 0, 8, 512);
  } else {
    g.strokeStyle = cfg.floorGrid;
    g.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    g.fillStyle = cfg.stripeColor;
    g.fillRect(0, 496, 512, 16);
    g.fillStyle = '#0f172a';
    for (let x = -16; x < 512; x += 32) {
      g.beginPath();
      g.moveTo(x, 496); g.lineTo(x + 14, 496);
      g.lineTo(x + 6, 512); g.lineTo(x - 8, 512);
      g.closePath(); g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(cfg.id === 'highway' ? 3 : 22, cfg.id === 'highway' ? 16 : 22);
  return tex;
}

export function buildStageArena(scene, stageIndex, sunLight, hemiLight) {
  const cfg = STAGES[stageIndex % STAGES.length];
  const arenaGroup = new THREE.Group();
  scene.add(arenaGroup);

  scene.background = new THREE.Color(cfg.sky);
  scene.fog = new THREE.Fog(cfg.fog, 220, 580);
  if (sunLight) { sunLight.color.setHex(cfg.sunColor); sunLight.intensity = cfg.sunInt; }
  if (hemiLight) { hemiLight.color.setHex(cfg.hemiTop); hemiLight.groundColor.setHex(cfg.hemiBot); }

  const wallMat = toonMat(cfg.wallCol);
  const bulkheadMat = toonMat(cfg.bulkheadCol);
  const trimMat = toonMat(cfg.trimCol);
  const accentMat = toonMat(cfg.accentCol);
  const structMat = toonMat(cfg.structCol);
  const rubbleMat = toonMat(cfg.rubbleCol);
  const steelMat = toonMat(0x526071);
  const deckMat = toonMat(0x334155);

  const staticPlatforms = [];
  const solidBlocks = [];
  const structures = [];
  const jumpPads = [];
  const boostStrips = [];
  const hazardZones = [];

  function addBulkhead(x, z, w, h, d, standable = true, matOverride = null, topGlow = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matOverride || bulkheadMat);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    addOutline(m, 1.012);
    arenaGroup.add(m);
    if (topGlow) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.75, d + 0.35), new THREE.MeshBasicMaterial({ color: cfg.padColor }));
      cap.position.set(x, h - 0.25, z);
      arenaGroup.add(cap);
    }
    solidBlocks.push({ x, z, halfX: w / 2, halfZ: d / 2, height: h, standable });
  }

  function addPlatform(x, z, w, d, y, sky = false, hasPillars = false) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, d), sky ? steelMat : deckMat);
    deck.position.set(x, y - 0.7, z);
    deck.receiveShadow = true;
    deck.castShadow = true;
    addOutline(deck, 1.01);
    arenaGroup.add(deck);

    const railMat = sky ? new THREE.MeshBasicMaterial({ color: cfg.padColor }) : accentMat;
    if (w >= d) {
      [-d / 2 + 0.35, d / 2 - 0.35].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.32), railMat);
        rail.position.set(x, y + 0.72, z + rz);
        arenaGroup.add(rail);
      });
    } else {
      [-w / 2 + 0.35, w / 2 - 0.35].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, d), railMat);
        rail.position.set(x + rx, y + 0.72, z);
        arenaGroup.add(rail);
      });
    }

    if (hasPillars) {
      const offX = w > 28 ? w * 0.42 : 0;
      const offZ = d > 28 ? d * 0.42 : 0;
      const pts = offX ? [[-offX, 0], [offX, 0]] : (offZ ? [[0, -offZ], [0, offZ]] : [[0, 0]]);
      pts.forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(2.8, y, 2.8), steelMat);
        col.position.set(x + px, y / 2, z + pz);
        arenaGroup.add(col);
      });
    }
    staticPlatforms.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: y });
  }

  const padGlowMat = new THREE.MeshBasicMaterial({ color: cfg.padColor });
  const padBaseMat = toonMat(0x283544);
  function addJumpPad(x, y, z, power = 40) {
    const g = new THREE.Group();
    g.position.set(x, y + 0.16, z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 7.6), padBaseMat);
    addOutline(frame, 1.03);
    g.add(frame);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.36, 6.0), padGlowMat);
    g.add(glow);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 4.4, 4),
      new THREE.MeshBasicMaterial({ color: cfg.padColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.y = 0.32;
    g.add(ring);
    arenaGroup.add(g);
    jumpPads.push({ x, y, z, power, radius: 4.8, ring, glow });
  }

  function addBoostStrip(x, y, z, w, d, dirX, dirZ, power = 92) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, y + 0.1, z);
    arenaGroup.add(strip);
    const chevMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide });
    for (let i = -2; i <= 2; i++) {
      const ch = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 3), chevMat);
      ch.rotation.x = Math.PI / 2;
      ch.rotation.z = -Math.atan2(dirX, dirZ);
      ch.position.set(x + dirX * i * 8.5, y + 0.2, z + dirZ * i * 8.5);
      arenaGroup.add(ch);
    }
    boostStrips.push({ x, y, z, halfX: w / 2, halfZ: d / 2, dirX, dirZ, power });
  }

  function addStructure(kind, x, baseY, z, w, h, d, maxHp, standable = false) {
    const pivot = new THREE.Group();
    pivot.position.set(x, baseY, z);
    arenaGroup.add(pivot);

    const rubble = new THREE.Group();
    rubble.position.set(x, baseY, z);
    rubble.visible = false;
    arenaGroup.add(rubble);

    if (kind === 'arch') {
      const lPillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, d), structMat);
      lPillar.position.set(-w / 2 + 2.1, h / 2, 0);
      addOutline(lPillar, 1.025);
      const rPillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, d), structMat);
      rPillar.position.set(w / 2 - 2.1, h / 2, 0);
      addOutline(rPillar, 1.025);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d + 0.8), accentMat);
      topBeam.position.set(0, h - 1.7, 0);
      addOutline(topBeam, 1.018);
      pivot.add(lPillar, rPillar, topBeam);
    } else if (kind === 'tower') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1.2, d), structMat);
      core.position.y = (h - 1.2) / 2;
      core.castShadow = true; core.receiveShadow = true;
      addOutline(core, 1.024);
      pivot.add(core);
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.4, d + 0.5), accentMat);
      band.position.y = h * 0.55;
      pivot.add(band);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 1.2, d + 1.8), deckMat);
      roof.position.y = h - 0.6;
      addOutline(roof, 1.018);
      pivot.add(roof);
    } else if (kind === 'blastdoor') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), structMat);
      body.position.y = h / 2;
      addOutline(body, 1.02);
      pivot.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 2.0, d + 0.3), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      stripe.position.y = h * 0.5;
      pivot.add(stripe);
    } else if (kind === 'truck') {
      const trailer = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.78, d), structMat);
      trailer.position.y = h * 0.52;
      addOutline(trailer, 1.025);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 1.2, d + 0.25), accentMat);
      stripe.position.y = h * 0.52;
      const wheels = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.28, d * 0.85), trimMat);
      wheels.position.y = h * 0.14;
      pivot.add(trailer, stripe, wheels);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), structMat);
      body.position.y = h / 2;
      body.castShadow = true; body.receiveShadow = true;
      addOutline(body, 1.025);
      pivot.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.2, d + 0.3), accentMat);
      stripe.position.y = h * 0.65;
      pivot.add(stripe);
    }

    for (let i = 0; i < 6; i++) {
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + (i % 3) * 0.5, 0), i % 2 === 0 ? rubbleMat : structMat);
      chunk.position.set((Math.random() - 0.5) * (w + 2.5), 0.55 + (i % 2) * 0.4, (Math.random() - 0.5) * (d + 2.5));
      chunk.scale.set(1.3, 0.55, 1.2);
      rubble.add(chunk);
    }

    structures.push({
      kind, x, baseY, z,
      halfX: w / 2 + 0.25,
      halfZ: d / 2 + 0.25,
      height: h,
      topY: baseY + h,
      standable,
      hp: maxHp,
      maxHp,
      state: 'alive',
      collapseTime: 0,
      collapseAxis: new THREE.Vector3(1, 0, 0),
      collapseSign: 1,
      shakeTimer: 0,
      pivot,
      rubble,
    });
  }

  // =========================================================================
  // 4 RADICALLY DIFFERENT, 2x LARGER & SPACIOUS TOPOLOGIES!
  // =========================================================================

  if (cfg.id === 'highway') {
    // --- STAGE 1: 2x MEGA SKYWAY OVERPASS (92 wide x 390 long!) ---
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
    for (let i = 0; i < 36; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(22 + (i % 3) * 12, 8, 6), cloudMat);
      puff.position.set((Math.random() - 0.5) * 480, -32 - (i % 3) * 12, (Math.random() - 0.5) * 520);
      puff.scale.set(2.4, 0.55, 1.9);
      arenaGroup.add(puff);
    }
    for (let z = -220; z <= 220; z += 76) {
      [-128, 128].forEach((sx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(36, 135, 36), toonMat(0x64748b));
        tower.position.set(sx, -24, z);
        arenaGroup.add(tower);
      });
    }

    const floorTex = makeFloorTexture(cfg);
    const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(92, 4.0, 390), new THREE.MeshToonMaterial({ map: floorTex }));
    roadDeck.position.set(0, -2.0, 0);
    roadDeck.receiveShadow = true;
    addOutline(roadDeck, 1.006);
    arenaGroup.add(roadDeck);

    [-196, 196].forEach((ez) => {
      const endW = new THREE.Mesh(new THREE.BoxGeometry(94, 14, 4), wallMat);
      endW.position.set(0, 7, ez);
      arenaGroup.add(endW);
    });
    [-45.4, 45.4].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 388), trimMat);
      rail.position.set(rx, 0.9, 0);
      arenaGroup.add(rail);
    });

    // Spaced-out Giant Highway Gantry Arches, Armored Hauler Convoys & Twin Flyover Decks!
    [-110, -45, 45, 110].forEach((az) => addStructure('arch', 0, 0, az, 80, 18, 4.5, 220, false));
    [[-24, -75], [24, -75], [-24, 75], [24, 75], [-26, -15], [26, 15], [-20, -145], [20, 145]].forEach(([tx, tz]) =>
      addStructure('truck', tx, 0, tz, 8.0, 7.2, 18, 160, true)
    );
    [[-22, -45], [22, 45], [0, -88], [0, 88]].forEach(([wx, wz]) =>
      addStructure('wall', wx, 0, wz, 14, 6.2, 3.4, 140, true)
    );
    // Spaced twin upper expressway flyover decks!
    addPlatform(0, -56, 26, 62, 16.0, true, true);
    addPlatform(0, 56, 26, 62, 16.0, true, true);

    // Long shoulder speed-slingshot strips!
    addBoostStrip(-35, 0, -90, 10, 48, 0, 1, 96);
    addBoostStrip(35, 0, 90, 10, 48, 0, -1, 96);
    addJumpPad(0, 0, 0, 42);
    addJumpPad(0, 0, -98, 40);
    addJumpPad(0, 0, 98, 40);
  }

  else if (cfg.id === 'bunker') {
    // --- STAGE 2: 2x SUBTERRANEAN BUNKER COMPLEX (280x280, Low 18m Ceiling!) ---
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(286, 286), toonMat(0x1e293b));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 20.5;
    arenaGroup.add(ceiling);
    for (let lx = -96; lx <= 96; lx += 48) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 264), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
      strip.position.set(lx, 20.1, 0);
      arenaGroup.add(strip);
    }

    [
      [0, 10.5, -142, 288, 21, 4], [0, 10.5, 142, 288, 21, 4],
      [-142, 10.5, 0, 4, 21, 288], [142, 10.5, 0, 4, 21, 288],
    ].forEach(([x, y, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z); arenaGroup.add(m);
    });

    // Huge spaced concrete room blocks creating wide grand corridors & side chambers!
    addBulkhead(-58, -58, 48, 20.5, 34, false);
    addBulkhead(58, -58, 48, 20.5, 34, false);
    addBulkhead(-58, 58, 48, 20.5, 34, false);
    addBulkhead(58, 58, 48, 20.5, 34, false);
    addBulkhead(-110, 0, 36, 20.5, 22, false);
    addBulkhead(110, 0, 36, 20.5, 22, false);

    // Massive Yellow Blast Doors sealing flank shortcuts
    addStructure('blastdoor', 0, 0, -58, 32, 17, 4.0, 160, false);
    addStructure('blastdoor', 0, 0, 58, 32, 17, 4.0, 160, false);
    addStructure('blastdoor', -58, 0, 0, 4.0, 17, 32, 160, false);
    addStructure('blastdoor', 58, 0, 0, 4.0, 17, 32, 160, false);
    addStructure('blastdoor', -110, 0, -58, 28, 17, 4.0, 145, false);
    addStructure('blastdoor', 110, 0, 58, 28, 17, 4.0, 145, false);

    // Spacious center chamber cover & outer hall support columns
    [[-20, -20], [20, -20], [-20, 20], [20, 20]].forEach(([x, z]) =>
      addStructure('wall', x, 0, z, 11, 6.2, 3.4, 130, true)
    );
    [[-92, -96], [92, -96], [-92, 96], [92, 96]].forEach(([x, z]) =>
      addStructure('column', x, 0, z, 6.2, 19, 6.2, 160, false)
    );

    // Long underground highway boost strips down the cross-tunnels!
    addBoostStrip(0, 0, -28, 10, 36, 0, -1, 92);
    addBoostStrip(0, 0, 28, 10, 36, 0, 1, 92);
    addBoostStrip(-28, 0, 0, 36, 10, -1, 0, 92);
    addBoostStrip(28, 0, 0, 36, 10, 1, 0, 92);
  }

  else if (cfg.id === 'amphitheater') {
    // --- STAGE 3: 2x TERRACED DAM AMPHITHEATER (330x330!) ---
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(330, 330), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    const damBack = new THREE.Mesh(new THREE.BoxGeometry(420, 92, 18), toonMat(0xd1d8e0));
    damBack.position.set(0, 46, -190);
    arenaGroup.add(damBack);

    [
      [0, 18, -168, 340, 36, 6], [0, 18, 168, 340, 36, 6],
      [-168, 18, 0, 6, 36, 340], [168, 18, 0, 6, 36, 340],
    ].forEach(([x, y, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z); arenaGroup.add(m);
    });

    // Huge 124x124 sunken center valley -> Wide Mid-Terrace (y=8) -> High Fortress Rim (y=16)!
    const midMat = toonMat(0xc4b8a4);
    const highMat = toonMat(0xb0a593);
    addBulkhead(0, -114, 330, 8, 102, true, midMat);
    addBulkhead(0, 114, 330, 8, 102, true, midMat);
    addBulkhead(-114, 0, 102, 8, 126, true, midMat);
    addBulkhead(114, 0, 102, 8, 126, true, midMat);

    addBulkhead(0, -142, 330, 16, 46, true, highMat);
    addBulkhead(0, 142, 330, 16, 46, true, highMat);
    addBulkhead(-142, 0, 46, 16, 238, true, highMat);
    addBulkhead(142, 0, 46, 16, 238, true, highMat);

    // Spaced collapsible Watchtowers & Blast Walls overlooking the huge valley!
    [[-90, 8, -90], [90, 8, -90], [-90, 8, 90], [90, 8, 90]].forEach(([x, by, z]) =>
      addStructure('tower', x, by, z, 10, 17, 10, 220, true)
    );
    [[-32, 0, -28], [32, 0, -28], [-32, 0, 28], [32, 0, 28]].forEach(([x, by, z]) =>
      addStructure('tower', x, by, z, 8.5, 14, 8.5, 190, true)
    );
    [[0, 8, -82], [0, 8, 82], [-82, 8, 0], [82, 8, 0]].forEach(([x, by, z]) =>
      addStructure('wall', x, by, z, 22, 6.4, 3.6, 150, true)
    );

    addJumpPad(-42, 0, 0, 45); addJumpPad(42, 0, 0, 45);
    addJumpPad(0, 0, -42, 45); addJumpPad(0, 0, 42, 45);
    addJumpPad(-90, 8, 0, 38); addJumpPad(90, 8, 0, 38);
  }

  else {
    // --- STAGE 4: 2x VERTICAL REACTOR SHAFT (220m Diameter Low-G Cylinder!) ---
    const R = cfg.radius;
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 44), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    const shaftWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, 88, 40, 1, true),
      new THREE.MeshToonMaterial({ color: cfg.wallCol, side: THREE.BackSide })
    );
    shaftWall.position.y = 44;
    arenaGroup.add(shaftWall);

    [16, 32, 48, 64].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 1.2, 1.0, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff6b1a }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      arenaGroup.add(ring);
    });

    const corePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 10.5, 86, 18),
      new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.78 })
    );
    corePillar.position.y = 43;
    arenaGroup.add(corePillar);
    const coreCage = new THREE.Mesh(
      new THREE.CylinderGeometry(12.5, 12.5, 86, 8, 8, true),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true })
    );
    coreCage.position.y = 43;
    arenaGroup.add(coreCage);
    solidBlocks.push({ x: 0, z: 0, halfX: 11.5, halfZ: 11.5, height: 86, standable: false });

    // 12 Spacious Spiral Climbing Ledges ascending 60m around the giant shaft wall!
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const ly = 9 + (i % 6) * 9.5;
      const dist = R - 22;
      const lx = Math.cos(ang) * dist;
      const lz = Math.sin(ang) * dist;
      addPlatform(lx, lz, 28, 28, ly, i % 2 === 1, false);
      if (i % 2 === 0) {
        addStructure('tower', lx, ly, lz, 7.6, 11.5, 7.6, 165, true);
      }
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addStructure('tower', Math.cos(a) * 48, 0, Math.sin(a) * 48, 8.0, 14, 8.0, 180, true);
      addJumpPad(Math.cos(a + 0.52) * 68, 0, Math.sin(a + 0.52) * 68, 42);
    }
  }

  function updateStructures(dt, vfx, onCollapseExplosion) {
    for (const s of structures) {
      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        if (s.state === 'alive') {
          s.pivot.position.x = s.x + (Math.random() - 0.5) * 0.45;
          s.pivot.position.z = s.z + (Math.random() - 0.5) * 0.45;
          if (s.shakeTimer === 0) { s.pivot.position.x = s.x; s.pivot.position.z = s.z; }
        }
      }
      if (s.state === 'collapsing') {
        s.collapseTime += dt;
        const t = Math.min(1, s.collapseTime / 0.88);
        const ease = t * t;
        const angle = ease * (Math.PI * 0.48) * s.collapseSign;
        if (Math.abs(s.collapseAxis.x) > 0.5) s.pivot.rotation.z = angle;
        else s.pivot.rotation.x = angle;
        s.pivot.position.y = s.baseY - ease * (s.height * 0.36);

        if (Math.random() < 0.45) {
          vfx.spawnSmoke(
            new THREE.Vector3(s.x + (Math.random() - 0.5) * 7, s.baseY + 1.5 + Math.random() * 6, s.z + (Math.random() - 0.5) * 7),
            1.6,
            0xd6c7ae,
            0.78
          );
        }

        if (t >= 1) {
          s.state = 'collapsed';
          s.pivot.visible = false;
          s.rubble.visible = true;
          vfx.spawnExplosion(new THREE.Vector3(s.x, s.baseY + 2.8, s.z), 2.5, 0xff8b1f);
          vfx.spawnDebris(new THREE.Vector3(s.x, s.baseY + 1.8, s.z), 22);
          if (onCollapseExplosion) onCollapseExplosion(s);
        }
      }
    }
  }

  function resetStructures() {
    for (const s of structures) {
      s.hp = s.maxHp;
      s.state = 'alive';
      s.collapseTime = 0;
      s.shakeTimer = 0;
      s.pivot.visible = true;
      s.pivot.position.set(s.x, s.baseY, s.z);
      s.pivot.rotation.set(0, 0, 0);
      s.rubble.visible = false;
    }
  }

  function dispose() {
    scene.remove(arenaGroup);
    arenaGroup.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  return {
    cfg,
    arenaGroup,
    staticPlatforms,
    solidBlocks,
    structures,
    jumpPads,
    boostStrips,
    hazardZones,
    updateStructures,
    resetStructures,
    dispose,
  };
}
