import * as THREE from '../vendor/three.module.min.js';
import { createMechModel } from './mechBuilder.js';
import { buildStageArena, STAGES, ARENA_HALF } from './arena.js';
import { VFXManager } from './vfx.js';
import { audio } from './audio.js';
import { GamepadManager } from './gamepad.js';

const IS_MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1);

// --- LIVE ARCADE TUNING DEFAULTS ---
const TUNING = {
  speedMult: 1.25,
  boostPower: 76,
  missileCount: 10,
  camDist: 15.6,
  camHeight: 5.8,
  aiLevel: 'ACE',
  autoCycleStages: true,
};

const AI_PERSONAS = {
  PARRY_COUNTER:    { name: 'PARRY COUNTER',    speed: 25, fireRate: 0.95, parryChance: 0.65, bunkerAggro: 0.45, airBias: 0.25, holdBurst: true },
  BUNKER_RUSHER:    { name: 'BUNKER RUSHER',    speed: 31, fireRate: 1.05, parryChance: 0.25, bunkerAggro: 0.92, airBias: 0.30, holdBurst: false },
  SNIPER_CRUSHER:   { name: 'SNIPER CRUSHER',   speed: 24, fireRate: 1.0,  parryChance: 0.35, bunkerAggro: 0.20, airBias: 0.28, holdBurst: true },
  AERIAL_ACE:       { name: 'AERIAL ACE',       speed: 30, fireRate: 1.15, parryChance: 0.40, bunkerAggro: 0.40, airBias: 0.92, holdBurst: false },
  STAGGER_PUNISHER: { name: 'STAGGER PUNISHER', speed: 28, fireRate: 1.05, parryChance: 0.50, bunkerAggro: 0.80, airBias: 0.40, holdBurst: true },
};
const PERSONA_KEYS = Object.keys(AI_PERSONAS);
let currentPersonaIdx = 4; // Default: STAGGER_PUNISHER (Monte Carlo Nash Winner!)

const AI_PRESETS = {
  ARCADE: { speed: 22, fireRate: 0.72, dodgeChance: 0.3, aggro: 0.78 },
  ACE: { speed: 28, fireRate: 1.0, dodgeChance: 0.55, aggro: 1.0 },
  TURBO: { speed: 35, fireRate: 1.35, dodgeChance: 0.78, aggro: 1.3 },
};

// --- DOM REFERENCES ---
const canvasContainer = document.getElementById('canvas-wrap');
const radarCanvas = document.getElementById('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');
const reticleEl = document.getElementById('lock-reticle');
const enemyStaggerFill = document.getElementById('enemy-stagger-fill');
const enemyApFill = document.getElementById('enemy-ap-fill');
const enemyStatusText = document.getElementById('enemy-status-text');
const retApArc = document.getElementById('ret-ap-arc');
const retEnArc = document.getElementById('ret-en-arc');
const calloutBanner = document.getElementById('direct-hit-banner');
const warningBanner = document.getElementById('warning-banner');
const stagePill = document.getElementById('stage-pill');
const playerApText = document.getElementById('player-ap-text');
const playerApBar = document.getElementById('player-ap-bar');
const playerEnBar = document.getElementById('player-en-bar');
const playerStaggerBar = document.getElementById('player-stagger-bar');
const altBadge = document.getElementById('alt-badge');
const overdriveBadge = document.getElementById('overdrive-badge');
const roundBadge = document.getElementById('round-badge');
const timerBadge = document.getElementById('timer-badge');
const scoreP1 = document.getElementById('score-p1');
const scoreP2 = document.getElementById('score-p2');
const slotEls = {
  guard: { fill: document.getElementById('slot-guard-fill'), box: document.getElementById('slot-guard') },
  lArm: { fill: document.getElementById('slot-larm-fill'), box: document.getElementById('slot-larm') },
  rArm: { fill: document.getElementById('slot-rarm-fill'), box: document.getElementById('slot-rarm') },
  lBack: { fill: document.getElementById('slot-lback-fill'), box: document.getElementById('slot-lback') },
  rBack: { fill: document.getElementById('slot-rback-fill'), box: document.getElementById('slot-rback') },
};
const startOverlay = document.getElementById('start-overlay');
const roundOverlay = document.getElementById('round-overlay');
const roundTitle = document.getElementById('round-title');
const roundSub = document.getElementById('round-sub');
const speedLinesEl = document.getElementById('speed-lines');
const screenFlashEl = document.getElementById('screen-flash');
const popupLayer = document.getElementById('popup-layer');
const stageSelect = document.getElementById('sel-stage');
const padBadge = document.getElementById('pad-badge');
const touchToggleBtn = document.getElementById('btn-touch-toggle');
const hudCtrlTitle = document.getElementById('hc-title');
const hudCtrlGrid = document.getElementById('hc-grid');
const keyCapEls = {
  guard: document.getElementById('key-guard'),
  rArm: document.getElementById('key-rarm'),
  lArm: document.getElementById('key-larm'),
  lBack: document.getElementById('key-lback'),
  rBack: document.getElementById('key-rback'),
};
const touchBtnEls = {
  bunker: document.getElementById('tbtn-bunker'),
  missiles: document.getElementById('tbtn-missiles'),
  rail: document.getElementById('tbtn-rail'),
  guard: document.getElementById('tbtn-guard'),
};

// --- THREE.JS SETUP ---
const renderer = new THREE.WebGLRenderer({ antialias: !IS_MOBILE, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
canvasContainer.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.4, 760);

const hemiLight = new THREE.HemisphereLight(0xdaf0ff, 0x8f7d65, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.65);
sunLight.position.set(85, 145, 72);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
sunLight.shadow.camera.near = 15;
sunLight.shadow.camera.far = 420;
const d = 185;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

let currentStageIndex = 0;
let arena = buildStageArena(scene, currentStageIndex, sunLight, hemiLight);
const vfx = new VFXManager(scene);

// --- TELEGRAPH LASER SIGHTLINE (For Rival's Charge-Up Hyper-Rail!) ---
const telegraphMat = new THREE.MeshBasicMaterial({ color: 0xff2d20, transparent: true, opacity: 0.85 });
const telegraphGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 6);
const telegraphMesh = new THREE.Mesh(telegraphGeo, telegraphMat);
telegraphMesh.visible = false;
scene.add(telegraphMesh);

// --- CONTESTED ARENA POWER CORE (Overdrive + Repair Objective!) ---
const coreGroup = new THREE.Group();
const coreOct = new THREE.Mesh(
  new THREE.OctahedronGeometry(1.65, 0),
  new THREE.MeshBasicMaterial({ color: 0xfde047 })
);
const coreCage = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.35, 0),
  new THREE.MeshBasicMaterial({ color: 0x38e8ff, wireframe: true })
);
const coreBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 1.4, 48, 10, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
);
coreBeam.position.y = 24;
coreGroup.add(coreOct, coreCage, coreBeam);
coreGroup.visible = false;
scene.add(coreGroup);

const powerCore = {
  active: false,
  pos: new THREE.Vector3(0, 3, 0),
  respawnTimer: 8.5,
};

// --- ENTITY STATE FACTORY ---
function createFighter(variant, startPos) {
  const model = createMechModel(variant);
  model.root.position.copy(startPos);
  scene.add(model.root);
  return {
    variant,
    isPlayer: variant === 'cobalt',
    model,
    pos: model.root.position,
    vel: new THREE.Vector3(),
    yaw: variant === 'cobalt' ? 0 : Math.PI,
    grounded: true,
    maxAp: 10000,
    ap: 10000,
    maxEn: 100,
    en: 100,
    enDelay: 0,
    maxStagger: 100,
    stagger: 0,
    staggerDecayDelay: 0,
    staggeredTimer: 0,
    // Pulse Shield / Perfect Parry state!
    guardActive: false,
    parryWindow: 0,
    guardCd: 0,
    overdriveTimer: 0,
    // Boost / Pile Bunker
    boostTimer: 0,
    boostDir: new THREE.Vector3(),
    invulnTimer: 0,
    justDodgeWindow: 0,
    bunkerLungeTimer: 0,
    bunkerHitDone: false,
    // Telegraphed Rail charge (for clear reading!)
    railChargeTimer: 0,
    railTargetLockPos: new THREE.Vector3(),
    // Weapons
    gatlingFireTimer: 0,
    gatlingFlashTimer: 0,
    gatlingAmmo: 48,
    gatlingMaxAmmo: 48,
    gatlingReload: 0,
    bunkerCd: 0,
    bunkerMaxCd: 3.2,
    missileCd: 0,
    missileMaxCd: 3.6,
    missileQueue: [],
    railCd: 0,
    railMaxCd: 4.8,
    railRecoil: 0,
    shieldFlash: 0,
    ghostTimer: 0,
    moveTrailTimer: 0,
    wasGrounded: true,
    hazardCd: 0,
    animTime: 0,
    aiStrafeDir: 1,
    aiStrafeTimer: 1.4,
    aiThinkTimer: 0.4,
    aiFlyTimer: 0,
  };
}

let player = createFighter('cobalt', new THREE.Vector3(0, 0, 48));
let rival = createFighter('crimson', new THREE.Vector3(0, 0, -48));

// Bigger, ultra-vivid glowing arcade projectiles!
const BULLET_GEO = new THREE.BoxGeometry(0.46, 0.46, 3.4);
const MISSILE_GEO = new THREE.ConeGeometry(0.46, 1.85, 6);
MISSILE_GEO.rotateX(Math.PI / 2);

const bullets = [];
const missiles = [];

const game = {
  state: 'menu',
  round: 1,
  p1Wins: 0,
  p2Wins: 0,
  roundTimer: 99,
  hitStop: 0,
  shake: 0,
  calloutTimer: 0,
  modalReadyAt: 0,
  camPos: new THREE.Vector3(0, 10, 66),
  camLook: new THREE.Vector3(0, 4, 0),
};

function showCallout(text, color = '#fde047', duration = 1.15) {
  calloutBanner.textContent = text;
  calloutBanner.style.color = color;
  game.calloutTimer = duration;
}

function triggerScreenFlash(rgbaColor) {
  if (!screenFlashEl) return;
  screenFlashEl.style.background = rgbaColor;
  screenFlashEl.style.opacity = '1';
  setTimeout(() => { screenFlashEl.style.opacity = '0'; }, 95);
}

function loadStage(idx) {
  currentStageIndex = ((idx % STAGES.length) + STAGES.length) % STAGES.length;
  if (arena) arena.dispose();
  arena = buildStageArena(scene, currentStageIndex, sunLight, hemiLight);
  stagePill.textContent = `STAGE ${currentStageIndex + 1}/${STAGES.length} · ${arena.cfg.name}`;
  if (stageSelect) stageSelect.value = String(currentStageIndex);
}

// --- INPUT HANDLING (2-Hand Ergonomic Keyboard + Pulse Parry [H] + Enter-to-Continue + Touch) ---
const keys = {};
const input = {
  fireGatling: false,
  holdGuard: false,
  wantBoost: false,
  wantJump: false,
  holdJump: false,
  wantBunker: false,
  wantMissiles: false,
  wantRail: false,
};

