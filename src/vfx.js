import * as THREE from '../vendor/three.module.min.js';

// MAXIMUM ANIME MECHA / SEGA VIRTUAL-ON VFX ENGINE:
// - Speed-boost holographic afterimage ghosts + sonic-boom cones + twin thruster ribbon puffs + ground sparks
// - Giant 4-layer Rail-Cannon hyper-beam with angled shock-discs, muzzle blast & lingering plasma embers
// - Thick Macross volumetric fog-of-war missile smoke curtains + glowing missile flares
// - Blazing fiery Pile Bunker spiral plasma lance + mega-impact starburst
// - Perfect Parry golden shock-dome + counter-lightning arc

const SMOKE_GEO = new THREE.IcosahedronGeometry(0.6, 1);
const SPARK_GEO = new THREE.BoxGeometry(0.24, 0.24, 1.15);
const DEBRIS_GEO = new THREE.DodecahedronGeometry(0.45, 0);
const RING_GEO = new THREE.TorusGeometry(1.0, 0.15, 8, 28);
const SHARD_GEO = new THREE.CircleGeometry(0.68, 6);
const SHELL_GEO = new THREE.CylinderGeometry(0.08, 0.08, 0.3, 6);
const LANCE_GEO = new THREE.ConeGeometry(1.55, 5.8, 10, 1, true);
LANCE_GEO.rotateX(-Math.PI / 2);
const SONIC_GEO = new THREE.ConeGeometry(2.4, 3.8, 14, 1, true);
SONIC_GEO.rotateX(Math.PI / 2);
const GHOST_BODY_GEO = new THREE.BoxGeometry(1.75, 2.55, 1.45);
const GHOST_HEAD_GEO = new THREE.BoxGeometry(1.15, 0.95, 1.1);
const EMBER_GEO = new THREE.OctahedronGeometry(0.26, 0);

