import * as THREE from '../vendor/three.module.min.js';

// Shared 4-band crisp cel-shading gradient map (Brawl Stars / Hi-Fi Rush look)
let _toonGrad = null;
export function getToonGradient() {
  if (_toonGrad) return _toonGrad;
  const data = new Uint8Array([
    88, 88, 88, 255,
    148, 148, 148, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _toonGrad = tex;
  return tex;
}

export function toonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    ...opts,
  });
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x0f172a,
  side: THREE.BackSide,
});

export function addOutline(mesh, scale = 1.07) {
  const out = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  out.scale.setScalar(scale);
  out.renderOrder = -1;
  mesh.add(out);
  return mesh;
}

function box(w, h, d, mat, outline = 1.06) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline > 1) addOutline(m, outline);
  return m;
}

function cyl(rt, rb, h, seg, mat, outline = 1.06) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline > 1) addOutline(m, outline);
  return m;
}

/**
 * Builds the locked 1.35x Two-Tone AC-02 Cobalt (or AC-09 Crimson rival) articulated chibi mech.
 * Front of mech faces -Z (Three.js forward convention) so chase cam sits at +Z looking toward -Z.
 */
export function createMechModel(variant = 'cobalt') {
  const isCobalt = variant === 'cobalt';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Two-tone palette (~65% gunmetal/titanium gray + ~35% bold accent panels)
  const gunmetal = toonMat(isCobalt ? 0x526071 : 0x444b55);
  const darkMetal = toonMat(0x28303b);
  const titanium = toonMat(isCobalt ? 0xcad4e0 : 0x9aa4b2);
  const accentPrimary = toonMat(isCobalt ? 0x2695e8 : 0xd9363e);
  const accentSecondary = toonMat(isCobalt ? 0xf5a623 : 0xfacc15);
  const visorMat = new THREE.MeshBasicMaterial({ color: isCobalt ? 0x5ef2ff : 0xff5a36 });
  const glowOrange = new THREE.MeshBasicMaterial({ color: 0xff8b1f });
  const glowCyan = new THREE.MeshBasicMaterial({ color: isCobalt ? 0x38e8ff : 0xff5a36 });

  // --- LEGS (Compact chunky #2 chibi proportions) ---
  const legsGroup = new THREE.Group();
  bodyPivot.add(legsGroup);

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-0.52, 0.95, 0);
  rightLeg.position.set(0.52, 0.95, 0);
  legsGroup.add(leftLeg, rightLeg);

  if (isCobalt) {
    // Chunky biped legs (white thighs, cyan/amber knee guards, gunmetal boots)
    [leftLeg, rightLeg].forEach((leg) => {
      const thigh = box(0.42, 0.45, 0.44, titanium);
      thigh.position.y = -0.18;
      leg.add(thigh);

      const knee = box(0.46, 0.28, 0.48, accentPrimary);
      knee.position.set(0, -0.44, -0.05);
      leg.add(knee);

      const shin = box(0.46, 0.44, 0.5, gunmetal);
      shin.position.set(0, -0.7, 0.03);
      leg.add(shin);

      const foot = box(0.54, 0.24, 0.82, gunmetal);
      foot.position.set(0, -0.92, -0.1);
      leg.add(foot);

      const toeAccent = box(0.46, 0.12, 0.28, accentSecondary, 1.03);
      toeAccent.position.set(0, -0.94, -0.44);
      leg.add(toeAccent);
    });
  } else {
    // High-speed Hover-Skid Tank Treads (Virtual-On rocket-sled treads!)
    const skidBase = box(1.9, 0.52, 1.85, darkMetal);
    skidBase.position.set(0, 0.34, 0);
    legsGroup.add(skidBase);

    [-0.78, 0.78].forEach((tx) => {
      const tread = box(0.52, 0.58, 2.05, gunmetal);
      tread.position.set(tx, 0.34, 0);
      legsGroup.add(tread);

      const trim = box(0.56, 0.18, 1.6, accentPrimary, 1.03);
      trim.position.set(tx, 0.52, 0);
      legsGroup.add(trim);

      // Rear hover-sled jets
      const jet = cyl(0.16, 0.22, 0.28, 10, darkMetal, 1.04);
      jet.rotation.x = Math.PI / 2;
      jet.position.set(tx, 0.34, 1.08);
      legsGroup.add(jet);
    });
    const pelvis = box(0.92, 0.42, 0.88, accentPrimary);
    pelvis.position.set(0, 0.76, 0);
    legsGroup.add(pelvis);
  }

  // --- TORSO / CORE (Squat broad armored chest) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.15, 0);
  bodyPivot.add(torsoGroup);

  const waist = box(0.84, 0.36, 0.76, darkMetal);
  waist.position.y = 0.08;
  torsoGroup.add(waist);

  const chest = box(1.48, 0.92, 1.08, gunmetal);
  chest.position.y = 0.62;
  torsoGroup.add(chest);

  // Bold two-tone color-blocked chest V-plate
  const chestPlate = box(1.12, 0.64, 0.2, accentPrimary, 1.04);
  chestPlate.position.set(0, 0.66, -0.5);
  torsoGroup.add(chestPlate);

  // Amber chest vents
  [-0.48, 0.48].forEach((vx) => {
    const vent = box(0.28, 0.2, 0.16, accentSecondary, 1.03);
    vent.position.set(vx, 0.52, -0.54);
    torsoGroup.add(vent);
  });

  // --- BACKPACK + TWIN CYAN BOOSTERS (Hero focal point in Chase Cam!) ---
  const backpack = box(1.16, 0.84, 0.58, darkMetal);
  backpack.position.set(0, 0.68, 0.68);
  torsoGroup.add(backpack);

  const backTrim = box(0.54, 0.3, 0.14, accentSecondary, 1.03);
  backTrim.position.set(0, 0.54, 0.95);
  torsoGroup.add(backTrim);

  const boosterFlames = [];
  [-0.36, 0.36].forEach((bx) => {
    const nozzle = cyl(0.18, 0.26, 0.32, 10, gunmetal, 1.05);
    nozzle.rotation.x = Math.PI * 0.62;
    nozzle.position.set(bx, 0.42, 0.98);
    torsoGroup.add(nozzle);

    const coreGlow = new THREE.Mesh(new THREE.CircleGeometry(0.19, 12), glowCyan);
    coreGlow.position.set(bx, 0.36, 1.12);
    coreGlow.rotation.x = 0.35;
    torsoGroup.add(coreGlow);

    // Dynamic thruster cone plume
    const flameGeo = new THREE.ConeGeometry(0.22, 1.35, 10);
    flameGeo.translate(0, -0.65, 0);
    const flameMat = new THREE.MeshBasicMaterial({
      color: isCobalt ? 0x38e8ff : 0xff6b2b,
      transparent: true,
      opacity: 0.88,
    });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(bx, 0.35, 1.12);
    flame.rotation.x = Math.PI * 0.62;
    torsoGroup.add(flame);
    boosterFlames.push(flame);
  });

  // --- CHUNKY CHIBI ARMORED HELMET (Oversized #2 head with sleek optical visor) ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, -0.02);
  torsoGroup.add(headGroup);

  const helmet = box(1.12, 0.92, 1.08, gunmetal, 1.06);
  headGroup.add(helmet);

  const helmCrest = box(0.42, 0.28, 1.02, accentPrimary, 1.04);
  helmCrest.position.set(0, 0.46, 0);
  headGroup.add(helmCrest);

  const faceMask = box(0.84, 0.44, 0.22, titanium, 1.03);
  faceMask.position.set(0, -0.14, -0.5);
  headGroup.add(faceMask);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.14), visorMat);
  visor.position.set(0, 0.08, -0.54);
  headGroup.add(visor);

  // Side ear pods & antenna
  [-0.6, 0.6].forEach((ex) => {
    const ear = cyl(0.2, 0.2, 0.18, 10, titanium, 1.05);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(ex, 0.02, 0);
    headGroup.add(ear);
  });
  const antenna = box(0.08, 0.68, 0.08, darkMetal, 1.02);
  antenna.position.set(-0.56, 0.46, 0.14);
  headGroup.add(antenna);

  // --- SHOULDERS + ARMS ---
  const leftShoulder = new THREE.Group();
  const rightShoulder = new THREE.Group();
  leftShoulder.position.set(-1.05, 0.88, 0);
  rightShoulder.position.set(1.05, 0.88, 0);
  torsoGroup.add(leftShoulder, rightShoulder);

  [leftShoulder, rightShoulder].forEach((sh) => {
    const pauldron = box(0.68, 0.56, 0.84, accentPrimary);
    sh.add(pauldron);
    const pauldronTrim = box(0.72, 0.16, 0.88, accentSecondary, 1.03);
    pauldronTrim.position.y = 0.24;
    sh.add(pauldronTrim);
  });

  // === R-ARM: 1.35x ROTARY GATLING CANNON (Right arm = +X) ===
  const rightArm = new THREE.Group();
  rightArm.position.set(0.15, -0.42, -0.1);
  rightShoulder.add(rightArm);

  const rUpper = box(0.42, 0.52, 0.44, gunmetal);
  rightArm.add(rUpper);

  const gatlingGroup = new THREE.Group();
  gatlingGroup.position.set(0.14, -0.34, -0.58);
  rightArm.add(gatlingGroup);

  const gatBody = box(0.56, 0.56, 1.02, darkMetal);
  gatlingGroup.add(gatBody);

  const gatDrum = cyl(0.38, 0.38, 0.46, 12, gunmetal);
  gatDrum.rotation.z = Math.PI / 2;
  gatDrum.position.set(0, -0.34, 0.12);
  gatlingGroup.add(gatDrum);

  const gatlingBarrels = new THREE.Group();
  gatlingBarrels.position.set(0, 0.04, -1.05);
  gatlingGroup.add(gatlingBarrels);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = cyl(0.06, 0.06, 1.38, 6, titanium, 1.03);
    b.rotation.x = Math.PI / 2;
    b.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0);
    gatlingBarrels.add(b);
  }
  const clamp = cyl(0.28, 0.28, 0.14, 12, accentSecondary, 1.04);
  clamp.rotation.x = Math.PI / 2;
  clamp.position.z = -0.38;
  gatlingBarrels.add(clamp);

  const gatlingMuzzle = new THREE.Object3D();
  gatlingMuzzle.position.set(0, 0.04, -1.85);
  gatlingGroup.add(gatlingMuzzle);

  const gatlingFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95 })
  );
  gatlingFlash.position.copy(gatlingMuzzle.position);
  gatlingFlash.visible = false;
  gatlingGroup.add(gatlingFlash);

  // === L-ARM: 1.35x HYDRAULIC PILE BUNKER (Left arm = -X) ===
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.15, -0.42, -0.1);
  leftShoulder.add(leftArm);

  const lUpper = box(0.42, 0.52, 0.44, gunmetal);
  leftArm.add(lUpper);

  const bunkerGroup = new THREE.Group();
  bunkerGroup.position.set(-0.16, -0.32, -0.46);
  leftArm.add(bunkerGroup);

  const bunkerCase = box(0.56, 0.62, 1.24, gunmetal);
  bunkerGroup.add(bunkerCase);

  const bunkerCore = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.64), glowOrange);
  bunkerCore.position.set(0, 0.02, -0.04);
  bunkerGroup.add(bunkerCore);

  const bunkerSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.05, 8), titanium);
  addOutline(bunkerSpike, 1.07);
  bunkerSpike.rotation.x = -Math.PI / 2;
  bunkerSpike.position.set(0, 0, -1.05);
  bunkerGroup.add(bunkerSpike);

  // === L-BACK: 1.35x 9-CELL HOMING MISSILE POD (Left shoulder = -X) ===
  const missilePod = new THREE.Group();
  missilePod.position.set(-1.18, 1.56, 0.34);
  missilePod.rotation.x = -0.22;
  torsoGroup.add(missilePod);

  const podHousing = box(1.06, 0.98, 1.26, accentPrimary);
  missilePod.add(podHousing);

  const podStripe = box(1.1, 0.22, 1.3, accentSecondary, 1.03);
  podStripe.position.y = -0.12;
  missilePod.add(podStripe);

  const podFront = box(0.94, 0.86, 0.14, darkMetal, 1.02);
  podFront.position.z = -0.62;
  missilePod.add(podFront);

  // 3x3 visible missile warhead tips
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), glowOrange);
      tip.position.set(c * 0.26, r * 0.24, -0.69);
      missilePod.add(tip);
    }
  }
  const missileMuzzle = new THREE.Object3D();
  missileMuzzle.position.set(0, 0.25, -0.78);
  missilePod.add(missileMuzzle);

  // === R-BACK: 1.35x FORWARD-MOUNTED RAIL-CANNON (Right shoulder = +X) ===
  const railGroup = new THREE.Group();
  railGroup.position.set(1.08, 1.52, 0.22);
  torsoGroup.add(railGroup);

  const railBase = box(0.48, 0.46, 1.15, accentPrimary);
  railGroup.add(railBase);

  const topRail = box(0.24, 0.16, 2.35, gunmetal);
  topRail.position.set(0, 0.17, -1.18);
  railGroup.add(topRail);

  const botRail = box(0.24, 0.16, 2.35, gunmetal);
  botRail.position.set(0, -0.17, -1.18);
  railGroup.add(botRail);

  const railCore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.05), glowCyan);
  railCore.position.set(0, 0, -1.05);
  railGroup.add(railCore);

  const railMuzzle = new THREE.Object3D();
  railMuzzle.position.set(0, 0, -2.42);
  railGroup.add(railMuzzle);

  // --- ENERGY PULSE SHIELD DOME (Visible on hits & shatters on Stagger!) ---
  const shieldGeo = new THREE.IcosahedronGeometry(2.35, 1);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: isCobalt ? 0x38e8ff : 0xff453a,
    wireframe: true,
    transparent: true,
    opacity: 0.0,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 1.55, 0);
  bodyPivot.add(shieldMesh);

  return {
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    gatlingBarrels,
    gatlingFlash,
    gatlingMuzzle,
    bunkerSpike,
    bunkerGroup,
    missilePod,
    missileMuzzle,
    railGroup,
    railMuzzle,
    boosterFlames,
    shieldMesh,
    shieldMat,
    isCobalt,
  };
}
