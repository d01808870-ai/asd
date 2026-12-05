'use strict';
const World = (() => {
  let group = null;
  let colliders = [];
  let gravestones = 0;

  const MAP = 44;
  const BLD = { x: 0, z: -10, w: 30, d: 18, h: 10 };
  const DOOR = { x: 2, z: -1, w: 2.2 };
  const INSIDE = { minX: BLD.x - BLD.w / 2 + 1.5, maxX: BLD.x + BLD.w / 2 - 1.5, minZ: BLD.z - BLD.d / 2 + 1.5, maxZ: BLD.z + BLD.d / 2 - 1.5 };

  function box(w, h, d, mat, x, y, z, solid, castShadow, receiveShadow) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (castShadow) m.castShadow = true;
    if (receiveShadow) m.receiveShadow = true;
    group.add(m);
    if (solid) colliders.push({ minX: x - w / 2 - 0.35, maxX: x + w / 2 + 0.35, minZ: z - d / 2 - 0.35, maxZ: z + d / 2 + 0.35, minY: y - h / 2, maxY: y + h / 2 });
    return m;
  }

  function build(scene, renderer, settings) {
    group = new THREE.Group();
    colliders = [];
    const q = settings.quality;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const brickTex = Tex.get('brick', [6, 2.4], aniso);
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.92, metalness: 0.02 });
    const concreteTex = Tex.get('concrete', [2, 2], aniso);
    const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.9, metalness: 0.02, color: 0xc8c4bb });
    const asphaltTex = Tex.get('asphalt', [10, 10], aniso);
    const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.96, metalness: 0.0 });
    const dirtTex = Tex.get('dirt', [12, 12], aniso);
    const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1, metalness: 0 });
    const plankTex = Tex.get('plank', [3, 3], aniso);
    const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.95, metalness: 0 });
    const corrTex = Tex.get('corrugated', [4, 2], aniso);
    const corrMat = new THREE.MeshStandardMaterial({ map: corrTex, roughness: 0.6, metalness: 0.5 });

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

    const floorIn = new THREE.Mesh(new THREE.PlaneGeometry(BLD.w - 2, BLD.d - 2), concreteMat);
    floorIn.rotation.x = -Math.PI / 2;
    floorIn.position.set(BLD.x, 0.05, BLD.z);
    floorIn.receiveShadow = true;
    group.add(floorIn);

    const fenceMats = [plankMat, plankMat, corrMat];
    const fenceY = 1.2;
    function fenceRun(x1, z1, x2, z2, mat) {
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const n = Math.round(len / 2);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const px = x1 + dx * t, pz = z1 + dz * t;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), plankMat);
        post.position.set(px, 0.75, pz);
        post.castShadow = true;
        group.add(post);
        if (i < n) {
          const midX = x1 + dx * (t + 0.5 / n), midZ = z1 + dz * (t + 0.5 / n);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(dx) > Math.abs(dz) ? len / n : 0.08, 1.1, Math.abs(dz) >= Math.abs(dx) ? len / n : 0.08), mat);
          rail.position.set(midX, fenceY, midZ);
          rail.rotation.y = Math.abs(dx) > Math.abs(dz) ? 0 : Math.PI / 2;
          rail.castShadow = true;
          group.add(rail);
        }
      }
    }
    fenceRun(-MAP + 2, MAP - 2, MAP - 2, MAP - 2, fenceMats[0]);
    fenceRun(-MAP + 2, -MAP + 2, MAP - 2, -MAP + 2, fenceMats[1]);
    fenceRun(-MAP + 2, -MAP + 2, -MAP + 2, MAP - 2, fenceMats[2]);
    fenceRun(MAP - 2, -MAP + 2, MAP - 2, MAP - 2, fenceMats[2]);
    colliders.push({ minX: -MAP + 2, maxX: MAP - 2, minZ: -MAP + 2, maxZ: MAP - 2, isOuter: true });

    const wallT = 0.6;
    const wallH = BLD.h;
    box(BLD.w, wallH, wallT, brickMat, BLD.x, wallH / 2, BLD.z - BLD.d / 2, true, true, true);
    box(BLD.w, wallH, wallT, brickMat, BLD.x, wallH / 2, BLD.z + BLD.d / 2, true, true, true);

    const gX0 = BLD.x - BLD.w / 2, gX1 = BLD.x + BLD.w / 2;
    const frontZ = BLD.z + BLD.d / 2;
    const doorLx = DOOR.x - DOOR.w / 2, doorRx = DOOR.x + DOOR.w / 2;
    const leftSegW = doorLx - gX0;
    box(leftSegW, wallH, wallT, brickMat, gX0 + leftSegW / 2, wallH / 2, frontZ, true, true, true);
    const rightSegW = gX1 - doorRx;
    box(rightSegW, wallH, wallT, brickMat, doorRx + rightSegW / 2, wallH / 2, frontZ, true, true, true);

    box(wallT, wallH, BLD.d, brickMat, gX0, wallH / 2, BLD.z, true, true, true);
    box(wallT, wallH, BLD.d, brickMat, gX1, wallH / 2, BLD.z, true, true, true);

    const roofTex = Tex.get('corrugated', [8, 4], aniso);
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.7, metalness: 0.4, color: 0x8a4a3a });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(BLD.w + 1, 0.5, BLD.d + 1), roofMat);
    roof.position.set(BLD.x, wallH + 0.25, BLD.z);
    roof.castShadow = true;
    group.add(roof);
    const roofTop = new THREE.Mesh(new THREE.BoxGeometry(BLD.w * 0.5, 1.2, 2), brickMat);
    roofTop.position.set(BLD.x - 4, wallH + 1.2, BLD.z - 3);
    roofTop.castShadow = true;
    group.add(roofTop);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 3, 10), corrMat);
    pipe.position.set(BLD.x + 8, wallH + 1.5, BLD.z + 2);
    pipe.castShadow = true;
    group.add(pipe);

    const winMat = new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.25, metalness: 0.6, transparent: true, opacity: 0.9 });
    const boardMat = plankMat;
    const rows = 2, colsN = 6;
    for (let r = 0; r < rows; r++) {
      for (let cI = 0; cI < colsN; cI++) {
        const wx = BLD.x - BLD.w / 2 + 3 + cI * (BLD.w - 6) / (colsN - 1);
        const wy = 2.6 + r * 3.4;
        const front = (r === 0);
        const side = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 0.1), Math.random() < 0.6 ? winMat : boardMat);
        side.position.set(wx, wy, front ? BLD.z + BLD.d / 2 + 0.02 : BLD.z - BLD.d / 2 - 0.02);
        side.castShadow = true;
        group.add(side);
        if (!front && Math.random() < 0.5) {
          const side2 = side.clone();
          side2.position.set(wx, wy, BLD.z + BLD.d / 2 + 0.02);
          group.add(side2);
        }
      }
    }
    for (let r = 0; r < rows; r++) {
      for (const wx of [BLD.x - BLD.w / 2 + 0.02, BLD.x + BLD.w / 2 - 0.02]) {
        const wy = 2.6 + r * 3.4;
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, 1.8), Math.random() < 0.5 ? winMat : boardMat);
        side.position.set(wx, wy, BLD.z + Math.random() * 6 - 3);
        group.add(side);
      }
    }

    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.8 });
    const doorW = 2, doorH = 2.8;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, wallH - doorH, wallT), brickMat);
    lintel.position.set(DOOR.x, doorH + (wallH - doorH) / 2, frontZ);
    lintel.castShadow = true;
    group.add(lintel);
    const doorMat = new THREE.MeshStandardMaterial({ map: Tex.get('plank', [1, 2], aniso), roughness: 0.9, color: 0x9a7a4a });
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(doorW / 2 - 0.06, doorH, 0.14), doorMat);
    doorL.position.set(DOOR.x - doorW / 4 - 0.02, doorH / 2, frontZ + 0.06);
    doorL.castShadow = true;
    group.add(doorL);
    const doorR = doorL.clone();
    doorR.position.x = DOOR.x + doorW / 4 + 0.02;
    group.add(doorR);

    const stairMat = concreteMat;
    for (let s = 0; s < 3; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(4 - s * 0.8, 0.16, 0.8), stairMat);
      st.position.set(DOOR.x, 0.08 + s * 0.16, frontZ + 0.5 + s * 0.5);
      st.receiveShadow = true;
      st.castShadow = true;
      group.add(st);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.6), corrMat);
    canopy.position.set(DOOR.x, 3.1, frontZ + 0.9);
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
    const signTex = new THREE.CanvasTexture(signCanvas);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5, 1.25, 0.12), signMat);
    sign.position.set(DOOR.x, 3.9, frontZ + 0.08);
    sign.castShadow = true;
    group.add(sign);

    const grafCanvas = Tex.graffitiCanvas();
    const grafTex = new THREE.CanvasTexture(grafCanvas);
    grafTex.wrapS = THREE.RepeatWrapping; grafTex.wrapT = THREE.RepeatWrapping;
    const grafMat = new THREE.MeshStandardMaterial({ map: grafTex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 });
    const graf = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), grafMat);
    graf.position.set(BLD.x - 5, 2.6, BLD.z + BLD.d / 2 + 0.05);
    group.add(graf);
    const graf2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), grafMat);
    graf2.position.set(BLD.x + 9, 2.2, frontZ + 0.05);
    graf2.material = grafMat;
    group.add(graf2);

    const props = [
      [ -12, 12 ], [ -9, 14.5 ], [ 12.5, 11 ], [ 15, 14 ], [ -15, 4 ], [ 16, 3 ], [ -6, 18 ], [ 8, 18.5 ]
    ];
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x7a4a2e, roughness: 0.7, metalness: 0.4 });
    props.forEach(([bx, bz]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 12), barrelMat);
      b.position.set(bx, 0.75, bz);
      b.castShadow = true;
      group.add(b);
      colliders.push({ minX: bx - 0.7, maxX: bx + 0.7, minZ: bz - 0.7, maxZ: bz + 0.7, minY: 0, maxY: 1.5 });
    });

    const crateMat = new THREE.MeshStandardMaterial({ map: Tex.get('woodCrate', [1, 1], aniso), roughness: 0.9 });
    [[ -13.5, 6 ], [ -13.5, 7.3 ], [ 14, 8 ], [ 6, -4 ]].forEach(([cx, cz]) => {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), crateMat);
      cr.position.set(cx, 0.6, cz);
      cr.castShadow = true;
      group.add(cr);
      colliders.push({ minX: cx - 0.75, maxX: cx + 0.75, minZ: cz - 0.75, maxZ: cz + 0.75, minY: 0, maxY: 1.2 });
    });

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.95 });
    [[10, 4.5], [11, 5.2], [10.5, 5]].forEach(([tx, tz]) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.24, 8, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(tx, 0.24, tz);
      tire.castShadow = true;
      group.add(tire);
    });

    const trashMat = new THREE.MeshStandardMaterial({ color: 0x3e5e4a, roughness: 0.8, metalness: 0.3 });
    [[ -16, 16 ]].forEach(([mx, mz]) => {
      const dump = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 1.6), trashMat);
      dump.position.set(mx, 0.55, mz);
      dump.castShadow = true;
      group.add(dump);
      colliders.push({ minX: mx - 1.7, maxX: mx + 1.7, minZ: mz - 1.1, maxZ: mz + 1.1, minY: 0, maxY: 1.1 });
    });

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x555a60, roughness: 0.6, metalness: 0.6 });
    [[ -8, 8 ], [ 8, 14 ]].forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.5, 8), poleMat);
      pole.position.set(lx, 3.25, lz);
      pole.castShadow = true;
      group.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.6), poleMat);
      head.position.set(lx, 6.5, lz);
      group.add(head);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffdf90, emissiveIntensity: 1.2 }));
      bulb.position.set(lx, 6.32, lz);
      group.add(bulb);
      const lamp = new THREE.PointLight(0xffdf90, 0.9, 16, 2);
      lamp.position.set(lx, 6.2, lz);
      group.add(lamp);
      colliders.push({ minX: lx - 0.3, maxX: lx + 0.3, minZ: lz - 0.3, maxZ: lz + 0.3, minY: 0, maxY: 6.5 });
    });

    function tree(px, pz, scale) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.32 * scale, 2.6 * scale, 8), new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 }));
      trunk.position.set(px, 1.3 * scale, pz);
      trunk.castShadow = true;
      group.add(trunk);
      const leafMat = new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0x4d6b2f : 0x5d7a35, roughness: 1 });
      const blobs = q === 'low' ? 2 : 4;
      for (let i = 0; i < blobs; i++) {
        const r = (1.3 + Math.random() * 0.5) * scale;
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leafMat);
        blob.position.set(px + Math.random() * 1.4 - 0.7, (2.6 + Math.random() * 1.4) * scale, pz + Math.random() * 1.4 - 0.7);
        blob.castShadow = true;
        group.add(blob);
      }
      colliders.push({ minX: px - 0.45, maxX: px + 0.45, minZ: pz - 0.45, maxZ: pz + 0.45, minY: 0, maxY: 3 });
    }
    [[ -20, -18, 1.2 ], [ -24, -6, 1 ], [ 21, -16, 1.3 ], [ 24, -4, 0.9 ], [ -21, 10, 1.1 ], [ 22, 9, 1 ], [ -18, 20, 1.2 ], [ 19, 20, 1.1 ], [ 2, -27, 1 ], [ -10, -25, 1.2 ], [ 12, -26, 1 ]].forEach(a => tree(a[0], a[1], a[2]));

    const innerWalls = [
      box(BLD.w - 6, 3.2, 0.3, brickMat, BLD.x - 2, 1.6, BLD.z - 4, true, true, true),
      box(0.3, 3.2, 8, brickMat, BLD.x + 6, 1.6, BLD.z + 3, true, true, true)
    ];

    const deskMat = new THREE.MeshStandardMaterial({ map: Tex.get('plank', [1, 1], aniso), roughness: 0.85, color: 0x8a6a48 });
    [[ -8, -8 ], [ -5, -8 ], [ -8, -11 ], [ 9, -12 ], [ 9, -9 ], [ -10, -4 ], [ 11, -5 ]].forEach(([dx, dz]) => {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.8), deskMat);
      desk.position.set(BLD.x + dx, 0.75, BLD.z + dz);
      desk.castShadow = true;
      group.add(desk);
      const lg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.7), deskMat);
      lg.position.set(BLD.x + dx - 0.6, 0.375, BLD.z + dz);
      group.add(lg);
      const rg = lg.clone(); rg.position.x = BLD.x + dx + 0.6; group.add(rg);
      colliders.push({ minX: BLD.x + dx - 0.9, maxX: BLD.x + dx + 0.9, minZ: BLD.z + dz - 0.5, maxZ: BLD.z + dz + 0.5, minY: 0, maxY: 0.8 });
    });

    const chairMat = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.9 });
    [[ -8, -7 ], [ -5, -7.2 ], [ -8.2, -10 ], [ 9, -11 ], [ -10, -3 ]].forEach(([cx, cz], i) => {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), chairMat);
      ch.position.set(BLD.x + cx, 0.45, BLD.z + cz);
      ch.rotation.y = Math.random() * 0.8 - 0.4;
      group.add(ch);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), chairMat);
      back.position.set(BLD.x + cx, 0.75, BLD.z + cz + 0.22);
      back.rotation.y = ch.rotation.y;
      group.add(back);
    });

    const paperMats = [0xd8d4c8, 0xc8ccc0, 0xe0d8c0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
    for (let i = 0; i < 14; i++) {
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), paperMats[i % 3]);
      pp.position.set(BLD.x + Math.random() * 20 - 10, 0.02, BLD.z + Math.random() * 12 - 6);
      pp.rotation.x = -Math.PI / 2;
      pp.rotation.z = Math.random() * Math.PI;
      group.add(pp);
    }

    const gravData = [[ 6, 0.5 ], [ 7.2, -0.5 ], [ 8.4, 0.6 ]];
    gravestones = gravData.length;
    const gravMat = new THREE.MeshStandardMaterial({ color: 0x8a8a92, roughness: 0.9 });
    gravData.forEach(([gx, gz]) => {
      const gs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.14), gravMat);
      gs.position.set(gx, 0.5, gz);
      gs.rotation.z = Math.random() * 0.3 - 0.15;
      gs.castShadow = true;
      group.add(gs);
    });

    const insideLights = [];
    [[ -6, -6 ], [ 6, -6 ], [ 0, 2 ]].forEach(([lx, lz]) => {
      const fl = new THREE.PointLight(0xffe6b0, 0.55, 12, 2);
      fl.position.set(BLD.x + lx, 4.4, BLD.z + lz);
      group.add(fl);
      insideLights.push(fl);
    });
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.2, wallT + 0.05), frameMat);
    frameTop.position.set(DOOR.x, doorH + 0.1, frontZ);
    group.add(frameTop);

    const doorLight = new THREE.PointLight(0xfff2cc, 0.8, 10, 2);
    doorLight.position.set(DOOR.x, 3.4, frontZ + 1.2);
    group.add(doorLight);

    scene.add(group);

    return {
      group, colliders, MAP, BLD, DOOR, INSIDE, insideLights, doorLight,
      doorPoint: new THREE.Vector3(DOOR.x, 0, frontZ + 1.4),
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

  return { build, collide, zoneAt, BLD, DOOR, MAP };
})();
