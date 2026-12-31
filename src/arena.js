import * as THREE from '../vendor/three.module.min.js';
import { toonMat, addOutline } from './mechBuilder.js';

export const ARENA_HALF = 88; // Default reference for radar scaling

export const STAGES = [
  {
    id: 'highway',
    name: 'SKYWAY OVERPASS',
    subtitle: 'Narrow 48×200 Elevated Highway · Abyss Drop-Offs & Gantry Arches',
    topology: 'rect',
    halfX: 24,
    halfZ: 100,
    ceilingY: 46,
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
    spawnP1: [0, 0, 68],
    spawnP2: [0, 0, -68],
  },
  {
    id: 'bunker',
    name: 'SUBTERRANEAN BUNKER',
    subtitle: 'Low-Ceiling (14m) Tight Corridors · Blast Doors & CQC Ambushes',
    topology: 'rect',
    halfX: 72,
    halfZ: 72,
    ceilingY: 14.5, // REAL LOW CEILING — cannot just fly over corridor walls!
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
    spawnP1: [0, 0, 52],
    spawnP2: [0, 0, -52],
  },
  {
    id: 'amphitheater',
    name: 'TERRACED DAM BOWL',
    subtitle: '3-Tier Stepped Terrain Elevation · Sunken Valley & Fortress Rim',
    topology: 'rect',
    halfX: 84,
    halfZ: 84,
    ceilingY: 48,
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
    spawnP1: [0, 14, 68],
    spawnP2: [0, 14, -68],
  },
  {
    id: 'reactor',
    name: 'VERTICAL REACTOR SHAFT',
    subtitle: 'Hollow Cylindrical Pit (Low-G) · Spiral Climbing Ledges to 48m',
    topology: 'cylinder',
    radius: 56,
    halfX: 56,
    halfZ: 56,
    ceilingY: 54,
    abyssDrop: false,
    gravity: 27, // Low-G vertical climbing dogfight!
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
    spawnP1: [0, 0, 38],
    spawnP2: [0, 0, -38],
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
    // Crisp asphalt highway lane dashes!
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
  tex.repeat.set(cfg.id === 'highway' ? 2 : 12, cfg.id === 'highway' ? 10 : 12);
  return tex;
}

export function buildStageArena(scene, stageIndex, sunLight, hemiLight) {
  const cfg = STAGES[stageIndex % STAGES.length];
  const arenaGroup = new THREE.Group();
  scene.add(arenaGroup);

  scene.background = new THREE.Color(cfg.sky);
  scene.fog = new THREE.Fog(cfg.fog, 120, 320);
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

  const staticPlatforms = []; // { minX, maxX, minZ, maxZ, topY }
  const solidBlocks = [];     // Permanent hard cover walls/terraces { x, z, halfX, halfZ, height, standable }
  const structures = [];      // Collapsible destructible structures
  const jumpPads = [];
  const boostStrips = [];
  const hazardZones = [];

  function addBulkhead(x, z, w, h, d, standable = true, matOverride = null, topGlow = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matOverride || bulkheadMat);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    addOutline(m, 1.015);
    arenaGroup.add(m);
    if (topGlow) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.7, d + 0.3), new THREE.MeshBasicMaterial({ color: cfg.padColor }));
      cap.position.set(x, h - 0.25, z);
      arenaGroup.add(cap);
    }
    solidBlocks.push({ x, z, halfX: w / 2, halfZ: d / 2, height: h, standable });
  }

  function addPlatform(x, z, w, d, y, sky = false, hasPillars = false) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), sky ? steelMat : deckMat);
    deck.position.set(x, y - 0.6, z);
    deck.receiveShadow = true;
    deck.castShadow = true;
    addOutline(deck, 1.012);
    arenaGroup.add(deck);

    const railMat = sky ? new THREE.MeshBasicMaterial({ color: cfg.padColor }) : accentMat;
    if (w >= d) {
      [-d / 2 + 0.3, d / 2 - 0.3].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.28), railMat);
        rail.position.set(x, y + 0.68, z + rz);
        arenaGroup.add(rail);
      });
    } else {
      [-w / 2 + 0.3, w / 2 - 0.3].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, d), railMat);
        rail.position.set(x + rx, y + 0.68, z);
        arenaGroup.add(rail);
      });
    }

    if (hasPillars) {
      const offX = w > 20 ? w * 0.42 : 0;
      const offZ = d > 20 ? d * 0.42 : 0;
      const pts = offX ? [[-offX, 0], [offX, 0]] : (offZ ? [[0, -offZ], [0, offZ]] : [[0, 0]]);
      pts.forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(2.2, y, 2.2), steelMat);
        col.position.set(x + px, y / 2, z + pz);
        arenaGroup.add(col);
      });
    }
    staticPlatforms.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, topY: y });
  }

  const padGlowMat = new THREE.MeshBasicMaterial({ color: cfg.padColor });
  const padBaseMat = toonMat(0x283544);
  function addJumpPad(x, y, z, power = 37) {
    const g = new THREE.Group();
    g.position.set(x, y + 0.14, z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.28, 6.0), padBaseMat);
    addOutline(frame, 1.03);
    g.add(frame);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.32, 4.6), padGlowMat);
    g.add(glow);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.5, 4),
      new THREE.MeshBasicMaterial({ color: cfg.padColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.y = 0.28;
    g.add(ring);
    arenaGroup.add(g);
    jumpPads.push({ x, y, z, power, radius: 3.9, ring, glow });
  }

  function addBoostStrip(x, y, z, w, d, dirX, dirZ, power = 80) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, y + 0.1, z);
    arenaGroup.add(strip);
    const chevMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide });
    for (let i = -1; i <= 1; i++) {
      const ch = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.0, 3), chevMat);
      ch.rotation.x = Math.PI / 2;
      ch.rotation.z = -Math.atan2(dirX, dirZ);
      ch.position.set(x + dirX * i * 6.5, y + 0.18, z + dirZ * i * 6.5);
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
      // Highway overhead gantry arch!
      const lPillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, d), structMat);
      lPillar.position.set(-w / 2 + 1.6, h / 2, 0);
      addOutline(lPillar, 1.03);
      const rPillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, d), structMat);
      rPillar.position.set(w / 2 - 1.6, h / 2, 0);
      addOutline(rPillar, 1.03);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d + 0.6), accentMat);
      topBeam.position.set(0, h - 1.4, 0);
      addOutline(topBeam, 1.02);
      pivot.add(lPillar, rPillar, topBeam);
    } else if (kind === 'tower') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1.0, d), structMat);
      core.position.y = (h - 1.0) / 2;
      core.castShadow = true; core.receiveShadow = true;
      addOutline(core, 1.028);
      pivot.add(core);
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.2, d + 0.4), accentMat);
      band.position.y = h * 0.55;
      pivot.add(band);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 1.1, d + 1.4), deckMat);
      roof.position.y = h - 0.55;
      addOutline(roof, 1.02);
      pivot.add(roof);
    } else if (kind === 'blastdoor') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), structMat);
      body.position.y = h / 2;
      addOutline(body, 1.025);
      pivot.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 1.6, d + 0.25), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      stripe.position.y = h * 0.5;
      pivot.add(stripe);
    } else if (kind === 'truck') {
      // Stylized cel-shaded armored highway hauler cover!
      const trailer = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.78, d), structMat);
      trailer.position.y = h * 0.52;
      addOutline(trailer, 1.03);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 1.0, d + 0.2), accentMat);
      stripe.position.y = h * 0.52;
      const wheels = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.28, d * 0.85), trimMat);
      wheels.position.y = h * 0.14;
      pivot.add(trailer, stripe, wheels);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), structMat);
      body.position.y = h / 2;
      body.castShadow = true; body.receiveShadow = true;
      addOutline(body, 1.03);
      pivot.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 1.0, d + 0.25), accentMat);
      stripe.position.y = h * 0.65;
      pivot.add(stripe);
    }

    for (let i = 0; i < 6; i++) {
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 3) * 0.4, 0), i % 2 === 0 ? rubbleMat : structMat);
      chunk.position.set((Math.random() - 0.5) * (w + 1.5), 0.45 + (i % 2) * 0.3, (Math.random() - 0.5) * (d + 1.5));
      chunk.scale.set(1.25, 0.55, 1.15);
      rubble.add(chunk);
    }

    structures.push({
      kind, x, baseY, z,
      halfX: w / 2 + 0.2,
      halfZ: d / 2 + 0.2,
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
  // 4 RADICALLY DIFFERENT TOPOLOGIES!
  // =========================================================================

  if (cfg.id === 'highway') {
    // --- STAGE 1: NARROW 48x200 SKYWAY OVERPASS SUSPENDED OVER THE CLOUDS! ---
    // Dramatic cloud bank BELOW the highway!
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
    for (let i = 0; i < 28; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 3) * 8, 8, 6), cloudMat);
      puff.position.set((Math.random() - 0.5) * 260, -24 - (i % 3) * 8, (Math.random() - 0.5) * 280);
      puff.scale.set(2.2, 0.55, 1.8);
      arenaGroup.add(puff);
    }
    // Distant skyscrapers rising out of the clouds beside the overpass!
    for (let z = -110; z <= 110; z += 44) {
      [-72, 72].forEach((sx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(22, 85, 22), toonMat(0x64748b));
        tower.position.set(sx, -18, z);
        arenaGroup.add(tower);
      });
    }

    // Long, narrow elevated highway deck (48 wide x 200 long — NO side walls, real abyss drop-offs!)
    const floorTex = makeFloorTexture(cfg);
    const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(48, 3.2, 200), new THREE.MeshToonMaterial({ map: floorTex }));
    roadDeck.position.set(0, -1.6, 0);
    roadDeck.receiveShadow = true;
    addOutline(roadDeck, 1.008);
    arenaGroup.add(roadDeck);

    // End barriers only (N & S ends), side abyss thermal recovery nets!
    [-101, 101].forEach((ez) => {
      const endW = new THREE.Mesh(new THREE.BoxGeometry(50, 10, 3), wallMat);
      endW.position.set(0, 5, ez);
      arenaGroup.add(endW);
    });
    // Low destructible side guardrails (visual warning of the drop-off!)
    [-23.5, 23.5].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 198), trimMat);
      rail.position.set(rx, 0.7, 0);
      arenaGroup.add(rail);
    });

    // Overhead Destructible Highway Gantry Arches + Armored Hauler Trucks + Split Overpass Deck!
    [-50, 0, 50].forEach((az) => addStructure('arch', 0, 0, az, 42, 14, 3.6, 200, false));
    [[-12, -26], [12, -26], [-12, 26], [12, 26], [-14, -74], [14, 74]].forEach(([tx, tz]) =>
      addStructure('truck', tx, 0, tz, 6.2, 6.0, 14, 145, true)
    );
    [[-14, 0], [14, 0], [0, -34], [0, 34]].forEach(([wx, wz]) =>
      addStructure('wall', wx, 0, wz, 9.5, 5.2, 2.8, 130, true)
    );
    // Upper expressway flyover ramp deck in center!
    addPlatform(0, 0, 16, 46, 13.5, true, true);

    // High-speed highway boost strips along both shoulders!
    addBoostStrip(-18, 0, -45, 7, 26, 0, 1, 86);
    addBoostStrip(18, 0, 45, 7, 26, 0, -1, 86);
    addJumpPad(0, 0, -24, 36);
    addJumpPad(0, 0, 24, 36);
  }

  else if (cfg.id === 'bunker') {
    // --- STAGE 2: LOW-CEILING SUBTERRANEAN BUNKER CORRIDOR MAZE (y <= 14.5m!) ---
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(144, 144), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    // REAL SOLID OVERHEAD CONCRETE BUNKER CEILING WITH NEON LIGHT STRIPS!
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(148, 148), toonMat(0x1e293b));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 16.5;
    arenaGroup.add(ceiling);
    for (let lx = -48; lx <= 48; lx += 32) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 132), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
      strip.position.set(lx, 16.2, 0);
      arenaGroup.add(strip);
    }

    // Perimeter bunker walls
    [
      [0, 8.5, -73.5, 148, 17, 3], [0, 8.5, 73.5, 148, 17, 3],
      [-73.5, 8.5, 0, 3, 17, 148], [73.5, 8.5, 0, 3, 17, 148],
    ].forEach(([x, y, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z); arenaGroup.add(m);
    });

    // FULL-HEIGHT (16m) PERMANENT CORRIDOR BULKHEADS — real 90-degree intersecting tunnels!
    // Cannot fly over these — you MUST navigate corridors or blast through yellow Blast Doors!
    // Inner 4 room dividers creating a "+" main cross-hallway + 4 side rooms + perimeter loop!
    addBulkhead(-30, -30, 26, 16.5, 18, false);
    addBulkhead(30, -30, 26, 16.5, 18, false);
    addBulkhead(-30, 30, 26, 16.5, 18, false);
    addBulkhead(30, 30, 26, 16.5, 18, false);
    // Flanking corridor dividers
    addBulkhead(-56, 0, 20, 16.5, 12, false);
    addBulkhead(56, 0, 20, 16.5, 12, false);

    // 8 DESTRUCTIBLE YELLOW BLAST DOORS blocking shortcuts & flank corridors!
    addStructure('blastdoor', 0, 0, -30, 18, 14, 3.2, 140, false);
    addStructure('blastdoor', 0, 0, 30, 18, 14, 3.2, 140, false);
    addStructure('blastdoor', -30, 0, 0, 3.2, 14, 18, 140, false);
    addStructure('blastdoor', 30, 0, 0, 3.2, 14, 18, 140, false);
    addStructure('blastdoor', -56, 0, -30, 16, 14, 3.2, 130, false);
    addStructure('blastdoor', 56, 0, 30, 16, 14, 3.2, 130, false);
    // Center room low cover barricades & collapsible columns
    [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([x, z]) =>
      addStructure('wall', x, 0, z, 7.5, 5.2, 2.8, 115, true)
    );
    [[-46, -48], [46, -48], [-46, 48], [46, 48]].forEach(([x, z]) =>
      addStructure('column', x, 0, z, 4.5, 15, 4.5, 140, false)
    );

    // Speed strips down the tight main corridor!
    addBoostStrip(0, 0, -12, 8, 18, 0, -1, 78);
    addBoostStrip(0, 0, 12, 8, 18, 0, 1, 78);
  }

  else if (cfg.id === 'amphitheater') {
    // --- STAGE 3: 3-TIER STEPPED TERRACED DAM AMPHITHEATER! ---
    // Genuine elevation bowls: Sunken Center Valley (y=0) -> Mid Terrace Ring (y=7) -> High Fortress Rim (y=14)!
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(168, 168), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    // Mega-dam skyline
    const damBack = new THREE.Mesh(new THREE.BoxGeometry(220, 56, 14), toonMat(0xd1d8e0));
    damBack.position.set(0, 28, -102);
    arenaGroup.add(damBack);

    // Perimeter outer wall
    [
      [0, 14, -86, 174, 28, 4], [0, 14, 86, 174, 28, 4],
      [-86, 14, 0, 4, 28, 174], [86, 14, 0, 4, 28, 174],
    ].forEach(([x, y, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z); arenaGroup.add(m);
    });

    // TIER 1 MID TERRACE STEP (y = 7m) forming a giant sunken amphitheater around the 64x64 center valley!
    const midMat = toonMat(0xc4b8a4);
    const highMat = toonMat(0xb0a593);
    addBulkhead(0, -58, 168, 7, 52, true, midMat);
    addBulkhead(0, 58, 168, 7, 52, true, midMat);
    addBulkhead(-58, 0, 52, 7, 64, true, midMat);
    addBulkhead(58, 0, 52, 7, 64, true, midMat);

    // TIER 2 HIGH FORTRESS RIM (y = 14m) overlooking the entire valley!
    addBulkhead(0, -72, 168, 14, 24, true, highMat);
    addBulkhead(0, 72, 168, 14, 24, true, highMat);
    addBulkhead(-72, 0, 24, 14, 120, true, highMat);
    addBulkhead(72, 0, 24, 14, 120, true, highMat);

    // Collapsible Watchtowers perched RIGHT ON TOP of the Mid Terrace (y=7) & Valley Floor (y=0)!
    [[-46, 7, -46], [46, 7, -46], [-46, 7, 46], [46, 7, 46]].forEach(([x, by, z]) =>
      addStructure('tower', x, by, z, 7.2, 13, 7.2, 200, true)
    );
    [[-16, 0, -14], [16, 0, -14], [-16, 0, 14], [16, 0, 14]].forEach(([x, by, z]) =>
      addStructure('tower', x, by, z, 6.2, 11, 6.2, 180, true)
    );
    [[0, 7, -42], [0, 7, 42], [-42, 7, 0], [42, 7, 0]].forEach(([x, by, z]) =>
      addStructure('wall', x, by, z, 14, 5.2, 3.0, 140, true)
    );

    // Jump pads in the sunken valley launching straight onto the High Rim!
    addJumpPad(-22, 0, 0, 40); addJumpPad(22, 0, 0, 40);
    addJumpPad(0, 0, -22, 40); addJumpPad(0, 0, 22, 40);
    addJumpPad(-46, 7, 0, 34); addJumpPad(46, 7, 0, 34);
  }

  else {
    // --- STAGE 4: HOLLOW CIRCULAR VERTICAL REACTOR SHAFT (Low-G Spiral Climb to 48m!) ---
    const R = cfg.radius;
    const floorTex = makeFloorTexture(cfg);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 36), new THREE.MeshToonMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arenaGroup.add(floor);

    // Giant Curved Cylindrical Reactor Shaft Wall (Open Sky Roof at y=64m!)
    const shaftWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, 64, 32, 1, true),
      new THREE.MeshToonMaterial({ color: cfg.wallCol, side: THREE.BackSide })
    );
    shaftWall.position.y = 32;
    arenaGroup.add(shaftWall);

    // Glowing orange reactor rings lining the inside of the cylinder!
    [12, 24, 36, 48].forEach((ry) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(R - 0.8, 0.7, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0xff6b1a })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      arenaGroup.add(ring);
    });

    // Central Glowing Energy Reactor Core Column (Permanent vertical pillar you orbit & climb around!)
    const corePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(5.5, 5.5, 62, 16),
      new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.78 })
    );
    corePillar.position.y = 31;
    arenaGroup.add(corePillar);
    const coreCage = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 6.8, 62, 8, 6, true),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true })
    );
    coreCage.position.y = 31;
    arenaGroup.add(coreCage);
    solidBlocks.push({ x: 0, z: 0, halfX: 6.2, halfZ: 6.2, height: 62, standable: false });

    // SPIRAL CLIMBING LEDGES ascending 4 vertical stories around the shaft wall (y = 8, 16, 24, 32, 40)!
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const ly = 7 + (i % 5) * 7.5;
      const dist = R - 13;
      const lx = Math.cos(ang) * dist;
      const lz = Math.sin(ang) * dist;
      addPlatform(lx, lz, 18, 18, ly, i % 2 === 1, false);
      // Put a collapsible coolant tower on alternating spiral ledges!
      if (i % 2 === 0) {
        addStructure('tower', lx, ly, lz, 5.8, 9.5, 5.8, 150, true);
      }
    }

    // Ground-floor ring of collapsible coolant towers & jump pads rocketing up the shaft!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addStructure('tower', Math.cos(a) * 24, 0, Math.sin(a) * 24, 5.6, 11, 5.6, 160, true);
      addJumpPad(Math.cos(a + 0.52) * 34, 0, Math.sin(a + 0.52) * 34, 35);
    }
  }

  function updateStructures(dt, vfx, onCollapseExplosion) {
    for (const s of structures) {
      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        if (s.state === 'alive') {
          s.pivot.position.x = s.x + (Math.random() - 0.5) * 0.4;
          s.pivot.position.z = s.z + (Math.random() - 0.5) * 0.4;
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
            new THREE.Vector3(s.x + (Math.random() - 0.5) * 6, s.baseY + 1.5 + Math.random() * 5, s.z + (Math.random() - 0.5) * 6),
            1.45,
            0xd6c7ae,
            0.75
          );
        }

        if (t >= 1) {
          s.state = 'collapsed';
          s.pivot.visible = false;
          s.rubble.visible = true;
          vfx.spawnExplosion(new THREE.Vector3(s.x, s.baseY + 2.4, s.z), 2.2, 0xff8b1f);
          vfx.spawnDebris(new THREE.Vector3(s.x, s.baseY + 1.6, s.z), 20);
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