function advanceFromModal() {
  if (performance.now() < game.modalReadyAt) return;
  if (game.state === 'menu') {
    startRound(true, false);
  } else if (game.state === 'round_end' && !roundOverlay.classList.contains('hidden')) {
    game.round++;
    startRound(false, TUNING.autoCycleStages);
  } else if (game.state === 'match_end' && !roundOverlay.classList.contains('hidden')) {
    startRound(true, TUNING.autoCycleStages);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') e.preventDefault();
  const k = e.code;

  if (k === 'Enter' && !e.repeat && game.state !== 'playing') {
    advanceFromModal();
    return;
  }
  if (k === 'KeyN' && !e.repeat) {
    // Quick-cycle stage anytime!
    loadStage(currentStageIndex + 1);
    if (game.state === 'playing') startRound(false, false);
    return;
  }

  keys[k] = true;
  if (k === 'KeyJ') { audio.unlock(); input.fireGatling = true; }
  if (k === 'KeyH') {
    audio.unlock();
    if (!input.holdGuard && player.guardCd <= 0 && player.staggeredTimer <= 0) {
      player.parryWindow = 0.28; // Crisp Perfect-Parry counter window!
      audio.playParry(false);
    }
    input.holdGuard = true;
  }
  if (e.repeat) return;
  audio.unlock();
  if (k === 'ShiftLeft' || k === 'ShiftRight') input.wantBoost = true;
  if (k === 'Space') { input.wantJump = true; input.holdJump = true; }
  if (k === 'KeyK' || k === 'KeyU' || k === 'KeyE') input.wantBunker = true;
  if (k === 'KeyI' || k === 'KeyQ') input.wantMissiles = true;
  if (k === 'KeyL' || k === 'KeyO' || k === 'KeyF' || k === 'KeyR') input.wantRail = true;
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Space') input.holdJump = false;
  if (e.code === 'KeyJ') input.fireGatling = false;
  if (e.code === 'KeyH') input.holdGuard = false;
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (game.state !== 'playing') return;
  audio.unlock();
  if (e.button === 0) input.fireGatling = true;
  if (e.button === 2) input.wantBunker = true;
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) input.fireGatling = false; });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// --- iPAD / iPHONE TOUCH CONTROLS & SWITCH GAMEPAD AUTO-SWITCH ---
const touchLayer = document.getElementById('touch-controls');
const stickBase = document.getElementById('touch-stick-base');
const stickKnob = document.getElementById('touch-stick-knob');
let stickTouchId = null;
let touchMoveX = 0;
let touchMoveY = 0;
let manualTouchOverride = false;

function setTouchVisible(show) {
  touchLayer.classList.toggle('hidden', !show);
  if (touchToggleBtn) touchToggleBtn.textContent = show ? 'TOUCH: ON' : 'TOUCH: OFF';
}

if (IS_MOBILE || 'ontouchstart' in window) {
  setTouchVisible(true);
}

// Unlock iOS Safari Web Audio on first tap anywhere
window.addEventListener('touchstart', () => audio.unlock(), { passive: true, once: true });

const gamepad = new GamepadManager((connected, label) => {
  if (padBadge) {
    padBadge.classList.toggle('hidden', !connected);
    padBadge.textContent = connected ? `PAD: ${label}` : '';
  }
  // Auto-hide touch buttons when Bluetooth Switch/Xbox/PS controller connects on iPhone/iPad!
  if (connected && !manualTouchOverride) {
    setTouchVisible(false);
  } else if (!connected && (IS_MOBILE || 'ontouchstart' in window)) {
    setTouchVisible(true);
  }
  // Swap HUD keycap badges & legend cleanly between Switch Controller and Keyboard!
  if (connected) {
    if (keyCapEls.guard) keyCapEls.guard.textContent = 'X';
    if (keyCapEls.rArm) keyCapEls.rArm.textContent = 'ZR';
    if (keyCapEls.lArm) keyCapEls.lArm.textContent = 'ZL';
    if (keyCapEls.lBack) keyCapEls.lBack.textContent = 'L';
    if (keyCapEls.rBack) keyCapEls.rBack.textContent = 'R';
    if (hudCtrlTitle) hudCtrlTitle.textContent = `${label} CONTROLS`;
    if (hudCtrlGrid) {
      hudCtrlGrid.innerHTML = `
        <div><span class="hc-k">L-STK</span>Strafe</div>
        <div><span class="hc-k">X</span>Parry / Guard</div>
        <div><span class="hc-k">A / Y</span>Quick-Boost</div>
        <div><span class="hc-k">ZR</span>Gatling (Hold)</div>
        <div><span class="hc-k">B</span>Jump / Climb</div>
        <div><span class="hc-k">ZL</span>Pile Bunker</div>
        <div><span class="hc-k">- / +</span>Stage / Start</div>
        <div><span class="hc-k">L / R</span>Missiles / Rail</div>`;
    }
  } else {
    if (keyCapEls.guard) keyCapEls.guard.textContent = 'H';
    if (keyCapEls.rArm) keyCapEls.rArm.textContent = 'J';
    if (keyCapEls.lArm) keyCapEls.lArm.textContent = 'K';
    if (keyCapEls.lBack) keyCapEls.lBack.textContent = 'I';
    if (keyCapEls.rBack) keyCapEls.rBack.textContent = 'L';
    if (hudCtrlTitle) hudCtrlTitle.textContent = '2-HAND KEYBOARD';
    if (hudCtrlGrid) {
      hudCtrlGrid.innerHTML = `
        <div><span class="hc-k">WASD</span>Strafe</div>
        <div><span class="hc-k">H</span>Parry / Guard</div>
        <div><span class="hc-k">SHIFT</span>Dash / Dodge</div>
        <div><span class="hc-k">J</span>Gatling (Hold)</div>
        <div><span class="hc-k">SPACE</span>Jump / Climb</div>
        <div><span class="hc-k">K</span>Pile Bunker</div>
        <div><span class="hc-k">N</span>Cycle Stage</div>
        <div><span class="hc-k">I / L</span>Missiles / Rail</div>`;
    }
  }
});

stickBase.addEventListener('touchstart', (e) => {
  e.preventDefault(); audio.unlock();
  const t = e.changedTouches[0];
  stickTouchId = t.identifier;
  updateStick(t.clientX, t.clientY);
}, { passive: false });

window.addEventListener('touchmove', (e) => {
  if (stickTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === stickTouchId) { updateStick(t.clientX, t.clientY); break; }
  }
}, { passive: true });

window.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === stickTouchId) {
      stickTouchId = null; touchMoveX = 0; touchMoveY = 0;
      stickKnob.style.transform = 'translate(0px, 0px)';
    }
  }
});

function updateStick(cx, cy) {
  const rect = stickBase.getBoundingClientRect();
  const mx = rect.left + rect.width / 2, my = rect.top + rect.height / 2;
  const maxR = rect.width * 0.38;
  let dx = cx - mx, dy = cy - my;
  const len = Math.hypot(dx, dy);
  if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMoveX = dx / maxR; touchMoveY = -dy / maxR;
}

function bindTouchBtn(id, onDown, onUp) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('touchstart', (e) => { e.preventDefault(); audio.unlock(); onDown(); }, { passive: false });
  el.addEventListener('mousedown', (e) => { e.preventDefault(); audio.unlock(); onDown(); });
  if (onUp) {
    el.addEventListener('touchend', (e) => { e.preventDefault(); onUp(); }, { passive: false });
    el.addEventListener('mouseup', () => onUp());
    el.addEventListener('mouseleave', () => onUp());
  }
}
bindTouchBtn('tbtn-fire', () => { input.fireGatling = true; }, () => { input.fireGatling = false; });
bindTouchBtn('tbtn-boost', () => { input.wantBoost = true; });
bindTouchBtn('tbtn-jump', () => { input.wantJump = true; input.holdJump = true; }, () => { input.holdJump = false; });
bindTouchBtn('tbtn-bunker', () => { input.wantBunker = true; });
bindTouchBtn('tbtn-missiles', () => { input.wantMissiles = true; });
bindTouchBtn('tbtn-rail', () => { input.wantRail = true; });
bindTouchBtn('tbtn-guard', () => {
  if (player.guardCd <= 0 && player.staggeredTimer <= 0) { player.parryWindow = 0.28; audio.playParry(false); }
  input.holdGuard = true;
}, () => { input.holdGuard = false; });

function spawnPopup(worldPos, text, color = '#ffe066', big = false) {
  const v = worldPos.clone().project(camera);
  if (v.z > 1) return;
  const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  el.className = big ? 'pop-text pop-big' : 'pop-text';
  el.textContent = text;
  el.style.left = `${sx}px`;
  el.style.top = `${sy}px`;
  el.style.color = color;
  popupLayer.appendChild(el);
  setTimeout(() => el.remove(), big ? 880 : 620);
}

// --- ROUND RESET & STAGE CYCLING ---
function resetFighter(f, pos, yaw) {
  f.pos.copy(pos);
  f.vel.set(0, 0, 0);
  f.yaw = yaw;
  f.grounded = true;
  f.ap = f.maxAp;
  f.en = f.maxEn;
  f.enDelay = 0;
  f.stagger = 0;
  f.staggeredTimer = 0;
  f.guardActive = false;
  f.parryWindow = 0;
  f.guardCd = 0;
  f.overdriveTimer = 0;
  f.boostTimer = 0;
  f.invulnTimer = 0;
  f.justDodgeWindow = 0;
  f.bunkerLungeTimer = 0;
  f.railChargeTimer = 0;
  f.gatlingAmmo = f.gatlingMaxAmmo;
  f.gatlingReload = 0;
  f.gatlingFlashTimer = 0;
  f.bunkerCd = 0;
  f.missileCd = 0;
  f.missileQueue = [];
  f.railCd = 0;
  f.shieldFlash = 0;
  f.model.root.rotation.set(0, yaw, 0);
  f.model.bodyPivot.rotation.set(0, 0, 0);
}

function clearProjectiles() {
  bullets.forEach((b) => scene.remove(b.mesh));
  missiles.forEach((m) => scene.remove(m.mesh));
  bullets.length = 0;
  missiles.length = 0;
  telegraphMesh.visible = false;
  warningBanner.classList.remove('show');
  vfx.clear();
}

function startRound(resetMatch = false, advanceStage = false) {
  audio.unlock();
  if (advanceStage) {
    loadStage(currentStageIndex + 1);
    currentPersonaIdx = (currentPersonaIdx + 1) % PERSONA_KEYS.length;
  }
  if (resetMatch) {
    game.round = 1;
    game.p1Wins = 0;
    game.p2Wins = 0;
  }
  clearProjectiles();
  arena.resetStructures();
  const sp1 = arena.cfg.spawnP1 || [0, 0, 50];
  const sp2 = arena.cfg.spawnP2 || [0, 0, -50];
  resetFighter(player, new THREE.Vector3(sp1[0], sp1[1], sp1[2]), 0);
  resetFighter(rival, new THREE.Vector3(sp2[0], sp2[1], sp2[2]), Math.PI);
  powerCore.active = false;
  powerCore.respawnTimer = 7.5;
  coreGroup.visible = false;

  game.roundTimer = 99;
  game.hitStop = 0;
  game.shake = 0;
  game.state = 'playing';
  startOverlay.classList.add('hidden');
  roundOverlay.classList.add('hidden');
  updateScoreUI();
  const pName = AI_PERSONAS[PERSONA_KEYS[currentPersonaIdx]].name;
  showCallout(`${arena.cfg.name} · VS ${pName}`, '#38e8ff', 1.6);
}

function updateScoreUI() {
  roundBadge.textContent = `ROUND ${game.round} · BEST OF 3`;
  scoreP1.textContent = game.p1Wins;
  scoreP2.textContent = game.p2Wins;
  stagePill.textContent = `STAGE ${currentStageIndex + 1}/${STAGES.length} · ${arena.cfg.name}`;
}

