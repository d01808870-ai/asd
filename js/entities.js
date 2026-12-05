'use strict';
const Entities = (() => {
  let boydan = null;

  function skinMat(color) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02 });
  }

  function makeCharacter(cfg) {
    const g = new THREE.Group();
    const parts = {};
    const shirt = skinMat(cfg.shirt);
    const pants = skinMat(cfg.pants);
    const skin = skinMat(cfg.skin);
    const shoe = skinMat(cfg.shoes || 0x22242a);
    const hair = skinMat(cfg.hair || 0x3a2a1a);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), shirt);
    torso.position.y = 1.06;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.38), skin);
    head.position.y = 1.68;
    head.castShadow = true;
    g.add(head);

    const hairMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.42), hair);
    hairMesh.position.y = 1.86;
    g.add(hairMesh);
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.1), hair);
    fringe.position.set(0, 1.76, -0.19);
    g.add(fringe);

    const eyeW = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4 });
    const eyeB = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.4 });
    [-0.1, 0.1].forEach(ex => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.02), eyeW);
      e.position.set(ex, 1.7, 0.2);
      g.add(e);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.022), eyeB);
      p.position.set(ex, 1.7, 0.205);
      g.add(p);
    });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.02), skinMat(0x8a5040));
    mouth.position.set(0, 1.58, 0.2);
    g.add(mouth);

    function arm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.4, 1.4, 0);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.18), shirt);
      upper.position.y = -0.17;
      upper.castShadow = true;
      shoulder.add(upper);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.15), cfg.sleeves ? shirt : skin);
      fore.position.y = -0.48;
      fore.castShadow = true;
      shoulder.add(fore);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.14), skin);
      hand.position.y = -0.68;
      shoulder.add(hand);
      g.add(shoulder);
      return shoulder;
    }
    parts.armL = arm(-1);
    parts.armR = arm(1);

    function leg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.17, 0.7, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.22), pants);
      thigh.position.y = -0.18;
      thigh.castShadow = true;
      hip.add(thigh);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.2), pants);
      shin.position.y = -0.5;
      shin.castShadow = true;
      hip.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), shoe);
      foot.position.set(0, -0.68, 0.05);
      hip.add(foot);
      g.add(hip);
      return hip;
    }
    parts.legL = leg(-1);
    parts.legR = leg(1);

    const badgeMat = new THREE.MeshStandardMaterial({ color: cfg.badge || 0xffce54, roughness: 0.4, metalness: 0.6 });
    if (cfg.badge !== null) {
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), badgeMat);
      badge.rotation.x = Math.PI / 2;
      badge.position.set(0.18, 1.28, 0.19);
      g.add(badge);
    }
    if (cfg.cap) {
      const capM = skinMat(cfg.capColor || 0x2a3c5a);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.44), capM);
      cap.position.y = 1.95;
      g.add(cap);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.18), capM);
      visor.position.set(0, 1.92, 0.28);
      g.add(visor);
    }

    g.userData.parts = parts;
    return g;
  }

  function createNPC(kind, x, z) {
    let cfg;
    if (kind === 'guard') cfg = { shirt: 0x2e3a50, pants: 0x22283a, skin: 0xd9a985, badge: 0xffce54, cap: true, capColor: 0x1e2836, shoes: 0x181a20 };
    else if (kind === 'lesha') cfg = { shirt: 0x8a2f2f, pants: 0x333a44, skin: 0xdfb08c, badge: null, cap: false, hair: 0x2a2018, shoes: 0x33363c };
    else if (kind === 'vitalya') cfg = { shirt: 0x2f6a4f, pants: 0x2a2f38, skin: 0xd9a985, badge: null, cap: true, capColor: 0x44444a, shoes: 0x24262c };
    else cfg = { shirt: 0x6a4a9a, pants: 0x303642, skin: 0xe0b894, badge: null, cap: false, hair: 0x5a4028, shoes: 0x2c2e34 };

    const mesh = makeCharacter(cfg);
    mesh.position.set(x, 0, z);
    const data = {
      kind, mesh,
      home: new THREE.Vector3(x, 0, z),
      target: new THREE.Vector3(x, 0, z),
      angle: Math.random() * Math.PI * 2,
      speed: kind === 'guard' ? 1.3 : 1.1,
      waitT: Math.random() * 3 + 2,
      walkPhase: Math.random() * Math.PI * 2,
      name: kind === 'guard' ? 'Охранник' : kind === 'lesha' ? 'Лёха' : kind === 'vitalya' ? 'Витёк' : 'Стас',
      interactRadius: 2.6
    };
    return data;
  }

  function createPlayer(x, z) {
    const cfg = { shirt: 0x3a6ea5, pants: 0x3d4450, skin: 0xe8b48e, badge: null, cap: false, hair: 0x4a331e, shoes: 0x4a4e58 };
    const mesh = makeCharacter(cfg);
    mesh.position.set(x, 0, z);
    boydan = { mesh, walkPhase: 0 };
    return boydan;
  }

  function animateWalk(entity, moving, dt, speedMul, airborne) {
    const p = entity.mesh.userData.parts;
    const phase = entity.walkPhase;
    const s = speedMul || 1;
    if (airborne) {
      p.legL.rotation.x = -0.5;
      p.legR.rotation.x = 0.35;
      p.armL.rotation.x = 0.7;
      p.armR.rotation.x = -0.7;
      p.armL.rotation.z = 0.12;
      p.armR.rotation.z = -0.12;
      entity.mesh.rotation.z = 0;
      return;
    }
    if (moving) {
      p.legL.rotation.x = Math.sin(phase) * 0.7 * s;
      p.legR.rotation.x = Math.sin(phase + Math.PI) * 0.7 * s;
      p.armL.rotation.x = Math.sin(phase + Math.PI) * 0.55 * s;
      p.armR.rotation.x = Math.sin(phase) * 0.55 * s;
      p.armL.rotation.z = 0.08;
      p.armR.rotation.z = -0.08;
    } else {
      const idle = Math.sin(phase * 0.4) * 0.05;
      p.legL.rotation.x *= 0.9;
      p.legR.rotation.x *= 0.9;
      p.armL.rotation.x = idle;
      p.armR.rotation.x = -idle;
      p.armL.rotation.z *= 0.9;
      p.armR.rotation.z *= 0.9;
    }
    const bob = moving ? Math.abs(Math.sin(phase)) * 0.045 : 0;
    entity.mesh.position.y = bob;
    entity.mesh.rotation.z = moving ? Math.sin(phase) * 0.02 : 0;
    entity.mesh.userData._bobY = bob;
  }

  function turnTowards(entity, tx, tz, dt, turnSpeed) {
    const dx = tx - entity.mesh.position.x;
    const dz = tz - entity.mesh.position.z;
    const targetAngle = Math.atan2(dx, dz);
    let diff = targetAngle - entity.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const ts = turnSpeed || 8;
    entity.angle += Math.min(1, dt * ts) * diff;
    entity.mesh.rotation.y = entity.angle;
  }

  function moveNPC(npc, dt, playerPos, insideBounds) {
    let moving = false;
    if (npc.talking) {
      turnTowards(npc, playerPos.x, playerPos.z, dt, 6);
      animateWalk(npc, false, dt, 1);
      npc.mesh.position.y = 0;
      return false;
    }
    const distToTarget = npc.mesh.position.distanceTo(npc.target);
    if (distToTarget < 0.4) {
      npc.waitT -= dt;
      if (npc.waitT <= 0) {
        let nx, nz;
        if (npc.kind === 'guard') {
          nx = npc.home.x + Math.random() * 8 - 4;
          nz = npc.home.z + Math.random() * 6 - 3;
        } else {
          nx = insideBounds.minX + Math.random() * (insideBounds.maxX - insideBounds.minX);
          nz = insideBounds.minZ + Math.random() * (insideBounds.maxZ - insideBounds.minZ);
        }
        npc.target.set(nx, 0, nz);
        npc.waitT = Math.random() * 4 + 2;
      }
    } else {
      const dir = new THREE.Vector3().subVectors(npc.target, npc.mesh.position);
      dir.y = 0;
      dir.normalize();
      npc.mesh.position.addScaledVector(dir, npc.speed * dt);
      if (npc.kind !== 'guard') {
        npc.mesh.position.x = Math.max(insideBounds.minX, Math.min(insideBounds.maxX, npc.mesh.position.x));
        npc.mesh.position.z = Math.max(insideBounds.minZ, Math.min(insideBounds.maxZ, npc.mesh.position.z));
      }
      turnTowards(npc, npc.target.x, npc.target.z, dt, 6);
      npc.walkPhase += dt * 7;
      moving = true;
    }
    if (npc.mesh.position.distanceTo(playerPos) < 4) {
      turnTowards(npc, playerPos.x, playerPos.z, dt, 3);
    }
    animateWalk(npc, moving, dt, 1);
    return moving;
  }

  return { createPlayer, createNPC, moveNPC, animateWalk, turnTo: turnTowards };
})();