export class VFXManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.beams = [];
    this.rings = [];
  }

  spawnSmoke(pos, scale = 1.0, color = 0xf4f6f9, life = 0.85, fogOfWar = false) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: fogOfWar ? 0.74 : 0.82,
    });
    const m = new THREE.Mesh(SMOKE_GEO, mat);
    m.position.copy(pos);
    const jitter = fogOfWar ? 0.7 : 0.28;
    m.position.x += (Math.random() - 0.5) * jitter;
    m.position.y += (Math.random() - 0.5) * jitter;
    m.position.z += (Math.random() - 0.5) * jitter;
    m.scale.setScalar(scale * (0.85 + Math.random() * 0.4));
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * (fogOfWar ? 2.5 : 1.5),
        (fogOfWar ? 0.85 : 1.1) + Math.random() * 1.1,
        (Math.random() - 0.5) * (fogOfWar ? 2.5 : 1.5)
      ),
      rot: new THREE.Vector3(Math.random() * 2.2, Math.random() * 2.2, 0),
      age: 0,
      life,
      grow: fogOfWar ? 0.92 : 1.65,
      maxScale: fogOfWar ? scale * 3.3 : scale * 2.8,
      gravity: 0,
      fade: true,
      baseOpacity: fogOfWar ? 0.74 : 0.82,
    });
  }

  // Thick Macross / Itano-Circus volumetric smoke curtain (tuned ~20% lighter for crisp combat visibility!)
  spawnMissileSmoke(pos, isPlayer = true) {
    this.spawnSmoke(pos, 1.35, isPlayer ? 0xf8fafc : 0xe2e8f0, 2.35 + Math.random() * 0.65, true);
    if (Math.random() < 0.45) {
      const off = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9));
      this.spawnSmoke(off, 1.68, isPlayer ? 0xe2e8f0 : 0xcbd5e1, 2.6 + Math.random() * 0.6, true);
    }
    // Bright hot fiery exhaust ember behind the rocket!
    this.spawnSmoke(pos, 0.85, isPlayer ? 0xffb74d : 0xff5a36, 0.22, false);
  }

  // Dramatic movement jet-trail orb + ground skid sparks!
  spawnMoveTrail(pos, color = 0x38e8ff, grounded = true) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
    const m = new THREE.Mesh(EMBER_GEO, mat);
    m.position.copy(pos);
    m.scale.setScalar(1.3);
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.6, (Math.random() - 0.5) * 1.2),
      rot: new THREE.Vector3(6, 6, 6),
      age: 0,
      life: 0.22,
      grow: -1.8,
      maxScale: 2,
      gravity: 0,
      fade: true,
      baseOpacity: 0.72,
    });
    if (grounded && Math.random() < 0.55) {
      const gp = pos.clone();
      gp.y = 0.22;
      this.spawnSmoke(gp, 0.8, 0xe8dcc8, 0.42, false);
    }
  }

  // Holographic Anime Speed-Boost Afterimage Ghost Silhouette!
  spawnAfterimage(pos, yaw, color = 0x38e8ff) {
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = yaw;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.58,
      wireframe: false,
    });
    const body = new THREE.Mesh(GHOST_BODY_GEO, mat);
    body.position.y = 1.45;
    const head = new THREE.Mesh(GHOST_HEAD_GEO, mat);
    head.position.y = 2.95;
    group.add(body, head);
    this.scene.add(group);
    this.particles.push({
      mesh: group,
      sharedMat: mat,
      vel: new THREE.Vector3(0, 0.4, 0),
      rot: new THREE.Vector3(),
      age: 0,
      life: 0.28,
      grow: 0.4,
      maxScale: 1.4,
      gravity: 0,
      fade: true,
      baseOpacity: 0.58,
    });
  }

  // Dramatic Quick-Boost Sonic-Boom Cone + Ground Spark Shower!
  spawnBoostBurst(pos, dir, color = 0x38e8ff) {
    // 1. Directional sonic-boom shock cone!
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(SONIC_GEO, mat);
    cone.position.copy(pos);
    cone.lookAt(pos.clone().add(dir));
    this.scene.add(cone);
    this.particles.push({
      mesh: cone,
      vel: dir.clone().multiplyScalar(-12),
      rot: new THREE.Vector3(0, 0, 8),
      age: 0,
      life: 0.26,
      grow: 2.8,
      maxScale: 3.4,
      gravity: 0,
      fade: true,
      baseOpacity: 0.82,
    });

    // 2. Twin ground shockwaves
    this.spawnShockwave(pos, color, 5.4, 0.28);
    this.spawnShockwave(pos, 0xffffff, 3.6, 0.18);

    // 3. Skid spark burst flying backward!
    for (let i = 0; i < 10; i++) {
      const sm = new THREE.Mesh(SPARK_GEO, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? color : 0xffe066 }));
      sm.position.copy(pos);
      const v = dir.clone().multiplyScalar(-(16 + Math.random() * 18));
      v.x += (Math.random() - 0.5) * 14;
      v.y += 4 + Math.random() * 10;
      v.z += (Math.random() - 0.5) * 14;
      sm.lookAt(pos.clone().add(v));
      this.scene.add(sm);
      this.particles.push({
        mesh: sm, vel: v, rot: new THREE.Vector3(), age: 0, life: 0.34, grow: -0.4, maxScale: 3, gravity: -22, fade: false, baseOpacity: 1,
      });
    }
  }

  spawnBoostDust(pos, dir, color = 0x38e8ff) {
    this.spawnSmoke(pos, 1.35, color, 0.38, false);
    const groundPos = pos.clone();
    groundPos.y = Math.max(0.3, pos.y - 0.9);
    this.spawnSmoke(groundPos, 1.55, 0xe8dcc8, 0.72, false);
    // Skid spark!
    if (Math.random() < 0.75) {
      const sm = new THREE.Mesh(SPARK_GEO, new THREE.MeshBasicMaterial({ color: 0xffe066 }));
      sm.position.copy(groundPos);
      const v = dir.clone().multiplyScalar(-16).add(new THREE.Vector3((Math.random() - 0.5) * 10, 5 + Math.random() * 7, (Math.random() - 0.5) * 10));
      sm.lookAt(groundPos.clone().add(v));
      this.scene.add(sm);
      this.particles.push({
        mesh: sm, vel: v, rot: new THREE.Vector3(), age: 0, life: 0.28, grow: -0.5, maxScale: 2, gravity: -24, fade: false, baseOpacity: 1,
      });
    }
  }

  spawnShellCasing(pos, rightDir) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const m = new THREE.Mesh(SHELL_GEO, mat);
    m.position.copy(pos);
    this.scene.add(m);
    const vel = rightDir.clone().multiplyScalar(6.5 + Math.random() * 4);
    vel.y = 5.5 + Math.random() * 3;
    this.particles.push({
      mesh: m, vel, rot: new THREE.Vector3(16, 20, 11), age: 0, life: 0.6, grow: 0, maxScale: 10, gravity: -24, fade: false, baseOpacity: 1,
    });
  }

  // Blazing fiery Pile Bunker plasma lance cone + trailing fire embers!
  spawnBunkerLance(pos, dir) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff7b1a,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(LANCE_GEO, mat);
    m.position.copy(pos);
    m.lookAt(pos.clone().add(dir));
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vel: dir.clone().multiplyScalar(18),
      rot: new THREE.Vector3(0, 0, 16),
      age: 0,
      life: 0.16,
      grow: 1.8,
      maxScale: 3.8,
      gravity: 0,
      fade: true,
      baseOpacity: 0.94,
    });
    // Fiery shock ring ripping around the lance!
    const rMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(RING_GEO, rMat);
    ring.position.copy(pos);
    ring.lookAt(pos.clone().add(dir));
    ring.scale.setScalar(0.6);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, age: 0, life: 0.22, maxScale: 3.4 });
  }

  spawnExplosion(pos, scale = 1.0, primaryColor = 0xff7b1a) {
    // 1. Blinding white-hot core flash
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    const core = new THREE.Mesh(SMOKE_GEO, coreMat);
    core.position.copy(pos);
    core.scale.setScalar(scale * 2.9);
    this.scene.add(core);
    this.particles.push({
      mesh: core, vel: new THREE.Vector3(), rot: new THREE.Vector3(),
      age: 0, life: 0.22, grow: 4.0, maxScale: scale * 7.5, gravity: 0, fade: true, baseOpacity: 1,
    });

    // 2. Cel-shaded fireball cluster
    const puffs = Math.min(16, Math.floor(8 * scale) + 5);
    for (let i = 0; i < puffs; i++) {
      const col = i % 3 === 0 ? primaryColor : (i % 3 === 1 ? 0xffe042 : 0xff5a1f);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.98 });
      const m = new THREE.Mesh(SMOKE_GEO, mat);
      m.position.copy(pos);
      m.scale.setScalar(scale * (1.15 + Math.random() * 1.0));
      this.scene.add(m);
      const speed = (7 + Math.random() * 15) * scale;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI;
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(theta) * Math.cos(phi) * speed, Math.abs(Math.sin(phi)) * speed + 3, Math.sin(theta) * Math.cos(phi) * speed),
        rot: new THREE.Vector3(4, 4, 4),
        age: 0, life: 0.42 + Math.random() * 0.25, grow: 1.5, maxScale: scale * 5.2, gravity: -4, fade: true, baseOpacity: 0.98,
      });
    }

    // 3. Lingering dark smoke crown
    for (let i = 0; i < 6; i++) {
      const sPos = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * scale * 1.8, 0.9, (Math.random() - 0.5) * scale * 1.8));
      this.spawnSmoke(sPos, scale * 1.9, 0x334155, 1.85, true);
    }

    // 4. High-speed glowing sparks
    const sparks = Math.min(24, Math.floor(13 * scale));
    for (let i = 0; i < sparks; i++) {
      const sm = new THREE.Mesh(SPARK_GEO, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfff59d : primaryColor }));
      sm.position.copy(pos);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 38 * scale, (Math.random() * 20 + 6) * scale, (Math.random() - 0.5) * 38 * scale);
      sm.lookAt(pos.clone().add(vel));
      this.scene.add(sm);
      this.particles.push({
        mesh: sm, vel, rot: new THREE.Vector3(), age: 0, life: 0.46 + Math.random() * 0.24, grow: -0.4, maxScale: 4, gravity: -28, fade: false, baseOpacity: 1,
      });
    }

    // 5. Triple expanding shockwave rings!
    this.spawnShockwave(pos, primaryColor, scale * 5.6, 0.38);
    this.spawnShockwave(pos, 0xfff8c5, scale * 3.8, 0.25);
  }

  spawnShockwave(pos, color = 0x38e8ff, maxScale = 5.0, life = 0.32) {
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.95, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(RING_GEO, mat);
    m.position.copy(pos);
    m.rotation.x = Math.PI / 2;
    m.scale.setScalar(0.35);
    this.scene.add(m);
    this.rings.push({ mesh: m, age: 0, life, maxScale });
  }

  spawnShieldShatter(pos, color = 0xff453a) {
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
      const m = new THREE.Mesh(SHARD_GEO, mat);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize();
      m.position.copy(pos).addScaledVector(dir, 2.0);
      m.lookAt(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m, vel: dir.multiplyScalar(15 + Math.random() * 15), rot: new THREE.Vector3(10, 12, 8),
        age: 0, life: 0.82, grow: -0.2, maxScale: 3, gravity: -16, fade: true, baseOpacity: 0.96,
      });
    }
    this.spawnShockwave(pos, color, 9.8, 0.48);
    this.spawnShockwave(pos, 0xffe066, 7.2, 0.32);
  }

  spawnParryBurst(pos) {
    this.spawnShockwave(pos, 0xfde047, 9.2, 0.38);
    this.spawnShockwave(pos, 0x38e8ff, 6.4, 0.26);
    this.spawnShockwave(pos, 0xffffff, 4.4, 0.16);
    for (let i = 0; i < 18; i++) {
      const sm = new THREE.Mesh(SPARK_GEO, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0x38e8ff }));
      sm.position.copy(pos);
      const a = (i / 18) * Math.PI * 2;
      const vel = new THREE.Vector3(Math.cos(a) * 32, 7 + Math.random() * 12, Math.sin(a) * 32);
      sm.lookAt(pos.clone().add(vel));
      this.scene.add(sm);
      this.particles.push({
        mesh: sm, vel, rot: new THREE.Vector3(), age: 0, life: 0.36, grow: -0.5, maxScale: 3, gravity: -12, fade: false, baseOpacity: 1,
      });
    }
  }

  spawnDebris(pos, count = 16) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshToonMaterial({ color: i % 3 === 0 ? 0xf59e0b : 0xbdb5a7 });
      const m = new THREE.Mesh(DEBRIS_GEO, mat);
      m.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 3.2, Math.random() * 5.2, (Math.random() - 0.5) * 3.2));
      m.scale.setScalar(0.85 + Math.random() * 1.35);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 25, 9 + Math.random() * 18, (Math.random() - 0.5) * 25),
        rot: new THREE.Vector3(8, 10, 6), age: 0, life: 1.25, grow: -0.35, maxScale: 4, gravity: -30, fade: false, baseOpacity: 1,
      });
    }
  }

  // MASSIVE ANIME HYPER-RAIL BEAM (4 Layers + Spinning Shock-Discs + Electric Embers + Muzzle Blast!)
  spawnRailBeam(start, end, color = 0x38e8ff) {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.5, dir.length());
    const unit = dir.clone().normalize();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);

    // 1. Huge outer glowing plasma halo
    const auraGeo = new THREE.CylinderGeometry(1.75, 1.75, len, 12, 1, true);
    const auraMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.position.copy(mid);
    aura.quaternion.copy(quat);

    // 2. Thick vivid electric sheath
    const outerGeo = new THREE.CylinderGeometry(0.92, 0.92, len, 10, 1, true);
    const outerMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    aura.add(outer);

    // 3. Blinding pure-white laser core
    const innerGeo = new THREE.CylinderGeometry(0.42, 0.42, len, 8);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    aura.add(inner);

    this.scene.add(aura);
    this.beams.push({ mesh: aura, auraMat, outerMat, innerMat, age: 0, life: 0.52 });

    // Muzzle mega-flash + sonic cone
    this.spawnExplosion(start, 1.05, color);
    this.spawnBoostBurst(start, unit.clone().negate(), color);

    // Angled shock-discs & crackling electric embers along the entire beam path!
    const steps = Math.min(9, Math.max(4, Math.floor(len / 11)));
    for (let i = 1; i <= steps; i++) {
      const p = new THREE.Vector3().lerpVectors(start, end, i / (steps + 1));
      const rMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : color, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(RING_GEO, rMat);
      ring.position.copy(p);
      ring.lookAt(end);
      ring.scale.setScalar(0.65);
      this.scene.add(ring);
      this.rings.push({ mesh: ring, age: 0, life: 0.42, maxScale: 4.8 });

      // Lingering glowing ionization cloud + drifting embers
      this.spawnSmoke(p, 1.45, color, 0.78, false);
      const em = new THREE.Mesh(EMBER_GEO, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
      em.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2));
      this.scene.add(em);
      this.particles.push({
        mesh: em, vel: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6),
        rot: new THREE.Vector3(8, 8, 8), age: 0, life: 0.75, grow: -0.6, maxScale: 2, gravity: 0, fade: true, baseOpacity: 0.95,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        if (p.sharedMat) p.sharedMat.dispose();
        else if (p.mesh.material) p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.2 && p.gravity < 0) {
        p.mesh.position.y = 0.2;
        p.vel.y *= -0.35;
        p.vel.x *= 0.7;
        p.vel.z *= 0.7;
      }
      p.mesh.rotation.x += p.rot.x * dt;
      p.mesh.rotation.y += p.rot.y * dt;
      p.mesh.rotation.z += p.rot.z * dt;
      if (p.grow !== 0) {
        const cur = p.mesh.scale.x;
        const next = Math.max(0.05, Math.min(p.maxScale || 8, cur * (1 + p.grow * dt)));
        p.mesh.scale.setScalar(next);
      }
      if (p.fade) {
        const fadeCurve = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55;
        const op = Math.max(0, fadeCurve * p.baseOpacity);
        if (p.sharedMat) p.sharedMat.opacity = op;
        else if (p.mesh.material) p.mesh.material.opacity = op;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const ease = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.35 + ease * r.maxScale);
      r.mesh.material.opacity = (1 - t) * 0.94;
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.scene.remove(b.mesh);
        b.mesh.traverse((child) => { if (child.geometry) child.geometry.dispose(); });
        b.auraMat.dispose(); b.outerMat.dispose(); b.innerMat.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      const t = b.age / b.life;
      b.auraMat.opacity = (1 - t) * 0.38;
      b.outerMat.opacity = (1 - t) * 0.92;
      b.innerMat.opacity = 1 - t;
      b.mesh.scale.set(1 + t * 1.15, 1, 1 + t * 1.15);
    }
  }

  clear() {
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.sharedMat) p.sharedMat.dispose();
      else if (p.mesh.material) p.mesh.material.dispose();
    });
    this.rings.forEach((r) => { this.scene.remove(r.mesh); r.mesh.material.dispose(); });
    this.beams.forEach((b) => {
      this.scene.remove(b.mesh);
      b.mesh.traverse((child) => { if (child.geometry) child.geometry.dispose(); });
      b.auraMat.dispose(); b.outerMat.dispose(); b.innerMat.dispose();
    });
    this.particles = [];
    this.rings = [];
    this.beams = [];
  }
}