function endRound(playerWon) {
  if (game.state !== 'playing') return;
  if (playerWon) game.p1Wins++; else game.p2Wins++;
  updateScoreUI();
  const matchOver = game.p1Wins >= 2 || game.p2Wins >= 2;
  game.state = matchOver ? 'match_end' : 'round_end';
  telegraphMesh.visible = false;
  warningBanner.classList.remove('show');

  const loser = playerWon ? rival : player;
  vfx.spawnExplosion(loser.pos.clone().add(new THREE.Vector3(0, 2, 0)), 2.8, 0xff6b1a);
  vfx.spawnShieldShatter(loser.pos.clone().add(new THREE.Vector3(0, 2, 0)), playerWon ? 0xff453a : 0x38e8ff);
  audio.playExplosion(1.2);
  game.shake = 1.6;
  game.hitStop = 0.14;

  const nextStage = STAGES[(currentStageIndex + 1) % STAGES.length];
  setTimeout(() => {
    game.modalReadyAt = performance.now() + 250;
    roundOverlay.classList.remove('hidden');
    if (matchOver) {
      roundTitle.textContent = playerWon ? 'TARGET DESTROYED // VICTORY' : 'SYSTEM FAILURE // DEFEAT';
      roundTitle.style.color = playerWon ? '#38e8ff' : '#ff5a36';
      roundSub.textContent = `FINAL SCORE ${game.p1Wins} – ${game.p2Wins} · Next Arena: ${nextStage.name}`;
      document.getElementById('btn-next-round').textContent = 'NEXT MATCH [ENTER]';
    } else {
      roundTitle.textContent = playerWon ? `ROUND ${game.round} CLEAR` : `ROUND ${game.round} LOST`;
      roundTitle.style.color = playerWon ? '#fde047' : '#ff5a36';
      roundSub.textContent = `SCORE ${game.p1Wins} – ${game.p2Wins} · Cycling to ${nextStage.name}`;
      document.getElementById('btn-next-round').textContent = `NEXT STAGE: ROUND ${game.round + 1} [ENTER]`;
    }
  }, 650);
}

// --- COMBAT DAMAGE, V4 MONTE-CARLO RPS (ANTI-AIR RAIL, GUARD-BREAK BUNKER, HIGH-REWARD PARRY!) ---
function applyDamage(target, attacker, dmg, staggerGain, hitPos, isHeavy = false, opts = {}) {
  const { isBunker = false, isRail = false } = opts;

  // V4 ANTI-AIR RAIL LOCK: Open-sky hover takes 1.75x ANTI-AIR SLAM & drops straight out of the air!
  if (isRail && !target.grounded && target.pos.y > 4.5) {
    dmg *= 1.75;
    staggerGain *= 1.65;
    target.vel.y = -32;
    spawnPopup(hitPos.clone().add(new THREE.Vector3(0, 2.2, 0)), 'ANTI-AIR SLAM!', '#38e8ff', true);
    if (!target.isPlayer) showCallout('ANTI-AIR SKY-SLAM!', '#38e8ff', 1.15);
  }

  // 1. JUST-DODGE reward when evading heavy hits with Quick-Boost i-frames!
  if (target.invulnTimer > 0) {
    if (target.isPlayer && target.justDodgeWindow > 0 && isHeavy) {
      target.justDodgeWindow = 0;
      target.en = Math.min(target.maxEn, target.en + 28);
      audio.playParry(false);
      vfx.spawnShockwave(target.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x38e8ff, 4.5, 0.24);
      spawnPopup(target.pos.clone().add(new THREE.Vector3(0, 4.2, 0)), 'JUST DODGE! +28 EN', '#38e8ff', true);
    }
    return;
  }

  // 2. V4 GUARD-BREAK PILE BUNKER: Shatters passive Shield [H] & punishes Parry-fishers!
  if (isBunker && target.guardActive && target.staggeredTimer <= 0) {
    target.guardActive = false;
    target.parryWindow = 0;
    target.stagger = target.maxStagger;
    target.staggeredTimer = 2.75;
    dmg *= 1.5;
    vfx.spawnShieldShatter(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfde047);
    audio.playStaggerBreak();
    game.hitStop = 0.11;
    game.shake = Math.max(game.shake, 1.4);
    triggerScreenFlash('radial-gradient(circle, rgba(255,139,31,0.38), rgba(239,68,68,0.22))');
    showCallout('GUARD BREAK!', '#ff8b1f', 1.3);
    spawnPopup(target.pos.clone().add(new THREE.Vector3(0, 4.5, 0)), 'SHIELD SHATTERED!', '#ff8b1f', true);
  }
  // 3. V4 PERFECT PARRY (Strongest vs Telegraphed Hyper-Rail & Missile Swarms — reflects 720 DMG + 48 Stagger + 45 EN!)
  else if (target.guardActive && target.staggeredTimer <= 0) {
    if (target.parryWindow > 0) {
      target.parryWindow = 0;
      target.en = Math.min(target.maxEn, target.en + 45);
      target.guardCd = 0.22;
      audio.playParry(true);
      vfx.spawnParryBurst(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)));
      game.hitStop = 0.085;
      game.shake = Math.max(game.shake, 0.95);
      if (target.isPlayer) {
        gamepad.rumble(140, 0.55, 0.85);
        triggerScreenFlash('radial-gradient(circle, rgba(253,224,71,0.36), rgba(56,232,255,0.28))');
        showCallout('PERFECT PARRY! +45 EN', '#38e8ff', 1.15);
        spawnPopup(target.pos.clone().add(new THREE.Vector3(0, 4.2, 0)), 'COUNTER -720!', '#fde047', true);
      } else {
        spawnPopup(target.pos.clone().add(new THREE.Vector3(0, 4.2, 0)), 'RIVAL PARRIED!', '#ff5a36', true);
      }
      if (attacker && attacker !== target) {
        attacker.ap = Math.max(0, attacker.ap - 720);
        if (attacker.staggeredTimer <= 0) {
          attacker.stagger = Math.min(attacker.maxStagger, attacker.stagger + 48);
          attacker.staggerDecayDelay = 2.7;
          if (attacker.stagger >= attacker.maxStagger) {
            attacker.staggeredTimer = 2.75;
            vfx.spawnShieldShatter(attacker.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), attacker.isPlayer ? 0x38e8ff : 0xff453a);
            audio.playStaggerBreak();
          }
        }
        vfx.spawnRailBeam(
          target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
          attacker.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
          0xfde047
        );
        if (attacker.ap <= 0) endRound(!attacker.isPlayer);
      }
      return;
    } else {
      dmg *= 0.28;
      staggerGain *= 0.22;
      target.en = Math.max(0, target.en - (isHeavy ? 12 : 2.5));
      target.enDelay = 0.5;
      vfx.spawnShockwave(hitPos, 0x38e8ff, 2.2, 0.16);
      audio.playParry(false);
    }
  }

  const isDirect = target.staggeredTimer > 0;
  const overdriveBonus = attacker && attacker.overdriveTimer > 0 ? 1.3 : 1.0;
  const finalDmg = Math.round((isDirect ? dmg * 2.25 : dmg) * overdriveBonus);
  target.ap = Math.max(0, target.ap - finalDmg);
  target.shieldFlash = 0.25;

  if (!isDirect) {
    target.stagger = Math.min(target.maxStagger, target.stagger + staggerGain);
    target.staggerDecayDelay = 2.7;
    if (target.stagger >= target.maxStagger) {
      target.staggeredTimer = 2.75;
      target.boostTimer = 0;
      target.bunkerLungeTimer = 0;
      target.railChargeTimer = 0;
      vfx.spawnShieldShatter(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), target.isPlayer ? 0x38e8ff : 0xff453a);
      audio.playStaggerBreak();
      game.hitStop = 0.09;
      game.shake = Math.max(game.shake, 1.1);
      spawnPopup(target.pos.clone().add(new THREE.Vector3(0, 4.4, 0)), 'ACS STAGGER!', '#fb923c', true);
      if (!target.isPlayer) showCallout('ACS STAGGER — FINISH IT!', '#fb923c', 1.4);
    }
  } else if (isHeavy) {
    game.hitStop = 0.115;
    game.shake = Math.max(game.shake, 1.5);
    gamepad.rumble(180, 0.7, 1.0);
    if (!target.isPlayer) {
      triggerScreenFlash('radial-gradient(circle, rgba(253,224,71,0.35), rgba(249,115,22,0.25))');
      showCallout('DIRECT HIT!', '#fde047', 1.25);
    }
    spawnPopup(hitPos.clone().add(new THREE.Vector3(0, 1.4, 0)), `DIRECT HIT! -${finalDmg}`, '#fde047', true);
  } else if (Math.random() < 0.35) {
    spawnPopup(hitPos, `-${finalDmg}`, '#fde047', false);
  }

  if (!isDirect && isHeavy) {
    spawnPopup(hitPos.clone().add(new THREE.Vector3(0, 1, 0)), `-${finalDmg}`, target.isPlayer ? '#ff6b6b' : '#fff', false);
    game.shake = Math.max(game.shake, 0.58);
  }
  audio.playHitConfirm(isDirect);

  if (target.ap <= 0) endRound(!target.isPlayer);
}

function damageStructure(s, dmg, hitPos, hitDir = null, attacker = null) {
  if (s.state !== 'alive') return;
  s.hp -= dmg;
  s.shakeTimer = 0.16;
  vfx.spawnExplosion(hitPos, 0.55, 0xf59e0b);
  vfx.spawnDebris(hitPos, 3);

  if (s.hp <= 0) {
    s.state = 'collapsing';
    s.collapseTime = 0;
    s.destroyedBy = attacker;
    if (hitDir && Math.abs(hitDir.x) > Math.abs(hitDir.z)) {
      s.collapseAxis.set(1, 0, 0);
      s.collapseSign = hitDir.x > 0 ? -1 : 1;
    } else if (hitDir) {
      s.collapseAxis.set(0, 0, 1);
      s.collapseSign = hitDir.z > 0 ? 1 : -1;
    } else {
      s.collapseAxis.set(1, 0, 0);
      s.collapseSign = Math.random() > 0.5 ? 1 : -1;
    }
    [player, rival].forEach((f) => {
      if (Math.abs(f.pos.x - s.x) < s.halfX + 1.5 && Math.abs(f.pos.z - s.z) < s.halfZ + 1.5 && f.pos.y >= s.height - 2) {
        f.vel.y = 20;
        f.grounded = false;
      }
    });
    vfx.spawnExplosion(new THREE.Vector3(s.x, s.height * 0.45, s.z), s.kind === 'wall' ? 1.5 : 2.1, 0xff8b1f);
    audio.playExplosion(0.95);
    game.shake = Math.max(game.shake, s.kind === 'wall' ? 0.65 : 1.0);
  }
}

// --- WEAPONS ---
function getWorldPos(obj) {
  const v = new THREE.Vector3();
  obj.getWorldPosition(v);
  return v;
}

