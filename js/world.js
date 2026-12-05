'use strict';
const World = (() => {
  let group = null;
  let colliders = [];

  const MAP = 44;
  const BLD = { x: 0, z: -10, w: 30, d: 18, h: 10 };
  const DOOR = { x: 2, z: -1, w: 3.0 };
  const INSIDE = { minX: BLD.x - BLD.w / 2 + 1.5, maxX: BLD.x + BLD.w / 2 - 1.5, minZ: BLD.z - BLD.d / 2 + 1.5, maxZ: BLD.z + BLD.d / 2 - 1.5 };

  function box(w, h, d, mat, x, y, z, solid, castS, recS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (castS) m.castShadow = true;
    if (recS) m.receiveShadow = true;
    group.add(m);
    if (solid) colliders.push({ minX: x - w / 2 - 0.35, maxX: x + w / 2 + 0.35, minZ: z - d / 2 - 0.35, maxZ: z + d / 2 + 0.35, minY: y - h / 2, maxY: y + h / 2 });
    return m;
  }

  function cyl(rT, rB, h, seg, mat, x, y, z, solid, castS) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, seg), mat);
    m.position.set(x, y, z);
    if (castS) m.castShadow = true;
    group.add(m);
    if (solid) colliders.push({ minX: x - rB - 0.3, maxX: x + rB + 0.3, minZ: z - rB - 0.3, maxZ: z + rB + 0.3, minY: y - h / 2, maxY: y + h / 2 });
    return m;
  }

  function build(scene, renderer, settings) {
    group = new THREE.Group();
    colliders = [];
    const q = settings.quality;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const frontZ = BLD.z + BLD.d / 2;

    const brickTex = Tex.get('brick', [6, 2.4], aniso);
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.92, metalness: 0.02 });
    const brickDark = new THREE.MeshStandardMaterial({ map: Tex.get('brick', [3, 2], aniso), roughness: 0.95, color: 0x9a8a80 });
    const concreteMat = new THREE.MeshStandardMaterial({ map: Tex.get('concrete', [2, 2], aniso), roughness: 0.9, color: 0xc8c4bb });
    const asphaltMat = new THREE.MeshStandardMaterial({ map: Tex.get('asphalt', [10, 10], aniso), roughness: 0.96 });
    const dirtMat = new THREE.MeshStandardMaterial({ map: Tex.get('dirt', [12, 12], aniso), roughness: 1 });
    const plankMat = new THREE.MeshStandardMaterial({ map: Tex.get('plank', [3, 3], aniso), roughness: 0.95 });
    const woodDark = new THREE.MeshStandardMaterial({ map: Tex.get('plank', [1, 1], aniso), roughness: 0.9, color: 0x8a7250 });
    const corrMat = new THREE.MeshStandardMaterial({ map: Tex.get('corrugated', [4, 2], aniso), roughness: 0.6, metalness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x565c63, roughness: 0.55, metalness: 0.7 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x18222e, roughness: 0.15, metalness: 0.7 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd8c48a, roughness: 1 });
    const puddleMat = new THREE.MeshStandardMaterial({ color: 0x39434d, roughness: 0.12, metalness: 0.75 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7a4a2e, roughness: 0.7, metalness: 0.4 });
    const barrelMat2 = new THREE.MeshStandardMaterial({ color: 0x4a6a7a, roughness: 0.7, metalness: 0.4 });
    const crateMat = new THREE.MeshStandardMaterial({ map: Tex.get('woodCrate', [1, 1], aniso), roughness: 0.9 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.95 });
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x4d6b2f, roughness: 1 });
    const leafMatB = new THREE.MeshStandardMaterial({ color: 0x5d7a35, roughness: 1 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 });
    const trashMat = new THREE.MeshStandardMaterial({ color: 0x3e5e4a, roughness: 0.8, metalness: 0.3 });
    const poleMat = metalMat;
    const redMat = new THREE.MeshStandardMaterial({ color: 0x8a3a2e, roughness: 0.85 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x3e5a7a, roughness: 0.8, metalness: 0.3 });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP * 2, MAP * 2), dirtMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const yard = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), asphaltMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0.02, 6);
    yard.receiveShadow = true;
    group.add(yard);

    const pathMat = new THREE.MeshStandardMaterial({ map: Tex.get('concrete', [6, 1.2], aniso), roughness: 0.9, color: 0xb5b0a5 });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 18), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.03, 10);
    path.receiveShadow = true;
    group.add(path);

    const courtCanvas = document.createElement('canvas');
    courtCanvas.width = 256; courtCanvas.height = 256;
    const cc = courtCanvas.getContext('2d');
    cc.strokeStyle = 'rgba(235,230,215,0.5)';
    cc.lineWidth = 6;
    cc.strokeRect(18, 18, 220, 220);
    cc.beginPath(); cc.moveTo(128, 18); cc.lineTo(128, 238); cc.stroke();
    cc.beginPath(); cc.arc(128, 128, 44, 0, Math.PI * 2); cc.stroke();
    const courtTex = new THREE.CanvasTexture(courtCanvas);
    const court = new THREE.Mesh(new THREE.PlaneGeometry(6, 5.5), new THREE.MeshStandardMaterial({ map: courtTex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }));
    court.rotation.x = -Math.PI / 2;
    court.position.set(10.5, 0.035, 9.5);
    court.receiveShadow = true;
    group.add(court);

    const floorIn = new THREE.Mesh(new THREE.PlaneGeometry(BLD.w - 2, BLD.d - 2), concreteMat);
    floorIn.rotation.x = -Math.PI / 2;
    floorIn.position.set(BLD.x, 0.05, BLD.z);
    floorIn.receiveShadow = true;
    group.add(floorIn);

    function fenceRun(x1, z1, x2, z2, mat) {
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const n = Math.max(1, Math.round(len / 3));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const px = x1 + dx * t, pz = z1 + dz * t;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 0.16), plankMat);
        post.position.set(px, 0.8, pz);
        post.castShadow = true;
        group.add(post);
      }
      const horiz = Math.abs(dx) >= Math.abs(dz);
      for (const ry of [0.55, 1.25]) {
        const rail = new THREE.Mesh(
          horiz ? new THREE.BoxGeometry(len, 0.1, 0.06) : new THREE.BoxGeometry(0.06, 0.1, len),
          mat
        );
        rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
        rail.castShadow = true;
        group.add(rail);
      }
    }
    fenceRun(-MAP + 2, MAP - 2, MAP - 2, MAP - 2, plankMat);
    fenceRun(-MAP + 2, -MAP + 2, MAP - 2, -MAP + 2, plankMat);
    fenceRun(-MAP + 2, -MAP + 2, -MAP + 2, MAP - 2, corrMat);
    fenceRun(MAP - 2, -MAP + 2, MAP - 2, MAP - 2, corrMat);
    colliders.push({ minX: -MAP + 2, maxX: MAP - 2, minZ: -MAP + 2, maxZ: MAP - 2, isOuter: true });

    const wallT = 0.6;
    const wallH = BLD.h;
    box(BLD.w, wallH, wallT, brickMat, BLD.x, wallH / 2, BLD.z - BLD.d / 2, true, true, true);
    const gX0 = BLD.x - BLD.w / 2, gX1 = BLD.x + BLD.w / 2;
    const doorLx = DOOR.x - DOOR.w / 2, doorRx = DOOR.x + DOOR.w / 2;
    const leftSegW = doorLx - gX0;
    box(leftSegW, wallH, wallT, brickMat, gX0 + leftSegW / 2, wallH / 2, frontZ, true, true, true);
    const rightSegW = gX1 - doorRx;
    box(rightSegW, wallH, wallT, brickMat, doorRx + rightSegW / 2, wallH / 2, frontZ, true, true, true);
    box(wallT, wallH, BLD.d, brickMat, gX0, wallH / 2, BLD.z, true, true, true);
    box(wallT, wallH, BLD.d, brickMat, gX1, wallH / 2, BLD.z, true, true, true);

    const roofTex = Tex.get('corrugated', [8, 4], aniso);
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.7, metalness: 0.4, color: 0x8a4a3a });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(BLD.w + 1.2, 0.5, BLD.d + 1.2), roofMat);
    roof.position.set(BLD.x, wallH + 0.25, BLD.z);
    roof.castShadow = true;
    group.add(roof);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4a3830, roughness: 0.8 });
    box(BLD.w + 1.4, 0.22, 0.22, trimMat, BLD.x, wallH + 0.58, BLD.z - BLD.d / 2 - 0.6, false, true, false);
    box(BLD.w + 1.4, 0.22, 0.22, trimMat, BLD.x, wallH + 0.58, BLD.z + BLD.d / 2 + 0.6, false, true, false);
    box(0.22, 0.22, BLD.d + 1.4, trimMat, BLD.x - BLD.w / 2 - 0.6, wallH + 0.58, BLD.z, false, true, false);
    box(0.22, 0.22, BLD.d + 1.4, trimMat, BLD.x + BLD.w / 2 + 0.6, wallH + 0.58, BLD.z, false, true, false);
    const chim1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.6), brickDark);
    chim1.position.set(BLD.x - 6, wallH + 1.5, BLD.z - 4);
    chim1.castShadow = true;
    group.add(chim1);
    const chim2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1), brickDark);
    chim2.position.set(BLD.x + 7, wallH + 1.1, BLD.z + 3);
    chim2.castShadow = true;
    group.add(chim2);
    cyl(0.05, 0.07, 3.4, 6, metalMat, BLD.x - 10, wallH + 2.2, BLD.z + 2, false, true);
    box(1.4, 0.05, 0.05, metalMat, BLD.x - 10, wallH + 3.4, BLD.z + 2, false, false, false);
    box(0.05, 0.05, 1.4, metalMat, BLD.x - 10, wallH + 3.4, BLD.z + 2, false, false, false);
    const pipe = cyl(0.5, 0.6, 3, 10, corrMat, BLD.x + 9, wallH + 1.5, BLD.z - 2, false, true);

    function makeWindow(wx, wy, wz, facing) {
      const g = new THREE.Group();
      const boarded = Math.random() < 0.55;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.15, 0.1), frameMat);
      g.add(frame);
      if (boarded) {
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), plankMat);
        b1.position.y = -0.6;
        g.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), plankMat);
        b2.position.y = 0.05;
        g.add(b2);
        const b3 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), plankMat);
        b3.position.y = 0.7;
        g.add(b3);
        const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 0.06), plankMat);
        d1.rotation.z = 0.6;
        d1.position.x = -0.3;
        g.add(d1);
        const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 0.06), plankMat);
        d2.rotation.z = -0.6;
        d2.position.x = 0.3;
        g.add(d2);
      } else {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.95, 0.06), glassMat);
        g.add(glass);
        const cv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 0.09), frameMat);
        g.add(cv);
        const ch = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.09), frameMat);
        g.add(ch);
        if (Math.random() < 0.4) {
          g.rotation.z = Math.random() * 0.05 - 0.025;
        }
      }
      g.position.set(wx, wy, wz);
      if (facing === 'front') g.position.z = wz;
      else if (facing === 'back') g.rotation.y = Math.PI;
      else if (facing === 'left') { g.rotation.y = Math.PI / 2; }
      else if (facing === 'right') { g.rotation.y = -Math.PI / 2; }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      group.add(g);
    }
    const frontCols = [-12, -7.2, -2.4, 7.2, 12];
    const backCols = [-12, -7.2, -2.4, 2.4, 7.2, 12];
    frontCols.forEach(wx => makeWindow(wx, 2.6, frontZ + 0.08, 'front'));
    backCols.forEach(wx => makeWindow(wx, 2.6, BLD.z - BLD.d / 2 - 0.08, 'back'));
    frontCols.forEach(wx => makeWindow(wx, 6.2, frontZ + 0.08, 'front'));
    backCols.forEach(wx => makeWindow(wx, 6.2, BLD.z - BLD.d / 2 - 0.08, 'back'));
    [-5, 1].forEach(sz => {
      [2.6, 6.2].forEach(wy => {
        makeWindow(gX0 - 0.08, wy, BLD.z + sz, 'left');
        makeWindow(gX1 + 0.08, wy, BLD.z + sz, 'right');
      });
    });

    const doorH = 2.9;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w + 0.6, wallH - doorH, wallT), brickMat);
    lintel.position.set(DOOR.x, doorH + (wallH - doorH) / 2, frontZ);
    lintel.castShadow = true;
    group.add(lintel);
    const doorMat = new THREE.MeshStandardMaterial({ map: Tex.get('plank', [1, 2], aniso), roughness: 0.9, color: 0x9a7a4a });
    const panelW = DOOR.w / 2 - 0.16;
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(panelW, doorH - 0.1, 0.14), doorMat);
    doorL.position.set(DOOR.x - panelW / 2 - 0.05, (doorH - 0.1) / 2, frontZ + 0.06);
    doorL.castShadow = true;
    group.add(doorL);
    const doorR = doorL.clone();
    doorR.position.x = DOOR.x + panelW / 2 + 0.05;
    group.add(doorR);
    [-0.4, 0.4].forEach(hx => {
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), metalMat);
      handle.position.set(DOOR.x + hx, 1.4, frontZ + 0.16);
      group.add(handle);
    });
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w + 0.6, 0.2, wallT + 0.06), frameMat);
    frameTop.position.set(DOOR.x, doorH + 0.08, frontZ);
    group.add(frameTop);

    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(4.4 - s * 0.8, 0.16, 0.9), concreteMat);
      st.position.set(DOOR.x, 0.08 + s * 0.16, frontZ + 0.55 + s * 0.55);
      st.castShadow = true;
      st.receiveShadow = true;
      group.add(st);
    }
    [-2.1, 2.1].forEach(rx => {
      const rp = cyl(0.04, 0.04, 1.1, 6, metalMat, DOOR.x + rx, 0.55, frontZ + 2.1, false, true);
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.3), metalMat);
      railBar.position.set(DOOR.x + rx, 1.05, frontZ + 1.1);
      railBar.rotation.x = -0.42;
      railBar.castShadow = true;
      group.add(railBar);
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.7), corrMat);
    canopy.position.set(DOOR.x, 3.15, frontZ + 1.0);
    canopy.castShadow = true;
    group.add(canopy);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512; signCanvas.height = 128;
    const sx = signCanvas.getContext('2d');
    sx.fillStyle = '#241d18';
    sx.fillRect(0, 0, 512, 128);
    sx.strokeStyle = '#b8893a';
    sx.lineWidth = 10;
    sx.strokeRect(8, 8, 496, 112);
    sx.font = '900 64px Arial';
    sx.textAlign = 'center';
    sx.textBaseline = 'middle';
    sx.fillStyle = '#e8b34a';
    sx.fillText('ШКОЛА № 37', 256, 66);
    const signMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(signCanvas), roughness: 0.8 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.35, 0.12), signMat);
    sign.position.set(DOOR.x, 4.1, frontZ + 0.1);
    sign.castShadow = true;
    group.add(sign);

    const oldSignCanvas = document.createElement('canvas');
    oldSignCanvas.width = 512; oldSignCanvas.height = 128;
    const os = oldSignCanvas.getContext('2d');
    const og = os.createLinearGradient(0, 0, 0, 128);
    og.addColorStop(0, '#d8d0bc');
    og.addColorStop(1, '#bfb49c');
    os.fillStyle = og;
    os.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 14; i++) {
      os.fillStyle = 'rgba(90,80,60,0.18)';
      os.beginPath();
      os.arc(Math.random() * 512, Math.random() * 128, 4 + Math.random() * 14, 0, Math.PI * 2);
      os.fill();
    }
    os.font = '900 52px Arial';
    os.textAlign = 'center';
    os.textBaseline = 'middle';
    os.fillStyle = '#a83232';
    os.fillText('КИНОТЕАТР «ЧИКАГО»', 256, 64);
    os.strokeStyle = 'rgba(60,50,40,0.5)';
    os.lineWidth = 4;
    os.strokeRect(6, 6, 500, 116);
    for (let i = 0; i < 6; i++) {
      os.strokeStyle = 'rgba(60,50,40,0.35)';
      os.lineWidth = 1.5;
      os.beginPath();
      const cx0 = Math.random() * 512;
      os.moveTo(cx0, 10);
      os.lineTo(cx0 + Math.random() * 40 - 20, 118);
      os.stroke();
    }
    const oldSignMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(oldSignCanvas), roughness: 0.9 });
    const oldSign = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.1, 0.14), oldSignMat);
    oldSign.position.set(-8, 6.6, frontZ + 0.1);
    oldSign.castShadow = true;
    group.add(oldSign);

    const grafCanvas = Tex.graffitiCanvas();
    const grafTex = new THREE.CanvasTexture(grafCanvas);
    grafTex.wrapS = THREE.RepeatWrapping; grafTex.wrapT = THREE.RepeatWrapping;
    const grafMat = new THREE.MeshStandardMaterial({ map: grafTex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 });
    const graf = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), grafMat);
    graf.position.set(BLD.x - 6, 2.6, frontZ + 0.05);
    group.add(graf);
    const graf2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), grafMat);
    graf2.position.set(BLD.x + 10, 2.2, frontZ + 0.05);
    group.add(graf2);

    box(10, 3.2, 0.3, brickDark, -9, 1.6, -14, true, true, true);
    box(0.3, 3.2, 5, brickDark, -4, 1.6, -11.5, true, true, true);

    const deskMat = woodDark;
    const deskSpots = [[-11, -10], [-9, -12.5], [-7, -10.5], [-11, -13], [10, -6], [12, -9.5], [10, -12], [-1, -9], [4, -13]];
    deskSpots.forEach(([dx, dz], i) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.8), deskMat);
      desk.position.set(BLD.x + dx, 0.75, BLD.z + dz);
      desk.rotation.y = i % 3 === 2 ? 0.4 : 0;
      desk.castShadow = true;
      group.add(desk);
      const lg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.7), deskMat);
      lg.position.set(BLD.x + dx - 0.6, 0.375, BLD.z + dz);
      group.add(lg);
      const rg = lg.clone(); rg.position.x = BLD.x + dx + 0.6; group.add(rg);
      colliders.push({ minX: BLD.x + dx - 0.95, maxX: BLD.x + dx + 0.95, minZ: BLD.z + dz - 0.6, maxZ: BLD.z + dz + 0.6, minY: 0, maxY: 0.8 });
    });
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.9 });
    [[-11, -9], [-9, -11.5], [-7, -9.5], [10, -5], [12, -8.5], [-1, -8]].forEach(([cx, cz]) => {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), chairMat);
      ch.position.set(BLD.x + cx, 0.45, BLD.z + cz);
      ch.rotation.y = Math.random() * 0.8 - 0.4;
      ch.castShadow = true;
      group.add(ch);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), chairMat);
      back.position.set(BLD.x + cx, 0.75, BLD.z + cz + 0.22);
      back.rotation.y = ch.rotation.y;
      group.add(back);
    });

    const paperMats = [0xd8d4c8, 0xc8ccc0, 0xe0d8c0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
    for (let i = 0; i < 16; i++) {
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), paperMats[i % 3]);
      pp.position.set(BLD.x + Math.random() * 24 - 12, 0.02, BLD.z + Math.random() * 13 - 6.5);
      pp.rotation.x = -Math.PI / 2;
      pp.rotation.z = Math.random() * Math.PI;
      group.add(pp);
    }
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 1 });
    for (let i = 0; i < 6; i++) {
      const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), ballMat);
      ball.position.set(BLD.x + Math.random() * 22 - 11, 0.09, BLD.z + Math.random() * 12 - 6);
      ball.castShadow = true;
      group.add(ball);
    }

    [[6, 0.5], [7.2, -0.5], [8.4, 0.6]].forEach(([gx, gz]) => {
      const gs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.14), new THREE.MeshStandardMaterial({ color: 0x8a8a92, roughness: 0.9 }));
      gs.position.set(gx, 0.5, gz);
      gs.rotation.z = Math.random() * 0.3 - 0.15;
      gs.castShadow = true;
      group.add(gs);
    });

    [[-12, 12, barrelMat], [-9, 14.5, barrelMat2], [14.5, 11, barrelMat], [15, 14, barrelMat2], [-15, 4, barrelMat], [16, 3, barrelMat2], [-6, 18, barrelMat], [8, 18.5, barrelMat2]].forEach(([bx, bz, bm]) => {
      cyl(0.55, 0.55, 1.5, 12, bm, bx, 0.75, bz, true, true);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 14), metalMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(bx, 1.3, bz);
      group.add(rim);
    });

    [[-13.5, 6], [-13.5, 7.3], [14, 8], [6, -4]].forEach(([cx, cz]) => {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), crateMat);
      cr.position.set(cx, 0.6, cz);
      cr.rotation.y = Math.random() * 0.4 - 0.2;
      cr.castShadow = true;
      group.add(cr);
      colliders.push({ minX: cx - 0.75, maxX: cx + 0.75, minZ: cz - 0.75, maxZ: cz + 0.75, minY: 0, maxY: 1.2 });
    });
    const crTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), crateMat);
    crTop.position.set(-13.5, 1.75, 6.6);
    crTop.rotation.y = 0.3;
    crTop.castShadow = true;
    group.add(crTop);

    [[10, 4.5], [11.2, 5.3], [10.6, 5], [-6.5, 3]].forEach(([tx, tz]) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.24, 8, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(tx, 0.24, tz);
      tire.castShadow = true;
      group.add(tire);
    });

    const dump = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 1.6), trashMat);
    dump.position.set(-16, 0.55, 16);
    dump.castShadow = true;
    group.add(dump);
    colliders.push({ minX: -17.7, maxX: -14.3, minZ: 14.9, maxZ: 17.1, minY: 0, maxY: 1.1 });
    const dumpLid = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 1.7), trashMat);
    dumpLid.position.set(-16, 1.14, 16);
    dumpLid.rotation.z = 0.06;
    group.add(dumpLid);

    const lampPosts = [[-8, 8], [8, 14]];
    lampPosts.forEach(([lx, lz]) => {
      cyl(0.12, 0.16, 6.5, 8, poleMat, lx, 3.25, lz, true, true);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.6), poleMat);
      head.position.set(lx, 6.5, lz);
      head.castShadow = true;
      group.add(head);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffdf90, emissiveIntensity: 1.2 }));
      bulb.position.set(lx, 6.32, lz);
      group.add(bulb);
    });

    function wire(x1, y1, z1, x2, y2, z2, sag) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * sag;
        const pz = z1 + (z2 - z1) * t;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x1e2024 }));
      group.add(line);
    }
    wire(-8, 6.4, 8, 8, 6.4, 14, 1.1);
    wire(-8, 6.4, 8, -15.3, 5.6, 4, 0.9);
    wire(8, 6.4, 14, 15.3, 5.6, 12, 0.8);

    cyl(0.05, 0.05, 2.3, 6, metalMat, -5.45, 1.15, 15.5, true, true);
    cyl(0.05, 0.05, 2.3, 6, metalMat, -3.55, 1.15, 15.5, true, true);
    const swingBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.09), metalMat);
    swingBar.position.set(-4.5, 2.3, 15.5);
    swingBar.castShadow = true;
    group.add(swingBar);
    [-0.5, 0.5].forEach(sx0 => {
      const rope = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.55, 0.04), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 1 }));
      rope.position.set(-4.5 + sx0, 1.52, 15.5);
      group.add(rope);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.24), plankMat);
      seat.position.set(-4.5 + sx0, 0.72, 15.5);
      seat.castShadow = true;
      group.add(seat);
    });

    const carBase = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.18, 18), blueMat);
    carBase.position.set(-9.5, 0.14, 12.5);
    carBase.castShadow = true;
    carBase.receiveShadow = true;
    group.add(carBase);
    cyl(0.09, 0.11, 1.15, 8, metalMat, -9.5, 0.72, 12.5, true, true);
    [0, Math.PI / 2].forEach(ra => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.06), metalMat);
      bar.position.set(-9.5, 0.95, 12.5);
      bar.rotation.y = ra;
      group.add(bar);
    });

    box(2.6, 0.28, 0.22, plankMat, -10.5, 0.14, 6.8, false, true, true);
    box(2.6, 0.28, 0.22, plankMat, -10.5, 0.14, 9.2, false, true, true);
    box(0.22, 0.28, 2.6, plankMat, -11.7, 0.14, 8, false, true, true);
    box(0.22, 0.28, 2.6, plankMat, -9.3, 0.14, 8, false, true, true);
    const sand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.2), sandMat);
    sand.position.set(-10.5, 0.08, 8);
    sand.receiveShadow = true;
    group.add(sand);
    colliders.push({ minX: -11.9, maxX: -9.1, minZ: 6.6, maxZ: 9.4, minY: 0, maxY: 0.3 });

    cyl(0.06, 0.06, 1.9, 6, metalMat, 10, 0.95, 16.5, true, true);
    cyl(0.06, 0.06, 1.9, 6, metalMat, 13, 0.95, 16.5, true, true);
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.15, 6), metalMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(11.5, 1.9, 16.5);
    crossbar.castShadow = true;
    group.add(crossbar);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), new THREE.MeshBasicMaterial({ color: 0xdddddd, wireframe: true, transparent: true, opacity: 0.45 }));
    net.position.set(11.5, 0.95, 16.5);
    group.add(net);

    const hoopBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 1.7), frameMat);
    hoopBoard.position.set(14.62, 3.3, 9);
    hoopBoard.castShadow = true;
    group.add(hoopBoard);
    const hoopRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 16), redMat);
    hoopRing.rotation.x = Math.PI / 2;
    hoopRing.position.set(14.2, 2.95, 9);
    hoopRing.castShadow = true;
    group.add(hoopRing);

    function bench(bx, bz, ry) {
      const bg = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.48), plankMat);
      seat.position.y = 0.47;
      seat.castShadow = true;
      bg.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.07), plankMat);
      back.position.set(0, 0.78, -0.24);
      back.rotation.x = -0.15;
      back.castShadow = true;
      bg.add(back);
      [-0.7, 0.7].forEach(lx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.47, 0.44), metalMat);
        leg.position.set(lx, 0.235, 0);
        bg.add(leg);
      });
      bg.position.set(bx, 0, bz);
      bg.rotation.y = ry;
      group.add(bg);
      colliders.push({ minX: bx - 1.0, maxX: bx + 1.0, minZ: bz - 0.5, maxZ: bz + 0.5, minY: 0, maxY: 0.9 });
    }
    bench(-2.3, 5, 0);
    bench(2.3, 8.5, Math.PI);
    bench(-2.3, 12, 0);

    [[5, 2, 1.2], [-7, 16, 1.5], [9, 13, 0.9], [3.5, 15.5, 1.1]].forEach(([px, pz, pr]) => {
      const pud = new THREE.Mesh(new THREE.CircleGeometry(pr, 18), puddleMat);
      pud.rotation.x = -Math.PI / 2;
      pud.position.set(px, 0.032, pz);
      group.add(pud);
    });

    function bush(bx, bz, s) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 * s, 0), Math.random() < 0.5 ? leafMatA : leafMatB);
      b.position.set(bx, 0.4 * s, bz);
      b.scale.y = 0.75;
      b.castShadow = true;
      group.add(b);
    }
    [[-13, 0.6], [-10.5, 0.7], [-5.5, 0.6], [5.5, 0.65], [9, 0.6], [12, 0.7], [-14.2, 3, 1.2], [14.2, 5, 1.1], [-14.2, 8, 1]].forEach(a => bush(a[0], a[1], a[2] || 1));

    const fePlatform = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 2.6), metalMat);
    fePlatform.position.set(-14.55, 3.6, -6);
    fePlatform.castShadow = true;
    group.add(fePlatform);
    [-0.9, 0.9].forEach(fz => {
      const fp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), metalMat);
      fp.position.set(-14.0, 4.1, -6 + fz);
      group.add(fp);
    });
    const feRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.9), metalMat);
    feRail.position.set(-14.0, 4.55, -6);
    group.add(feRail);
    [-6.4, -5.6].forEach(lz => {
      const lr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.7, 0.05), metalMat);
      lr.position.set(-14.75, 1.85, lz);
      group.add(lr);
    });
    for (let i = 0; i < 6; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.7), metalMat);
      rung.position.set(-14.75, 0.5 + i * 0.55, -6);
      group.add(rung);
    }

    function tree(px, pz, scale) {
      cyl(0.22 * scale, 0.32 * scale, 2.6 * scale, 8, trunkMat, px, 1.3 * scale, pz, true, true);
      const blobs = q === 'low' ? 2 : 4;
      for (let i = 0; i < blobs; i++) {
        const r = (1.3 + Math.random() * 0.5) * scale;
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), Math.random() < 0.5 ? leafMatA : leafMatB);
        blob.position.set(px + Math.random() * 1.4 - 0.7, (2.6 + Math.random() * 1.4) * scale, pz + Math.random() * 1.4 - 0.7);
        blob.castShadow = true;
        group.add(blob);
      }
    }
    [[-20, -18, 1.2], [-24, -6, 1], [21, -16, 1.3], [24, -4, 0.9], [-21, 10, 1.1], [22, 9, 1], [-18, 20, 1.2], [19, 20, 1.1], [2, -27, 1], [-10, -25, 1.2], [12, -26, 1], [17, 17, 1], [-17, -2, 1.1], [18, -9, 1.2]].forEach(a => tree(a[0], a[1], a[2]));

    const insideLights = [];
    [[-6, -6], [6, -6], [0, -2]].forEach(([lx, lz]) => {
      const fl = new THREE.PointLight(0xffe6b0, 0.7, 13, 2);
      fl.position.set(BLD.x + lx, 4.4, BLD.z + lz);
      group.add(fl);
      insideLights.push(fl);
    });
    const doorLight = new THREE.PointLight(0xfff2cc, 0.9, 11, 2);
    doorLight.position.set(DOOR.x, 3.4, frontZ + 1.3);
    group.add(doorLight);

    scene.add(group);

    return {
      group, colliders, MAP, BLD, DOOR, INSIDE, insideLights, doorLight,
      doorPoint: new THREE.Vector3(DOOR.x, 0, frontZ + 1.6),
      insideCenter: new THREE.Vector3(BLD.x, 0, BLD.z)
    };
  }

  function collide(pos, radius) {
    for (const c of colliders) {
      if (c.isOuter) {
        if (pos.x < c.minX + radius) pos.x = c.minX + radius;
        if (pos.x > c.maxX - radius) pos.x = c.maxX - radius;
        if (pos.z < c.minZ + radius) pos.z = c.minZ + radius;
        if (pos.z > c.maxZ - radius) pos.z = c.maxZ - radius;
        continue;
      }
      if (c.maxY < 0.3) continue;
      if (pos.x > c.minX - radius && pos.x < c.maxX + radius && pos.z > c.minZ - radius && pos.z < c.maxZ + radius) {
        const dx1 = pos.x - (c.minX - radius), dx2 = (c.maxX + radius) - pos.x;
        const dz1 = pos.z - (c.minZ - radius), dz2 = (c.maxZ + radius) - pos.z;
        const m = Math.min(dx1, dx2, dz1, dz2);
        if (m === dx1) pos.x = c.minX - radius;
        else if (m === dx2) pos.x = c.maxX + radius;
        else if (m === dz1) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      }
    }
  }

  function zoneAt(pos) {
    if (pos.x > BLD.x - BLD.w / 2 && pos.x < BLD.x + BLD.w / 2 && pos.z > BLD.z - BLD.d / 2 && pos.z < BLD.z + BLD.d / 2) return 'inside';
    if (Math.abs(pos.x) < 13 && pos.z > -1 && pos.z < 17) return 'yard';
    return 'outside';
  }

  return { build, collide, zoneAt, BLD, DOOR, MAP, get colliders() { return colliders; } };
})();