function fireGatlingRound(shooter, target) {
  const muzzle = getWorldPos(shooter.model.gatlingMuzzle);
  const aimPoint = target.pos.clone().add(new THREE.Vector3(0, 1.75, 0));
  const dist = muzzle.distanceTo(aimPoint);
  const bulletSpeed = 148;
  aimPoint.addScaledVector(target.vel, (dist / bulletSpeed) * 0.45);

  const dir = aimPoint.sub(muzzle).normalize();
  dir.x += (Math.random() - 0.5) * 0.04;
  dir.y += (Math.random() - 0.5) * 0.032;
  dir.z += (Math.random() - 0.5) * 0.04;
  dir.normalize();

  const col = shooter.isPlayer ? (shooter.overdriveTimer > 0 ? 0x38e8ff : 0xffe066) : 0xff5a36;
  const mesh = new THREE.Mesh(BULLET_GEO, new THREE.MeshBasicMaterial({ color: col }));
  mesh.position.copy(muzzle);
  mesh.lookAt(muzzle.clone().add(dir));
  scene.add(mesh);

  bullets.push({
    owner: shooter,
    mesh,
    pos: mesh.position,
    vel: dir.multiplyScalar(bulletSpeed),
    dmg: shooter.isPlayer ? 95 : 68,
    stagger: shooter.isPlayer ? 3.5 : 2.5,
    age: 0,
    life: 2.55,
  });

  shooter.model.gatlingFlash.visible = true;
  shooter.model.gatlingFlash.scale.setScalar(1.95 + Math.random() * 0.55);
  shooter.model.gatlingFlash.rotation.z = Math.random() * 6;
  shooter.gatlingFlashTimer = 0.065;
  // Crisp gunsmoke puff & brass ejection
  if (Math.random() < 0.35) vfx.spawnSmoke(muzzle, 0.55, 0xfff8c5, 0.22, false);
  if (Math.random() < 0.65) {
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), shooter.yaw);
    vfx.spawnShellCasing(muzzle, right);
  }
  audio.playGatling(shooter.isPlayer ? 0.95 + Math.random() * 0.14 : 0.72);
}

function queueMissileSalvo(shooter, target) {
  const count = shooter.isPlayer ? TUNING.missileCount : Math.min(9, Math.max(5, TUNING.missileCount - 2));
  const cdMult = shooter.overdriveTimer > 0 ? 0.55 : 1.0;
  shooter.missileCd = shooter.missileMaxCd * cdMult;
  for (let i = 0; i < count; i++) {
    shooter.missileQueue.push({ delay: i * 0.042, idx: i, total: count, target });
  }
}

function spawnHomingMissile(shooter, target, idx, total) {
  const muzzle = getWorldPos(shooter.model.missileMuzzle);
  const col = shooter.isPlayer ? 0xff922b : 0xff3b30;
  const mesh = new THREE.Mesh(MISSILE_GEO, new THREE.MeshBasicMaterial({ color: col }));
  mesh.position.copy(muzzle);
  scene.add(mesh);

  const spread = ((idx / Math.max(1, total - 1)) - 0.5) * 2.5;
  const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), shooter.yaw);
  const fwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), shooter.yaw);
  const initVel = new THREE.Vector3()
    .addScaledVector(fwd, 18)
    .addScaledVector(right, spread * 24)
    .add(new THREE.Vector3(0, 27 + Math.abs(spread) * 8, 0));

  missiles.push({
    owner: shooter,
    target,
    mesh,
    pos: mesh.position,
    vel: initVel,
    age: 0,
    life: 6.2,
    smokeTimer: 0,
    dmg: shooter.isPlayer ? 215 : 145,
    stagger: shooter.isPlayer ? 8.8 : 6.0,
  });
  audio.playMissileLaunch(0);
  vfx.spawnMissileSmoke(muzzle, shooter.isPlayer);
  // Rear missile-pod back-blast burst!
  const backPos = muzzle.clone().addScaledVector(fwd, -1.6);
  vfx.spawnSmoke(backPos, 1.25, 0xffb74d, 0.35, false);
  if (shooter.isPlayer) game.shake = Math.max(game.shake, 0.22);
}

function fireRailCannon(shooter, target, lockedAimPoint = null) {
  const cdMult = shooter.overdriveTimer > 0 ? 0.55 : 1.0;
  shooter.railCd = shooter.railMaxCd * cdMult;
  shooter.railRecoil = 0.34;
  const start = getWorldPos(shooter.model.railMuzzle);
  const targetPos = lockedAimPoint ? lockedAimPoint.clone() : target.pos.clone().add(new THREE.Vector3(0, 1.75, 0));
  const dir = targetPos.clone().sub(start).normalize();
  let maxLen = 340;

  // Permanent corridor bulkheads BLOCK the Rail-Cannon (giving narrow corridors real hard-cover value!)
  for (const bl of arena.solidBlocks) {
    const bCenter = new THREE.Vector3(bl.x, bl.height * 0.5, bl.z);
    const toB = bCenter.clone().sub(start);
    const proj = toB.dot(dir);
    if (proj > 0 && proj < maxLen) {
      const closest = start.clone().addScaledVector(dir, proj);
      if (Math.abs(closest.x - bl.x) < bl.halfX + 0.5 && Math.abs(closest.z - bl.z) < bl.halfZ + 0.5 && closest.y < bl.height) {
        maxLen = proj;
        vfx.spawnExplosion(closest, 1.1, shooter.isPlayer ? 0x38e8ff : 0xff453a);
      }
    }
  }

  // Pierces & demolishes collapsible structures along the hyper-beam!
  for (const s of arena.structures) {
    if (s.state !== 'alive') continue;
    const sCenter = new THREE.Vector3(s.x, s.height * 0.45, s.z);
    const toS = sCenter.clone().sub(start);
    const proj = toS.dot(dir);
    if (proj > 0 && proj < maxLen) {
      const closest = start.clone().addScaledVector(dir, proj);
      if (Math.abs(closest.x - s.x) < s.halfX + 1.0 && Math.abs(closest.z - s.z) < s.halfZ + 1.0 && closest.y < s.height) {
        damageStructure(s, 320, closest, dir, shooter);
      }
    }
  }

  let end = start.clone().addScaledVector(dir, maxLen);
  const liveTargetPos = target.pos.clone().add(new THREE.Vector3(0, 1.75, 0));
  const toT = liveTargetPos.clone().sub(start);
  const tProj = toT.dot(dir);
  if (tProj > 0 && tProj < maxLen) {
    const closest = start.clone().addScaledVector(dir, tProj);
    if (closest.distanceTo(liveTargetPos) < 2.8) {
      end = closest;
      vfx.spawnExplosion(closest, 1.85, shooter.isPlayer ? 0x38e8ff : 0xff453a);
      applyDamage(target, shooter, shooter.isPlayer ? 980 : 680, shooter.isPlayer ? 40 : 26, closest, true, { isRail: true });
    }
  }

  vfx.spawnRailBeam(start, end, shooter.isPlayer ? 0x38e8ff : 0xff453a);
  audio.playRailCannon();
  // Dramatic kinetic recoil kickback & screen flash!
  shooter.vel.addScaledVector(dir, -20);
  if (shooter.isPlayer) {
    gamepad.rumble(150, 0.5, 0.9);
    triggerScreenFlash('radial-gradient(circle, rgba(56,232,255,0.28), rgba(14,165,233,0.12))');
    game.shake = Math.max(game.shake, 1.1);
  } else {
    game.shake = Math.max(game.shake, 0.6);
  }
}

function triggerPileBunker(shooter, target) {
  if (shooter.bunkerCd > 0 || shooter.staggeredTimer > 0) return;
  const cdMult = shooter.overdriveTimer > 0 ? 0.55 : 1.0;
  shooter.bunkerCd = shooter.bunkerMaxCd * cdMult;
  shooter.bunkerLungeTimer = 0.34;
  shooter.bunkerHitDone = false;
  shooter.en = Math.max(0, shooter.en - 16);
  shooter.enDelay = 0.55;
  const dir = target.pos.clone().sub(shooter.pos).normalize();
  shooter.boostDir.copy(dir);
  audio.playBoost();
  audio.playPileBunker(false);
  vfx.spawnBoostBurst(shooter.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), shooter.boostDir, 0xff8b1f);
  if (shooter.isPlayer) {
    triggerScreenFlash('radial-gradient(circle, rgba(255,139,31,0.25), transparent)');
    game.shake = Math.max(game.shake, 0.55);
  }
}

function triggerQuickBoost(fighter, moveDirWorld) {
  if (fighter.en < 18 || fighter.staggeredTimer > 0) return;
  fighter.en -= 18;
  fighter.enDelay = 0.42;
  fighter.boostTimer = 0.26;
  fighter.invulnTimer = 0.22;
  fighter.justDodgeWindow = 0.24;
  if (moveDirWorld.lengthSq() > 0.01) {
    fighter.boostDir.copy(moveDirWorld).normalize();
  } else {
    fighter.boostDir.set(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), fighter.yaw);
  }
  audio.playBoost();
  vfx.spawnBoostBurst(fighter.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), fighter.boostDir, fighter.isPlayer ? 0x38e8ff : 0xff5a36);
  vfx.spawnAfterimage(fighter.pos, fighter.yaw, fighter.isPlayer ? 0x38e8ff : 0xff5a36);
  if (fighter.isPlayer) {
    gamepad.rumble(70, 0.35, 0.4);
    triggerScreenFlash('radial-gradient(circle, transparent 45%, rgba(56,232,255,0.28))');
    game.shake = Math.max(game.shake, 0.38);
  }
}

// --- MOVEMENT, VERTICALITY, PULSE SHIELD & STRUCTURE PHYSICS ---
function updateFighterPhysics(f, other, dt, moveWorld, wantJump, holdJump, holdGuard) {
  f.animTime += dt;
  if (f.invulnTimer > 0) f.invulnTimer -= dt;
  if (f.hazardCd > 0) f.hazardCd -= dt;
  if (f.justDodgeWindow > 0) f.justDodgeWindow -= dt;
  if (f.shieldFlash > 0) f.shieldFlash -= dt;
  if (f.parryWindow > 0) f.parryWindow = Math.max(0, f.parryWindow - dt);
  if (f.guardCd > 0) f.guardCd = Math.max(0, f.guardCd - dt);
  if (f.overdriveTimer > 0) f.overdriveTimer = Math.max(0, f.overdriveTimer - dt);
  if (f.railRecoil > 0) f.railRecoil = Math.max(0, f.railRecoil - dt * 1.4);

  if (f.bunkerCd > 0) f.bunkerCd = Math.max(0, f.bunkerCd - dt);
  if (f.missileCd > 0) f.missileCd = Math.max(0, f.missileCd - dt);
  if (f.railCd > 0) f.railCd = Math.max(0, f.railCd - dt);
  if (f.gatlingReload > 0) {
    f.gatlingReload -= dt;
    if (f.gatlingReload <= 0) f.gatlingAmmo = f.gatlingMaxAmmo;
  }

  // Pulse Shield Guard state
  if (holdGuard && f.en > 4 && f.staggeredTimer <= 0 && f.guardCd <= 0) {
    f.guardActive = true;
    f.en = Math.max(0, f.en - 15 * dt);
    f.enDelay = 0.4;
  } else {
    f.guardActive = false;
  }

  // Ripple queued homing missiles
  for (let i = f.missileQueue.length - 1; i >= 0; i--) {
    const q = f.missileQueue[i];
    q.delay -= dt;
    if (q.delay <= 0) {
      spawnHomingMissile(f, q.target, q.idx, q.total);
      f.missileQueue.splice(i, 1);
    }
  }

  if (f.staggeredTimer > 0) {
    f.staggeredTimer = Math.max(0, f.staggeredTimer - dt);
    if (f.staggeredTimer === 0) f.stagger = 0;
  } else {
    if (f.staggerDecayDelay > 0) f.staggerDecayDelay -= dt;
    else f.stagger = Math.max(0, f.stagger - 16 * dt);
  }

  if (f.enDelay > 0) f.enDelay -= dt;
  else f.en = Math.min(f.maxEn, f.en + (f.grounded ? 54 : 20) * (f.overdriveTimer > 0 ? 1.45 : 1) * dt);

  if (f.staggeredTimer <= 0) {
    const dx = other.pos.x - f.pos.x;
    const dz = other.pos.z - f.pos.z;
    const targetYaw = Math.atan2(-dx, -dz);
    let diff = targetYaw - f.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    f.yaw += diff * Math.min(1, dt * 15);
  }

  // Horizontal + 3D Velocity
  if (f.staggeredTimer > 0) {
    f.vel.x *= Math.pow(0.05, dt);
    f.vel.z *= Math.pow(0.05, dt);
  } else if (f.bunkerLungeTimer > 0) {
    f.bunkerLungeTimer -= dt;
    const toTarget = other.pos.clone().sub(f.pos);
    const dist = toTarget.length();
    if (dist > 3.0) {
      toTarget.normalize();
      const lungeSpd = 88 * TUNING.speedMult;
      f.vel.x = toTarget.x * lungeSpd;
      f.vel.z = toTarget.z * lungeSpd;
      f.vel.y = toTarget.y * lungeSpd * 0.65;
      if (Math.random() < 0.85) vfx.spawnBunkerLance(getWorldPos(f.model.bunkerSpike), toTarget);
    }
    f.ghostTimer -= dt;
    if (f.ghostTimer <= 0) {
      f.ghostTimer = 0.06;
      vfx.spawnAfterimage(f.pos, f.yaw, 0xff8b1f);
    }
    if (!f.bunkerHitDone && dist < 6.0) {
      f.bunkerHitDone = true;
      const hitPos = other.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
      vfx.spawnExplosion(hitPos, 2.7, 0xff8b1f);
      audio.playPileBunker(true);
      applyDamage(other, f, 1450, 64, hitPos, true, { isBunker: true });
      const kb = other.pos.clone().sub(f.pos).setY(0).normalize();
      other.vel.addScaledVector(kb, 42);
      other.vel.y = 13;
    }
    vfx.spawnBoostDust(f.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), f.boostDir, 0xff8b1f);
  } else if (f.boostTimer > 0) {
    f.boostTimer -= dt;
    const spd = TUNING.boostPower * TUNING.speedMult * (f.overdriveTimer > 0 ? 1.15 : 1);
    f.vel.x = f.boostDir.x * spd;
    f.vel.z = f.boostDir.z * spd;
    if (!f.grounded) f.vel.y = Math.max(f.vel.y, 2.0);
    f.ghostTimer -= dt;
    if (f.ghostTimer <= 0) {
      f.ghostTimer = 0.065;
      vfx.spawnAfterimage(f.pos, f.yaw, f.isPlayer ? 0x38e8ff : 0xff5a36);
    }
    vfx.spawnBoostDust(f.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), f.boostDir, f.isPlayer ? 0x38e8ff : 0xff5a36);
  } else {
    const guardSlow = f.guardActive ? 0.55 : 1.0;
    const baseSpeed = (f.isPlayer ? 29 : AI_PRESETS[TUNING.aiLevel].speed) * TUNING.speedMult * guardSlow * (f.overdriveTimer > 0 ? 1.18 : 1);
    const targetVx = moveWorld.x * baseSpeed;
    const targetVz = moveWorld.z * baseSpeed;
    const accel = f.grounded ? 16 : 11;
    f.vel.x += (targetVx - f.vel.x) * Math.min(1, accel * dt);
    f.vel.z += (targetVz - f.vel.z) * Math.min(1, accel * dt);
  }

  // Vertical Jet-Climb Thrusters (Adapts automatically to Orbital Deck Low-G!)
  const grav = arena.cfg.gravity;
  if (wantJump && f.staggeredTimer <= 0) {
    if (f.grounded) {
      f.vel.y = grav < 30 ? 22 : 26;
      f.grounded = false;
      audio.playBoost();
      vfx.spawnShockwave(f.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 0x38e8ff, 3.2, 0.24);
    } else if (f.en > 8) {
      f.vel.y = Math.max(f.vel.y, 18.5);
      f.en -= 8;
      f.enDelay = 0.35;
      audio.playBoost();
    }
  }
  if (holdJump && !f.grounded && f.en > 1.5 && f.staggeredTimer <= 0) {
    const ceilingFactor = f.pos.y < 36 ? 1 : 0.15;
    f.vel.y += (grav + 20) * ceilingFactor * dt;
    f.vel.y = Math.min(f.vel.y, 22);
    f.en = Math.max(0, f.en - 19 * dt);
    f.enDelay = 0.3;
    if (Math.random() < 0.35) {
      vfx.spawnSmoke(f.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0.75, f.isPlayer ? 0x7dd3fc : 0xfca5a5, 0.34);
    }
  }

  f.vel.y -= grav * dt;
  const prevY = f.pos.y;
  f.pos.addScaledVector(f.vel, dt);
  const ceil = arena.cfg.ceilingY || 44;
  if (f.pos.y > ceil) { f.pos.y = ceil; f.vel.y = Math.min(0, f.vel.y); }

  // Multi-Tier Platforms
  f.grounded = false;
  for (const plat of arena.staticPlatforms) {
    if (f.pos.x >= plat.minX && f.pos.x <= plat.maxX && f.pos.z >= plat.minZ && f.pos.z <= plat.maxZ) {
      if (prevY >= plat.topY - 0.75 && f.pos.y <= plat.topY && f.vel.y <= 0) {
        f.pos.y = plat.topY;
        f.vel.y = 0;
        f.grounded = true;
      }
    }
  }

  // Solid Permanent Architectural Bulkheads & Stepped Terraces!
  const mechR = 1.65;
  for (const b of arena.solidBlocks) {
    if (b.standable && Math.abs(f.pos.x - b.x) < b.halfX + 0.85 && Math.abs(f.pos.z - b.z) < b.halfZ + 0.85) {
      if (prevY >= b.height - 0.9 && f.pos.y <= b.height && f.vel.y <= 0) {
        f.pos.y = b.height;
        f.vel.y = 0;
        f.grounded = true;
        continue;
      }
    }
    if (f.pos.y > b.height - 0.75) continue;
    const dx = f.pos.x - b.x;
    const dz = f.pos.z - b.z;
    const limX = b.halfX + mechR;
    const limZ = b.halfZ + mechR;
    if (Math.abs(dx) < limX && Math.abs(dz) < limZ) {
      if (limX - Math.abs(dx) < limZ - Math.abs(dz)) f.pos.x = b.x + Math.sign(dx || 1) * limX;
      else f.pos.z = b.z + Math.sign(dz || 1) * limZ;
    }
  }

  // Collapsible Structures Landing & Solid Collisions (supports elevated baseY!)
  for (const s of arena.structures) {
    if (s.state !== 'alive') continue;
    const sTop = s.topY ?? (s.baseY || 0) + s.height;
    const sBase = s.baseY || 0;
    if (s.standable && Math.abs(f.pos.x - s.x) < s.halfX + 0.85 && Math.abs(f.pos.z - s.z) < s.halfZ + 0.85) {
      if (prevY >= sTop - 0.85 && f.pos.y <= sTop && f.vel.y <= 0) {
        f.pos.y = sTop;
        f.vel.y = 0;
        f.grounded = true;
        continue;
      }
    }
    if (f.pos.y > sTop - 0.7 || f.pos.y + 2.8 < sBase) continue;
    const dx = f.pos.x - s.x;
    const dz = f.pos.z - s.z;
    const limX = s.halfX + mechR;
    const limZ = s.halfZ + mechR;
    if (Math.abs(dx) < limX && Math.abs(dz) < limZ) {
      if (limX - Math.abs(dx) < limZ - Math.abs(dz)) f.pos.x = s.x + Math.sign(dx || 1) * limX;
      else f.pos.z = s.z + Math.sign(dz || 1) * limZ;
    }
  }

  // Topology-Aware Floor & Abyss Drop-Off Recovery (Skyway Overpass Ring-Out!)
  if (arena.cfg.abyssDrop) {
    const onDeck = Math.abs(f.pos.x) <= arena.cfg.halfX + 0.5 && Math.abs(f.pos.z) <= arena.cfg.halfZ;
    if (onDeck && prevY >= -0.6 && f.pos.y <= 0 && f.vel.y <= 0) {
      f.pos.y = 0; f.vel.y = 0; f.grounded = true;
    } else if (f.pos.y < -14) {
      // Fell off the Skyway Overpass -> Emergency Thruster Recovery Burn (-650 AP + Sky Launch back onto highway!)
      f.pos.x = Math.sign(f.pos.x) * (arena.cfg.halfX - 6);
      f.pos.y = 6;
      f.vel.set(-Math.sign(f.pos.x) * 18, 28, 0);
      f.en = Math.max(0, f.en - 35);
      vfx.spawnExplosion(f.pos.clone(), 1.4, 0xff5a36);
      audio.playJumpPad();
      applyDamage(f, null, 650, 22, f.pos.clone(), false);
      spawnPopup(f.pos.clone().add(new THREE.Vector3(0, 3, 0)), 'ABYSS RECOVERY -650!', '#ff5a36', true);
    }
  } else if (f.pos.y <= 0) {
    f.pos.y = 0; f.vel.y = 0; f.grounded = true;
  }

  // Topology-Aware Arena Boundary (Rectangular vs Cylindrical Reactor Shaft!)
  if (arena.cfg.topology === 'cylinder') {
    const maxR = arena.cfg.radius - 2.6;
    const r = Math.hypot(f.pos.x, f.pos.z);
    if (r > maxR) {
      f.pos.x = (f.pos.x / r) * maxR;
      f.pos.z = (f.pos.z / r) * maxR;
    }
  } else {
    const bx = arena.cfg.abyssDrop ? arena.cfg.halfX + 18 : arena.cfg.halfX - 2.4;
    const bz = arena.cfg.halfZ - 2.4;
    f.pos.x = Math.max(-bx, Math.min(bx, f.pos.x));
    f.pos.z = Math.max(-bz, Math.min(bz, f.pos.z));
  }

  for (const pad of arena.jumpPads) {
    if (Math.abs(f.pos.y - pad.y) < 1.5 && Math.hypot(f.pos.x - pad.x, f.pos.z - pad.z) < pad.radius) {
      f.vel.y = pad.power;
      f.grounded = false;
      audio.playJumpPad();
      vfx.spawnShockwave(new THREE.Vector3(pad.x, pad.y + 0.35, pad.z), arena.cfg.padColor, 6.5, 0.4);
    }
  }

  // Stage 4 Horizontal Slingshot Boost Strips!
  for (const st of arena.boostStrips) {
    if (Math.abs(f.pos.y - (st.y || 0)) < 1.8 && Math.abs(f.pos.x - st.x) < st.halfX && Math.abs(f.pos.z - st.z) < st.halfZ) {
      f.vel.x = st.dirX * st.power;
      f.vel.z = st.dirZ * st.power;
      if (f.boostTimer <= 0) {
        f.boostTimer = 0.22;
        f.boostDir.set(st.dirX, 0, st.dirZ);
        audio.playBoost();
        vfx.spawnBoostBurst(f.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), f.boostDir, 0x38e8ff);
      }
    }
  }

  // Stage 3 Glowing Molten Lava Thermal Trenches (Thermal Updraft Launch + Minor Burn!)
  for (const hz of arena.hazardZones) {
    if (f.pos.y < 0.7 && f.pos.x > hz.minX && f.pos.x < hz.maxX && f.pos.z > hz.minZ && f.pos.z < hz.maxZ && f.hazardCd <= 0) {
      f.hazardCd = 0.85;
      f.vel.y = hz.launchY;
      f.grounded = false;
      vfx.spawnExplosion(f.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 1.35, 0xff5412);
      audio.playJumpPad();
      applyDamage(f, null, hz.dmg, 8, f.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), false);
      if (f.isPlayer) spawnPopup(f.pos.clone().add(new THREE.Vector3(0, 3.8, 0)), 'THERMAL UPDRAFT!', '#ff8b1f', false);
    }
  }

  // Keep mechs from overlapping
  const sep = f.pos.clone().sub(other.pos);
  const horizDist = Math.hypot(sep.x, sep.z);
  if (horizDist < 3.4 && Math.abs(sep.y) < 3.5 && horizDist > 0.01) {
    const push = (3.4 - horizDist) * 0.5;
    f.pos.x += (sep.x / horizDist) * push;
    f.pos.z += (sep.z / horizDist) * push;
  }

  // --- ARTICULATED ANIMATIONS & VISUAL SHIELD ---
  f.model.root.rotation.y = f.yaw;
  const localVel = f.vel.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -f.yaw);
  const targetRoll = THREE.MathUtils.clamp(-localVel.x * 0.011, -0.36, 0.36);
  const targetPitch = THREE.MathUtils.clamp(localVel.z * 0.008, -0.28, 0.28);
  f.model.bodyPivot.rotation.z += (targetRoll - f.model.bodyPivot.rotation.z) * Math.min(1, dt * 12);
  f.model.bodyPivot.rotation.x += (targetPitch - f.model.bodyPivot.rotation.x) * Math.min(1, dt * 12);

  if (f.staggeredTimer > 0) {
    f.model.torsoGroup.rotation.z = Math.sin(f.animTime * 26) * 0.16;
    f.model.torsoGroup.rotation.x = 0.22;
  } else {
    f.model.torsoGroup.rotation.z *= 0.85;
    f.model.torsoGroup.rotation.x *= 0.85;
  }

  const speedHoriz = Math.hypot(f.vel.x, f.vel.z);

  // Hard-landing shockwave & dust slam!
  if (f.grounded && !f.wasGrounded && prevY > f.pos.y + 0.15) {
    vfx.spawnShockwave(f.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xe8dcc8, 4.4, 0.26);
    vfx.spawnSmoke(f.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 1.35, 0xe8dcc8, 0.55, false);
    if (f.isPlayer) game.shake = Math.max(game.shake, 0.28);
  }
  f.wasGrounded = f.grounded;

  // Dramatic continuous jet-ribbon & Overdrive lightning trails while moving fast!
  f.moveTrailTimer -= dt;
  if (speedHoriz > 12 && f.moveTrailTimer <= 0) {
    f.moveTrailTimer = 0.045;
    const trailCol = f.overdriveTimer > 0 ? 0xfde047 : (f.isPlayer ? 0x38e8ff : 0xff5a36);
    const back = new THREE.Vector3(0, 1.45, 1.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw).add(f.pos);
    vfx.spawnMoveTrail(back, trailCol, f.grounded);
  }
  if (f.model.isCobalt) {
    const stride = f.grounded && speedHoriz > 3 ? Math.sin(f.animTime * 15) * 0.38 : 0;
    f.model.leftLeg.rotation.x = f.grounded ? stride : -0.35;
    f.model.rightLeg.rotation.x = f.grounded ? -stride : 0.25;
  }

  const boostFactor = f.boostTimer > 0 || f.bunkerLungeTimer > 0 ? 4.4 : (!f.grounded ? 2.7 : (speedHoriz > 5 ? 1.65 : 0.65));
  f.model.boosterFlames.forEach((fl) => {
    const flicker = 0.85 + Math.random() * 0.35;
    fl.scale.set(0.95 + boostFactor * 0.24, boostFactor * flicker, 0.95 + boostFactor * 0.24);
  });

  f.model.bunkerSpike.position.z = f.bunkerLungeTimer > 0 ? -1.85 : -1.05;
  f.model.railGroup.position.z = 0.22 + f.railRecoil * 1.1;

  // Vivid Pulse Shield visual (golden bright during Perfect-Parry window, cyan while guarding!)
  if (f.guardActive && f.staggeredTimer <= 0) {
    f.model.shieldMat.color.setHex(f.parryWindow > 0 ? 0xfde047 : 0x38e8ff);
    f.model.shieldMat.opacity = f.parryWindow > 0 ? 0.95 : 0.62;
    f.model.shieldMesh.scale.setScalar(f.parryWindow > 0 ? 1.12 : 1.0);
  } else {
    f.model.shieldMat.color.setHex(f.isPlayer ? 0x38e8ff : 0xff453a);
    f.model.shieldMat.opacity = f.staggeredTimer > 0 ? 0 : Math.max(0, f.shieldFlash * 2.4);
    f.model.shieldMesh.scale.setScalar(1.0);
  }
  f.model.shieldMesh.rotation.y += dt * (f.guardActive ? 4.2 : 1.8);

  if (f.gatlingFlashTimer > 0) {
    f.gatlingFlashTimer -= dt;
    f.model.gatlingFlash.visible = true;
  } else {
    f.model.gatlingFlash.visible = false;
  }
}

// --- HIGH-SPEED TACTICAL AI BRAIN (Telegraphs Hyper-Rail + Hunts Power Cores!) ---
function updateRivalAI(dt) {
  const ai = rival;
  const preset = AI_PRESETS[TUNING.aiLevel];
  if (ai.staggeredTimer > 0) {
    telegraphMesh.visible = false;
    warningBanner.classList.remove('show');
    updateFighterPhysics(ai, player, dt, new THREE.Vector3(), false, false, false);
    return;
  }

  // Telegraphed Hyper-Rail Charge! Gives the player a crisp 0.82s window to Parry [H], Duck Behind Cover, or Just-Dodge [Shift]!
  if (ai.railChargeTimer > 0) {
    ai.railChargeTimer -= dt;
    const start = getWorldPos(ai.model.railMuzzle);
    // Tracks player smoothly for first 0.55s, then locks position right before firing so dodging works cleanly!
    if (ai.railChargeTimer > 0.24) {
      ai.railTargetLockPos.copy(player.pos).add(new THREE.Vector3(0, 1.75, 0));
    }
    const dir = ai.railTargetLockPos.clone().sub(start);
    const len = Math.max(1, dir.length());
    telegraphMesh.visible = true;
    telegraphMesh.position.copy(start).addScaledVector(dir, 0.5);
    telegraphMesh.scale.set(1, len, 1);
    telegraphMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    telegraphMat.opacity = 0.45 + 0.5 * Math.abs(Math.sin(ai.animTime * 28));
    warningBanner.classList.add('show');

    if (ai.railChargeTimer <= 0) {
      telegraphMesh.visible = false;
      warningBanner.classList.remove('show');
      fireRailCannon(ai, player, ai.railTargetLockPos);
    }
  } else {
    telegraphMesh.visible = false;
    warningBanner.classList.remove('show');
  }

  ai.aiStrafeTimer -= dt;
  if (ai.aiStrafeTimer <= 0) {
    ai.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
    ai.aiStrafeTimer = 0.85 + Math.random() * 1.3;
  }
  if (ai.aiFlyTimer > 0) ai.aiFlyTimer -= dt;

  // Contest the Power Core if active and close!
  let moveWorld;
  const toPlayer = player.pos.clone().sub(ai.pos);
  const dist = Math.hypot(toPlayer.x, toPlayer.z);
  const fwd = new THREE.Vector3(toPlayer.x, 0, toPlayer.z).normalize();
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);

  if (powerCore.active && ai.pos.distanceTo(powerCore.pos) < 62) {
    moveWorld = powerCore.pos.clone().sub(ai.pos).setY(0).normalize();
  } else {
    const desiredFwd = player.staggeredTimer > 0 ? 1.0 : (dist > 78 ? 0.8 : (dist < 22 ? -0.55 : 0.14));
    moveWorld = new THREE.Vector3()
      .addScaledVector(fwd, desiredFwd)
      .addScaledVector(right, ai.aiStrafeDir * 0.95)
      .normalize();
  }

  const persona = AI_PERSONAS[PERSONA_KEYS[currentPersonaIdx]];
  // Rival AI actually uses Pulse Parry [H] on incoming missiles/rails depending on evolved persona!
  let aiGuard = false;
  if (ai.en > 25 && ai.guardCd <= 0 && (player.railRecoil > 0.1 || missiles.some((m) => m.owner.isPlayer && m.pos.distanceTo(ai.pos) < 16))) {
    if (Math.random() < persona.parryChance * 0.22) {
      ai.parryWindow = 0.24;
      aiGuard = true;
    }
  }

  ai.aiThinkTimer -= dt;
  let wantJump = false;
  if (ai.aiThinkTimer <= 0) {
    ai.aiThinkTimer = 0.34 / preset.aggro;
    if (ai.en > 42 && Math.random() < preset.dodgeChance * 0.45) {
      triggerQuickBoost(ai, right.clone().multiplyScalar(ai.aiStrafeDir));
    }
    if ((player.pos.y > ai.pos.y + 4 || (powerCore.active && powerCore.pos.y > ai.pos.y + 4) || Math.random() < persona.airBias * 0.34) && ai.en > 45 && arena.cfg.ceilingY > 18) {
      wantJump = true;
      ai.aiFlyTimer = 0.9 + Math.random() * 0.7;
    }
    if (ai.missileCd <= 0 && dist > 16 && Math.random() < 0.48 * preset.fireRate) {
      queueMissileSalvo(ai, player);
    }
    const wantAntiAir = !player.grounded && player.pos.y > 5;
    if (ai.railCd <= 0 && ai.railChargeTimer <= 0 && dist > 18 && (wantAntiAir || !persona.holdBurst || player.stagger > 65 || Math.random() < 0.25) && Math.random() < 0.42 * preset.fireRate) {
      ai.railChargeTimer = 0.85;
      ai.railTargetLockPos.copy(player.pos).add(new THREE.Vector3(0, 1.75, 0));
      audio.playWarningBeep();
    }
    if ((player.staggeredTimer > 0 || player.guardActive || Math.random() < persona.bunkerAggro * 0.32) && dist < 32 && ai.bunkerCd <= 0) {
      triggerPileBunker(ai, player);
    }
  }

  ai.gatlingFireTimer -= dt;
  if (ai.gatlingFireTimer <= 0 && ai.gatlingReload <= 0 && ai.railChargeTimer <= 0 && dist < 165) {
    ai.gatlingFireTimer = 0.125 / preset.fireRate;
    ai.gatlingAmmo--;
    ai.model.gatlingBarrels.rotation.z += 0.9;
    fireGatlingRound(ai, player);
    if (ai.gatlingAmmo <= 0) ai.gatlingReload = 1.5;
  }

  updateFighterPhysics(ai, player, dt, moveWorld, wantJump, ai.aiFlyTimer > 0 && ai.en > 25, aiGuard);
}

// --- ARENA POWER CORE SPAWNER & PICKUP ---
function updatePowerCore(dt, now) {
  if (!powerCore.active) {
    powerCore.respawnTimer -= dt;
    if (powerCore.respawnTimer <= 0) {
      // Topology-aware contested Overdrive Core spawn locations (2x scale)!
      const spots = arena.cfg.id === 'highway'
        ? [new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(0, 19.2, -56), new THREE.Vector3(0, 19.2, 56), new THREE.Vector3(0, 3.2, -98)]
        : arena.cfg.id === 'bunker'
          ? [new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(-82, 3.2, 0), new THREE.Vector3(82, 3.2, 0)]
          : arena.cfg.id === 'reactor'
            ? [new THREE.Vector3(48, 22, 0), new THREE.Vector3(-48, 22, 0), new THREE.Vector3(0, 36, 48), new THREE.Vector3(0, 3.2, -52)]
            : [new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(-90, 11.2, 0), new THREE.Vector3(90, 11.2, 0)];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      powerCore.pos.copy(pick);
      coreGroup.position.copy(pick);
      coreGroup.visible = true;
      powerCore.active = true;
      audio.playCorePickup();
      vfx.spawnShockwave(pick, 0xfde047, 8, 0.45);
      showCallout('OVERDRIVE CORE DROPPED!', '#fde047', 1.2);
    }
  } else {
    coreOct.rotation.y = now * 0.0025;
    coreCage.rotation.x = now * 0.0018;
    coreCage.rotation.z = -now * 0.002;
    coreGroup.position.y = powerCore.pos.y + Math.sin(now * 0.004) * 0.6;

    // Check pickup by either mech!
    [player, rival].forEach((f) => {
      if (!powerCore.active) return;
      if (f.pos.clone().add(new THREE.Vector3(0, 1.8, 0)).distanceTo(powerCore.pos) < 4.5) {
        powerCore.active = false;
        powerCore.respawnTimer = 15;
        coreGroup.visible = false;
        f.ap = Math.min(f.maxAp, f.ap + 1600);
        f.en = f.maxEn;
        f.overdriveTimer = 8.5;
        audio.playCorePickup();
        vfx.spawnParryBurst(powerCore.pos);
        if (f.isPlayer) {
          showCallout('OVERDRIVE! +1600 AP', '#fde047', 1.4);
        } else {
          spawnPopup(f.pos.clone().add(new THREE.Vector3(0, 4.5, 0)), 'RIVAL OVERDRIVE!', '#ff5a36', true);
        }
      }
    });
  }
}

// --- PROJECTILES UPDATE ---
function updateProjectiles(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.age += dt;
    b.pos.addScaledVector(b.vel, dt);
    const target = b.owner.isPlayer ? rival : player;
    const tCenter = target.pos.clone().add(new THREE.Vector3(0, 1.7, 0));

    let hit = false;
    if (b.pos.distanceTo(tCenter) < 2.35) {
      vfx.spawnExplosion(b.pos, 0.45, b.owner.isPlayer ? 0xffe066 : 0xff5a36);
      applyDamage(target, b.owner, b.dmg, b.stagger, b.pos, false);
      hit = true;
    }
    if (!hit) {
      for (const bl of arena.solidBlocks) {
        if (Math.abs(b.pos.x - bl.x) < bl.halfX && Math.abs(b.pos.z - bl.z) < bl.halfZ && b.pos.y < bl.height) {
          vfx.spawnSmoke(b.pos, 0.7, 0x94a3b8, 0.35);
          hit = true;
          break;
        }
      }
    }
    if (!hit) {
      for (const s of arena.structures) {
        if (s.state !== 'alive') continue;
        const sTop = s.topY ?? (s.baseY || 0) + s.height;
        const sBase = s.baseY || 0;
        if (Math.abs(b.pos.x - s.x) < s.halfX && Math.abs(b.pos.z - s.z) < s.halfZ && b.pos.y >= sBase && b.pos.y < sTop) {
          damageStructure(s, 20, b.pos, b.vel, b.owner);
          hit = true;
          break;
        }
      }
    }
    const maxB = Math.max(arena.cfg.halfX || 88, arena.cfg.halfZ || 88) + 12;
    if (hit || b.age >= b.life || (!arena.cfg.abyssDrop && b.pos.y < 0.1) || Math.abs(b.pos.x) > maxB || Math.abs(b.pos.z) > maxB) {
      if (!hit && b.pos.y < 0.1) vfx.spawnSmoke(b.pos, 0.7, 0xd6c7ae, 0.35);
      scene.remove(b.mesh);
      b.mesh.material.dispose();
      bullets.splice(i, 1);
    }
  }

  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.age += dt;

    const tCenter = m.target.pos.clone().add(new THREE.Vector3(0, 1.7, 0));
    if (m.age > 0.18) {
      const desired = tCenter.clone().sub(m.pos).normalize().multiplyScalar(62 * TUNING.speedMult);
      const turnRate = m.age < 1.5 ? 5.8 : 2.6;
      m.vel.lerp(desired, Math.min(1, turnRate * dt));
    }
    m.pos.addScaledVector(m.vel, dt);
    m.mesh.lookAt(m.pos.clone().add(m.vel));

    // THICK VOLUMETRIC FOG-OF-WAR MISSILE SMOKE CURTAINS (~20% lighter for crisp readability!)
    m.smokeTimer -= dt;
    if (m.smokeTimer <= 0) {
      m.smokeTimer = 0.032;
      vfx.spawnMissileSmoke(m.pos, m.owner.isPlayer);
    }

    let boom = false;
    if (m.pos.distanceTo(tCenter) < 2.8) {
      vfx.spawnExplosion(m.pos, 1.25, m.owner.isPlayer ? 0xff8b1f : 0xff453a);
      audio.playExplosion(0.58);
      applyDamage(m.target, m.owner, m.dmg, m.stagger, m.pos, true);
      boom = true;
    }
    if (!boom) {
      for (const bl of arena.solidBlocks) {
        if (Math.abs(m.pos.x - bl.x) < bl.halfX + 0.25 && Math.abs(m.pos.z - bl.z) < bl.halfZ + 0.25 && m.pos.y < bl.height) {
          vfx.spawnExplosion(m.pos, 0.9, 0xff8b1f);
          audio.playExplosion(0.45);
          boom = true;
          break;
        }
      }
    }
    if (!boom) {
      for (const s of arena.structures) {
        if (s.state !== 'alive') continue;
        const sTop = s.topY ?? (s.baseY || 0) + s.height;
        const sBase = s.baseY || 0;
        if (Math.abs(m.pos.x - s.x) < s.halfX + 0.35 && Math.abs(m.pos.z - s.z) < s.halfZ + 0.35 && m.pos.y >= sBase && m.pos.y < sTop) {
          damageStructure(s, 75, m.pos, m.vel, m.owner);
          vfx.spawnExplosion(m.pos, 1.05, 0xff8b1f);
          audio.playExplosion(0.5);
          boom = true;
          break;
        }
      }
    }
    const maxM = Math.max(arena.cfg.halfX || 88, arena.cfg.halfZ || 88) + 14;
    if (boom || m.age >= m.life || (!arena.cfg.abyssDrop && m.pos.y < 0.2) || Math.abs(m.pos.x) > maxM || Math.abs(m.pos.z) > maxM) {
      if (!boom) vfx.spawnExplosion(m.pos, 0.85, 0xff8b1f);
      scene.remove(m.mesh);
      m.mesh.material.dispose();
      missiles.splice(i, 1);
    }
  }
}

// --- DYNAMIC 3D CHASE CAMERA ---
function updateChaseCamera(dt) {
  const toRival = rival.pos.clone().sub(player.pos);
  const horizDir = new THREE.Vector3(toRival.x, 0, toRival.z);
  if (horizDir.lengthSq() < 0.01) horizDir.set(0, 0, -1);
  horizDir.normalize();
  const right = new THREE.Vector3(-horizDir.z, 0, horizDir.x);

  const desiredCam = player.pos.clone()
    .addScaledVector(horizDir, -TUNING.camDist)
    .addScaledVector(right, -2.5)
    .add(new THREE.Vector3(0, TUNING.camHeight + Math.max(0, (player.pos.y - rival.pos.y) * 0.14), 0));

  // Clamp camera inside ceiling on Subterranean Bunker so camera NEVER clips through the roof!
  const camMaxY = (arena.cfg.ceilingY || 48) - 1.2;
  if (arena.cfg.topology !== 'cylinder') {
    desiredCam.x = Math.max(-arena.cfg.halfX - 6, Math.min(arena.cfg.halfX + 6, desiredCam.x));
    desiredCam.z = Math.max(-arena.cfg.halfZ + 1.5, Math.min(arena.cfg.halfZ - 1.5, desiredCam.z));
  }
  desiredCam.y = Math.max(2.4, Math.min(camMaxY, desiredCam.y));

  const desiredLook = new THREE.Vector3()
    .lerpVectors(player.pos, rival.pos, 0.62)
    .add(new THREE.Vector3(0, 2.1, 0));

  game.camPos.lerp(desiredCam, Math.min(1, dt * 11));
  game.camLook.lerp(desiredLook, Math.min(1, dt * 13));

  const targetFov = (player.boostTimer > 0 || player.bunkerLungeTimer > 0) ? 78 : (!player.grounded ? 65 : 60);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 13);
  camera.updateProjectionMatrix();

  const pSpeed = Math.hypot(player.vel.x, player.vel.z);
  speedLinesEl.style.opacity = (player.boostTimer > 0 || player.bunkerLungeTimer > 0) ? '0.92' : (pSpeed > 26 ? '0.28' : '0');

  camera.position.copy(game.camPos);
  if (game.shake > 0) {
    camera.position.x += (Math.random() - 0.5) * game.shake * 1.2;
    camera.position.y += (Math.random() - 0.5) * game.shake * 1.2;
    game.shake = Math.max(0, game.shake - dt * 3.8);
  }
  camera.lookAt(game.camLook);
}

// --- HUD & RADAR UPDATE ---
function updateHUD(dt) {
  playerApText.textContent = `${Math.ceil(player.ap).toLocaleString()} / ${player.maxAp.toLocaleString()}`;
  playerApBar.style.width = `${(player.ap / player.maxAp) * 100}%`;
  playerEnBar.style.width = `${(player.en / player.maxEn) * 100}%`;
  playerStaggerBar.style.width = `${(player.stagger / player.maxStagger) * 100}%`;
  if (altBadge) altBadge.textContent = `ALT ${Math.round(player.pos.y * 2)}m`;
  if (overdriveBadge) {
    overdriveBadge.style.display = player.overdriveTimer > 0 ? 'inline-block' : 'none';
    if (player.overdriveTimer > 0) overdriveBadge.textContent = `OVERDRIVE ${player.overdriveTimer.toFixed(1)}s`;
  }
  timerBadge.textContent = `${Math.ceil(game.roundTimer)}`.padStart(2, '0');

  const setSlot = (slot, readyFrac, active) => {
    slot.fill.style.width = `${Math.max(0, Math.min(100, readyFrac * 100))}%`;
    slot.box.classList.toggle('ready', readyFrac >= 0.99);
    slot.box.classList.toggle('active', active);
  };
  setSlot(slotEls.guard, player.guardCd > 0 ? 0 : player.en / player.maxEn, player.guardActive);
  setSlot(slotEls.lArm, 1 - player.bunkerCd / player.bunkerMaxCd, player.bunkerLungeTimer > 0);
  const gatFrac = player.gatlingReload > 0 ? 1 - player.gatlingReload / 1.3 : player.gatlingAmmo / player.gatlingMaxAmmo;
  setSlot(slotEls.rArm, gatFrac, input.fireGatling && player.gatlingReload <= 0);
  setSlot(slotEls.lBack, 1 - player.missileCd / player.missileMaxCd, player.missileQueue.length > 0);
  setSlot(slotEls.rBack, 1 - player.railCd / player.railMaxCd, player.railRecoil > 0.05);

  // Sync live cooldown dimming onto iPhone/iPad touch buttons!
  const setTBtn = (el, ready) => { if (el) el.classList.toggle('cooling', !ready); };
  setTBtn(touchBtnEls.bunker, player.bunkerCd <= 0);
  setTBtn(touchBtnEls.missiles, player.missileCd <= 0);
  setTBtn(touchBtnEls.rail, player.railCd <= 0);
  setTBtn(touchBtnEls.guard, player.guardCd <= 0 && player.en > 10);

  const target3D = rival.pos.clone().add(new THREE.Vector3(0, 1.85, 0)).project(camera);
  if (target3D.z < 1) {
    reticleEl.style.display = 'block';
    const rx = Math.max(90, Math.min(window.innerWidth - 90, (target3D.x * 0.5 + 0.5) * window.innerWidth));
    const ry = Math.max(90, Math.min(window.innerHeight - 110, (-target3D.y * 0.5 + 0.5) * window.innerHeight));
    reticleEl.style.transform = `translate(${rx}px, ${ry}px)`;
  } else {
    reticleEl.style.display = 'none';
  }

  enemyApFill.style.width = `${(rival.ap / rival.maxAp) * 100}%`;
  enemyStaggerFill.style.width = `${(rival.stagger / rival.maxStagger) * 100}%`;
  if (rival.staggeredTimer > 0) {
    enemyStatusText.textContent = 'STAGGERED — DIRECT HIT!';
    enemyStatusText.style.color = '#fde047';
  } else if (rival.railChargeTimer > 0) {
    enemyStatusText.textContent = 'CHARGING RAIL — PARRY [H]!';
    enemyStatusText.style.color = '#ff453a';
  } else {
    enemyStatusText.textContent = 'ACS STAGGER';
    enemyStatusText.style.color = '#fb923c';
  }

  const arcLen = 132;
  retEnArc.style.strokeDashoffset = `${arcLen * (1 - player.en / player.maxEn)}`;
  retApArc.style.strokeDashoffset = `${arcLen * (1 - player.ap / player.maxAp)}`;

  if (game.calloutTimer > 0) {
    game.calloutTimer -= dt;
    calloutBanner.classList.add('show');
  } else {
    calloutBanner.classList.remove('show');
  }

  // Circular AC Radar Minimap (critical when fighting through thick missile smoke!)
  const rw = radarCanvas.width, rh = radarCanvas.height;
  const cx = rw / 2, cy = rh / 2, rad = rw * 0.45;
  radarCtx.clearRect(0, 0, rw, rh);
  radarCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  radarCtx.beginPath(); radarCtx.arc(cx, cy, rad, 0, Math.PI * 2); radarCtx.fill();
  radarCtx.strokeStyle = 'rgba(56, 232, 255, 0.5)';
  radarCtx.lineWidth = 1.5;
  radarCtx.stroke();
  radarCtx.beginPath(); radarCtx.arc(cx, cy, rad * 0.5, 0, Math.PI * 2); radarCtx.stroke();

  const radarRange = Math.max(arena.cfg.halfX || ARENA_HALF, arena.cfg.halfZ || ARENA_HALF);
  const scale = rad / radarRange;
  const cos = Math.cos(-player.yaw), sin = Math.sin(-player.yaw);
  // Permanent corridor bulkheads on radar
  radarCtx.fillStyle = 'rgba(100, 116, 139, 0.72)';
  for (const b of arena.solidBlocks) {
    const dx = (b.x - player.pos.x) * scale, dz = (b.z - player.pos.z) * scale;
    const rx = dx * cos + dz * sin, ry = -dx * sin + dz * cos;
    if (Math.hypot(rx, ry) < rad - 4) {
      radarCtx.fillRect(cx + rx - 3, cy + ry - 3, 6, 6);
    }
  }
  for (const s of arena.structures) {
    if (s.state !== 'alive') continue;
    const dx = (s.x - player.pos.x) * scale, dz = (s.z - player.pos.z) * scale;
    const rx = dx * cos + dz * sin, ry = -dx * sin + dz * cos;
    if (Math.hypot(rx, ry) < rad - 4) {
      radarCtx.fillStyle = s.standable ? 'rgba(250, 204, 21, 0.55)' : 'rgba(203, 213, 225, 0.4)';
      const sz = s.standable ? 4.5 : 3;
      radarCtx.fillRect(cx + rx - sz / 2, cy + ry - sz / 2, sz, sz);
    }
  }
  if (powerCore.active) {
    const cdx = (powerCore.pos.x - player.pos.x) * scale, cdz = (powerCore.pos.z - player.pos.z) * scale;
    const crx = cdx * cos + cdz * sin, cry = -cdx * sin + cdz * cos;
    if (Math.hypot(crx, cry) < rad - 5) {
      radarCtx.fillStyle = '#fde047';
      radarCtx.beginPath(); radarCtx.arc(cx + crx, cy + cry, 4, 0, Math.PI * 2); radarCtx.fill();
    }
  }
  const rdx = (rival.pos.x - player.pos.x) * scale, rdz = (rival.pos.z - player.pos.z) * scale;
  const erx = rdx * cos + rdz * sin, ery = -rdx * sin + rdz * cos;
  const cl = Math.min(rad - 6, Math.hypot(erx, ery));
  const ang = Math.atan2(ery, erx);
  radarCtx.fillStyle = '#ff453a';
  radarCtx.beginPath(); radarCtx.arc(cx + Math.cos(ang) * cl, cy + Math.sin(ang) * cl, 4.5, 0, Math.PI * 2); radarCtx.fill();

  radarCtx.fillStyle = '#38e8ff';
  radarCtx.beginPath();
  radarCtx.moveTo(cx, cy - 6); radarCtx.lineTo(cx + 4.5, cy + 5); radarCtx.lineTo(cx - 4.5, cy + 5);
  radarCtx.closePath(); radarCtx.fill();
}

// --- MAIN LOOP ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  arena.jumpPads.forEach((pad) => {
    const s = 0.85 + 0.25 * Math.sin(now * 0.006);
    pad.ring.scale.setScalar(s);
  });

  // Poll Nintendo Switch / Xbox / PS Bluetooth Gamepad every frame!
  const gp = gamepad.poll();
  if (gp) {
    if (gp.wantNextStage) {
      audio.unlock();
      loadStage(currentStageIndex + 1);
      if (game.state === 'playing') startRound(false, false);
    }
    if (game.state !== 'playing' && (gp.wantStart || gp.wantBoost || gp.wantJump)) {
      audio.unlock();
      advanceFromModal();
    }
  }

  if (game.state === 'menu') {
    const a = now * 0.00028;
    camera.position.set(Math.sin(a) * 95, 36, Math.cos(a) * 95);
    camera.lookAt(0, 10, 0);
    renderer.render(scene, camera);
    return;
  }

  if (game.hitStop > 0) {
    game.hitStop -= rawDt;
    vfx.update(rawDt * 0.15);
    updateChaseCamera(rawDt * 0.25);
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;

  if (game.state === 'playing') {
    game.roundTimer = Math.max(0, game.roundTimer - dt);
    if (game.roundTimer <= 0) endRound(player.ap >= rival.ap);

    let ix = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    let iy = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    if (Math.abs(touchMoveX) > 0.08 || Math.abs(touchMoveY) > 0.08) { ix = touchMoveX; iy = touchMoveY; }
    if (gp && (Math.abs(gp.moveX) > 0.05 || Math.abs(gp.moveY) > 0.05)) { ix = gp.moveX; iy = gp.moveY; }

    // Merge Gamepad trigger/button actions cleanly with Keyboard + Touch
    if (gp) {
      if (gp.wantBoost) input.wantBoost = true;
      if (gp.wantJump) input.wantJump = true;
      if (gp.wantBunker) input.wantBunker = true;
      if (gp.wantMissiles) input.wantMissiles = true;
      if (gp.wantRail) input.wantRail = true;
      if (gp.justGuard && player.guardCd <= 0 && player.staggeredTimer <= 0) {
        audio.unlock();
        player.parryWindow = 0.28;
        audio.playParry(false);
      }
    }
    const activeFireGatling = input.fireGatling || (gp && gp.fireGatling);
    const activeHoldJump = input.holdJump || (gp && gp.holdJump);
    const activeHoldGuard = input.holdGuard || (gp && gp.holdGuard);

    const fwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
    const moveWorld = new THREE.Vector3().addScaledVector(fwd, iy).addScaledVector(right, ix);
    if (moveWorld.lengthSq() > 1) moveWorld.normalize();

    if (input.wantBoost) { triggerQuickBoost(player, moveWorld); input.wantBoost = false; }
    if (input.wantBunker) { triggerPileBunker(player, rival); input.wantBunker = false; }
    if (input.wantMissiles && player.missileCd <= 0 && player.staggeredTimer <= 0) queueMissileSalvo(player, rival);
    input.wantMissiles = false;
    if (input.wantRail && player.railCd <= 0 && player.staggeredTimer <= 0) fireRailCannon(player, rival);
    input.wantRail = false;

    player.gatlingFireTimer -= dt;
    if (activeFireGatling && !player.guardActive && player.staggeredTimer <= 0 && player.gatlingReload <= 0) {
      player.model.gatlingBarrels.rotation.z += dt * 36;
      if (player.gatlingFireTimer <= 0) {
        player.gatlingFireTimer = player.overdriveTimer > 0 ? 0.044 : 0.058;
        player.gatlingAmmo--;
        fireGatlingRound(player, rival);
        if (player.gatlingAmmo <= 0) player.gatlingReload = 1.25;
      }
    }

    updateFighterPhysics(player, rival, dt, moveWorld, input.wantJump, activeHoldJump, activeHoldGuard);
    input.wantJump = false;

    updateRivalAI(dt);
    updateProjectiles(dt);
    updatePowerCore(dt, now);
  }

  // Collapsing structures deal CRUSH / BLAST damage to nearby mechs!
  arena.updateStructures(dt, vfx, (s) => {
    audio.playExplosion(1.05);
    game.shake = Math.max(game.shake, 0.9);
    const sPos = new THREE.Vector3(s.x, 3, s.z);
    [player, rival].forEach((f) => {
      if (Math.hypot(f.pos.x - s.x, f.pos.z - s.z) < 13 && f.pos.y < s.height + 3) {
        applyDamage(f, s.destroyedBy, 720, 48, f.pos.clone().add(new THREE.Vector3(0, 2, 0)), true);
        spawnPopup(sPos.clone().add(new THREE.Vector3(0, 4, 0)), 'STRUCTURE CRUSH!', '#fb923c', true);
      }
    });
  });

  vfx.update(dt);
  updateChaseCamera(dt);
  updateHUD(dt);
  renderer.render(scene, camera);
}

// --- UI BUTTONS & LIVE TUNING WIRING ---
document.getElementById('btn-start').addEventListener('click', () => startRound(true, false));
document.getElementById('btn-next-round').addEventListener('click', advanceFromModal);
document.getElementById('btn-next-stage').addEventListener('click', () => {
  loadStage(currentStageIndex + 1);
  if (game.state === 'playing') startRound(false, false);
});
document.getElementById('btn-mute').addEventListener('click', (e) => {
  audio.muted = !audio.muted;
  e.target.textContent = audio.muted ? 'SFX: OFF' : 'SFX: ON';
});
document.getElementById('btn-touch-toggle').addEventListener('click', () => {
  manualTouchOverride = true;
  setTouchVisible(touchLayer.classList.contains('hidden'));
});

const tuneDrawer = document.getElementById('tune-drawer');
document.getElementById('btn-tune').addEventListener('click', () => tuneDrawer.classList.toggle('hidden'));

function bindRange(id, valId, key, suffix = '') {
  const el = document.getElementById(id);
  const out = document.getElementById(valId);
  el.addEventListener('input', () => {
    TUNING[key] = Number(el.value);
    out.textContent = el.value + suffix;
  });
}
bindRange('rng-speed', 'val-speed', 'speedMult', '×');
bindRange('rng-missiles', 'val-missiles', 'missileCount', '');
bindRange('rng-cam', 'val-cam', 'camDist', '');
document.getElementById('sel-ai').addEventListener('change', (e) => { TUNING.aiLevel = e.target.value; });
stageSelect.addEventListener('change', (e) => {
  loadStage(Number(e.target.value));
  if (game.state === 'playing') startRound(false, false);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateScoreUI();
requestAnimationFrame(animate);
