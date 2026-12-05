'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('c');

  const store = {
    quality: 'high',
    shadows: true,
    fog: true,
    particles: true,
    smoothing: true,
    invertY: false,
    sensitivity: 1,
    fov: 75,
    volume: 0.6,
    showFps: false
  };
  let save = null;
  function freshSave() {
    return { coins: 0, respect: 0, upgrades: {}, ach: {}, flags: {}, pos: null };
  }
  function loadAll() {
    try {
      const rawS = localStorage.getItem('chicago_settings');
      if (rawS) Object.assign(store, JSON.parse(rawS));
      const raw = localStorage.getItem('chicago_save');
      if (raw) save = Object.assign(freshSave(), JSON.parse(raw));
      else save = null;
    } catch (e) { save = null; }
  }
  function persistSettings() {
    try { localStorage.setItem('chicago_settings', JSON.stringify(store)); } catch (e) {}
  }
  function persistSave() {
    try { localStorage.setItem('chicago_save', JSON.stringify(save)); } catch (e) {}
  }

  let renderer, scene, camera;
  let world = null;
  let player = null;
  const npcs = [];
  let coins = [];
  let particles = null;
  let flashMesh = null;
  let flashLight = null;
  let sun = null;
  let hemi = null;

  let running = false;
  let paused = false;
  let locked = false;
  let dialogueOpen = false;
  let modalOpen = null;
  let intentionalUnlock = false;
  let story = null;

  const keys = {};
  const yaw = { v: Math.PI };
  const pitch = { v: 0.12 };
  let camInit = false;
  let mouseDX = 0, mouseDY = 0;
  const playerCtl = {
    pos: new THREE.Vector3(0, 0, 24),
    velY: 0,
    speedBase: 5.2,
    jumpBase: 5.6,
    radius: 0.42,
    walking: false,
    onGround: true,
    stepT: 0
  };

  let lastT = performance.now();
  let fpsAcc = 0, fpsFrames = 0, fpsVal = 60;
  let coinMagnetR = 1.6;
  let hintTarget = null;
  let toastTimer = null;

  const QualityPresets = {
    low:    { shadowMap: 0,    pixelRatio: 0.75, fogNear: 26, fogFar: 55, particles: 0,   lights: 1, aniso: 1 },
    medium: { shadowMap: 1024, pixelRatio: 0.85, fogNear: 30, fogFar: 70, particles: 60,  lights: 2, aniso: 2 },
    high:   { shadowMap: 2048, pixelRatio: 1.0,  fogNear: 34, fogFar: 85, particles: 120, lights: 3, aniso: 4 },
    ultra:  { shadowMap: 4096, pixelRatio: 1.0,  fogNear: 40, fogFar: 110, particles: 200, lights: 4, aniso: 8 }
  };

  function applySettings() {
    if (!renderer) return;
    const preset = QualityPresets[store.quality] || QualityPresets.high;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * preset.pixelRatio);
    renderer.shadowMap.enabled = store.shadows && preset.shadowMap > 0;
    if (sun) {
      sun.castShadow = renderer.shadowMap.enabled;
      if (sun.shadow) {
        const sm = preset.shadowMap || 512;
        if (sun.shadow.mapSize.width !== sm) {
          sun.shadow.mapSize.width = sm;
          sun.shadow.mapSize.height = sm;
          if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
          }
        }
      }
    }
    if (world) {
      world.insideLights.forEach((l, i) => { l.visible = i < preset.lights; });
      if (world.doorLight) world.doorLight.visible = preset.lights >= 2;
    }
    scene.fog = store.fog ? new THREE.Fog(0xb8c4d6, preset.fogNear, preset.fogFar) : null;
    if (particles) particles.visible = store.particles && preset.particles > 0;
    camera.fov = store.fov;
    camera.updateProjectionMatrix();
    AudioSys.setVolume(store.volume);
    if (flashLight) flashLight.visible = (save && save.upgrades.flash > 0);
    syncSettingsUI();
  }

  function buildParticles() {
    const preset = QualityPresets[store.quality] || QualityPresets.high;
    const n = Math.max(preset.particles, 1);
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = Math.random() * 60 - 30;
      posArr[i * 3 + 1] = Math.random() * 8 + 0.5;
      posArr[i * 3 + 2] = Math.random() * 50 - 30;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({ color: 0xd8cfae, size: 0.09, transparent: true, opacity: 0.65, depthWrite: false });
    particles = new THREE.Points(geo, mat);
    scene.add(particles);
  }

  function spawnCoins() {
    coins.forEach(c => scene.remove(c.mesh));
    coins = [];
    const blocked = (x, z) => {
      for (const c of World.colliders) {
        if (c.isOuter || c.maxY < 0.3) continue;
        if (x > c.minX - 0.5 && x < c.maxX + 0.5 && z > c.minZ - 0.5 && z < c.maxZ + 0.5) return true;
      }
      return false;
    };
    const spots = [];
    let guard = 0;
    while (spots.length < 26 && guard < 300) {
      guard++;
      let x, z;
      if (spots.length < 14) {
        x = Math.random() * 22 - 11;
        z = 1 + Math.random() * 15;
      } else {
        x = world.BLD.x + Math.random() * 24 - 12;
        z = world.BLD.z + Math.random() * 12 - 6;
      }
      if (blocked(x, z)) continue;
      spots.push([x, z]);
    }
    spots.forEach(([x, z]) => {
      const m = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14),
        new THREE.MeshStandardMaterial({ color: 0xf6c545, roughness: 0.35, metalness: 0.8, emissive: 0x503a08 }));
      c1.rotation.x = Math.PI / 2;
      m.add(c1);
      m.position.set(x, 0.8, z);
      scene.add(m);
      coins.push({ mesh: m, spin: Math.random() * Math.PI * 2 });
    });
  }

  function upgradeLevel(id) { return save.upgrades[id] || 0; }
  function itemCost(item) { return Math.round(item.base * Math.pow(1.7, upgradeLevel(item.id))); }

  function playerSpeed() { return playerCtl.speedBase * (1 + 0.18 * upgradeLevel('speed')); }
  function playerJump() { return playerCtl.jumpBase * (1 + 0.15 * upgradeLevel('jump')); }
  function charismaMul() { return 1 + 0.25 * upgradeLevel('charisma'); }

  function addCoins(n, fromCharisma) {
    const gain = fromCharisma ? Math.round(n * charismaMul()) : n;
    save.coins += gain;
    persistSave();
    updateCoinUI();
    AudioSys.coin();
    checkAchCoins();
    return gain;
  }
  function spendCoins(n) {
    if (save.coins < n) return false;
    save.coins -= n;
    persistSave();
    updateCoinUI();
    return true;
  }
  function updateCoinUI() { $('coinCount').textContent = save.coins; }

  function unlockAch(id) {
    if (save.ach[id]) return;
    const def = Dialogues.makeStory().achievements.find(a => a.id === id);
    if (!def) return;
    save.ach[id] = true;
    persistSave();
    AudioSys.ach();
    $('atIcon').textContent = def.icon;
    $('atName').textContent = def.name;
    const toast = $('achToast');
    toast.classList.remove('hidden');
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.classList.add('hidden'), 500);
    }, 3200);
  }

  function checkAchCoins() {
    if (save.coins >= 10) unlockAch('coins_10');
    if (save.coins >= 50) unlockAch('coins_50');
    if (save.coins >= 150) unlockAch('rich');
  }

  function refreshAchList() {
    const defs = story.achievements;
    const list = $('achList');
    list.innerHTML = '';
    let count = 0;
    defs.forEach(a => {
      const got = !!save.ach[a.id];
      if (got) count++;
      const div = document.createElement('div');
      div.className = 'achItem' + (got ? '' : ' locked');
      div.innerHTML = '<div class="achIcon">' + (got ? a.icon : '🔒') + '</div>' +
        '<div><div class="achName">' + a.name + '</div><div class="achDesc">' + a.desc + '</div></div>';
      list.appendChild(div);
    });
    $('achCounter').textContent = '(' + count + '/' + defs.length + ')';
  }

  function refreshShop() {
    const list = $('shopList');
    list.innerHTML = '';
    story.shopItems.forEach(item => {
      const lvl = upgradeLevel(item.id);
      const maxed = lvl >= item.max;
      const cost = itemCost(item);
      const div = document.createElement('div');
      div.className = 'shopItem';
      const lvlHtml = item.max > 1 ? '<div class="siLvl">Уровень: ' + lvl + ' / ' + item.max + '</div>' : (maxed ? '<div class="siLvl">Куплено</div>' : '');
      div.innerHTML = '<div class="siIcon">' + item.icon + '</div>' +
        '<div class="siInfo"><div class="siName">' + item.name + '</div><div class="siDesc">' + item.desc + '</div>' + lvlHtml + '</div>';
      const btn = document.createElement('button');
      btn.className = 'buyBtn';
      btn.textContent = maxed ? 'МАКС' : cost + ' 🪙';
      btn.disabled = maxed || save.coins < cost;
      btn.addEventListener('click', () => {
        if (spendCoins(cost)) {
          save.upgrades[item.id] = lvl + 1;
          persistSave();
          AudioSys.buy();
          unlockAch('shopper');
          if (item.id === 'speed' && upgradeLevel('speed') >= 3) unlockAch('runner');
          if (item.id === 'jump' && upgradeLevel('jump') >= 3) unlockAch('jumper');
          if (item.id === 'cap') {
            const capM = new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.8 });
            const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.44), capM);
            cap.position.y = 1.95;
            player.mesh.add(cap);
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.18), capM);
            visor.position.set(0, 1.92, 0.28);
            player.mesh.add(visor);
          }
          if (item.id === 'flash') { if (flashLight) flashLight.visible = true; }
          applySettings();
          refreshShop();
          updateCoinUI();
        } else AudioSys.deny();
      });
      div.appendChild(btn);
      list.appendChild(div);
    });
  }

  const DialogCtx = {
    stats: () => ({
      coins: save.coins,
      respect: save.respect,
      raceDone: !!save.flags.raceDone,
      chicagoKing: !!save.flags.chicagoKing
    }),
    setGuardQuest: () => { story.story.guard.quest = 'coins'; },
    addRespect: () => { save.respect++; persistSave(); },
    markRace: () => { save.flags.raceDone = true; persistSave(); },
    markKing: () => { save.flags.chicagoKing = true; persistSave(); },
    reward: (n) => { addCoins(n, true); },
    spendCoins: (n) => { spendCoins(n); },
    achieve: (id) => unlockAch(id)
  };

  let dlg = null;
  function openDialog(npcData) {
    if (!dlg) dlg = Dialogues.makeStory();
    if (story !== dlg) story = dlg;
    dialogueOpen = true;
    intentionalUnlock = true;
    document.exitPointerLock();
    npcData.talking = true;
    const nodeId = dlg.startNode(npcData.kind);
    showNode(nodeId, npcData);
    AudioSys.talk();
  }

  function showNode(nodeId, npcData) {
    const node = dlg.getNode(nodeId);
    if (!node) { closeDialog(npcData); return; }
    const st = DialogCtx.stats();
    if (node.onStart) node.onStart(DialogCtx, npcData);
    const meta = npcMeta(npcData.kind);
    $('dAvatar').textContent = meta.icon;
    $('dName').textContent = meta.name;
    $('dRole').textContent = meta.role;
    const text = typeof node.text === 'function' ? node.text(DialogCtx.stats()) : node.text;
    $('dText').textContent = text;
    const opts = typeof node.opts === 'function' ? node.opts(DialogCtx.stats()) : node.opts;
    const box = $('dOpts');
    box.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'dOpt';
      b.innerHTML = '<span class="dNum">' + (i + 1) + '.</span>' + o.t;
      b.addEventListener('click', () => chooseOption(o, nodeId, npcData));
      box.appendChild(b);
    });
    $('dialogUI').classList.remove('hidden');
    dlg.currentNpc = npcData;
  }

  function chooseOption(o, fromId, npcData) {
    AudioSys.click();
    if (o.next) showNode(o.next, npcData);
    else closeDialog(npcData);
  }

  function npcMeta(kind) {
    if (kind === 'guard') return { icon: '💼', name: 'Охранник', role: 'Сторож заброшки «Чикаго»' };
    if (kind === 'lesha') return { icon: '🧢', name: 'Лёха', role: 'Борзый пацан, третий по авторитету' };
    if (kind === 'vitalya') return { icon: '🎧', name: 'Витёк', role: 'Борзый пацан, знает все слухи' };
    return { icon: '🤓', name: 'Стас', role: 'Борзый пацан, умный (почти)' };
  }

  function closeDialog(npcData) {
    if (npcData) npcData.talking = false;
    dialogueOpen = false;
    $('dialogUI').classList.add('hidden');
    dlg.currentNpc = null;
    requestPlay();
  }

  function nearestInteractable() {
    let best = null, bestD = 1e9;
    npcs.forEach(n => {
      const d = n.mesh.position.distanceTo(playerCtl.pos);
      if (d < n.interactRadius && d < bestD) { best = n; bestD = d; }
    });
    return best;
  }

  function updateInteractHint() {
    hintTarget = dialogueOpen ? null : nearestInteractable();
    const hint = $('interactHint');
    if (hintTarget) {
      hint.classList.remove('hidden');
      hint.innerHTML = 'Нажми <b>E</b> — поговорить с «' + hintTarget.name + '»';
    } else hint.classList.add('hidden');
  }

  function tryInteract() {
    const target = nearestInteractable();
    if (!target) return;
    openDialog(target);
  }

  function initThree() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa6bfd8);

    camera = new THREE.PerspectiveCamera(store.fov, window.innerWidth / window.innerHeight, 0.1, 240);

    hemi = new THREE.HemisphereLight(0xbdd3ea, 0x4a4436, 0.85);
    scene.add(hemi);

    sun = new THREE.DirectionalLight(0xffe8c0, 1.15);
    sun.position.set(28, 42, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.camera.far = 130;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.add(sun.target);

    const skyGeo = new THREE.SphereGeometry(220, 24, 16);
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 16; skyCanvas.height = 256;
    const skyCtx = skyCanvas.getContext('2d');
    const skyGrd = skyCtx.createLinearGradient(0, 0, 0, 256);
    skyGrd.addColorStop(0, '#5e86b8');
    skyGrd.addColorStop(0.45, '#9fc2e0');
    skyGrd.addColorStop(0.8, '#d8e2ea');
    skyGrd.addColorStop(1, '#e8e0d0');
    skyCtx.fillStyle = skyGrd;
    skyCtx.fillRect(0, 0, 16, 256);
    const skyMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, fog: false });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    scene.add(sky);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 7; i++) {
      const cl = new THREE.Group();
      const blobs = 3 + (Math.random() * 3 | 0);
      for (let b = 0; b < blobs; b++) {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 + Math.random() * 2.4, 0), cloudMat);
        blob.position.set(b * 2.4 - blobs, Math.random() * 1.2, Math.random() * 1.6 - 0.8);
        cl.add(blob);
      }
      cl.position.set(Math.random() * 160 - 80, 38 + Math.random() * 14, Math.random() * 160 - 80);
      scene.add(cl);
    }

    world = World.build(scene, renderer, store);
    player = Entities.createPlayer(0, 24);
    scene.add(player.mesh);

    const guardSpot = [world.DOOR.x, world.BLD.z + world.BLD.d / 2 + 1.2];
    npcs.push(Entities.createNPC('guard', guardSpot[0], guardSpot[1]));
    const B = world.BLD;
    npcs.push(Entities.createNPC('lesha', B.x - 6, B.z - 6));
    npcs.push(Entities.createNPC('vitalya', B.x + 5, B.z - 4));
    npcs.push(Entities.createNPC('stas', B.x + 1, B.z - 9));
    npcs.forEach(n => scene.add(n.mesh));

    flashLight = new THREE.PointLight(0xfff4d8, 0, 14, 2);
    scene.add(flashLight);
    flashMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x33363c, roughness: 0.6, metalness: 0.5 })
    );

    buildParticles();
    spawnCoins();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function updatePlayer(dt) {
    const run = keys['shiftleft'] || keys['shiftright'];
    const speed = playerSpeed() * (run ? 1.65 : 1);
    let ix = 0, iz = 0;
    if (keys['keyw'] || keys['arrowup']) iz -= 1;
    if (keys['keys'] || keys['arrowdown']) iz += 1;
    if (keys['keya'] || keys['arrowleft']) ix -= 1;
    if (keys['keyd'] || keys['arrowright']) ix += 1;
    const moving = (ix !== 0 || iz !== 0) && !dialogueOpen && !paused;
    let dirX = 0, dirZ = 0;
    if (moving) {
      const len = Math.hypot(ix, iz);
      ix /= len; iz /= len;
      const sin = Math.sin(yaw.v), cos = Math.cos(yaw.v);
      dirX = ix * cos + iz * sin;
      dirZ = -ix * sin + iz * cos;
      playerCtl.pos.x += dirX * speed * dt;
      playerCtl.pos.z += dirZ * speed * dt;
      World.collide(playerCtl.pos, playerCtl.radius);
      playerCtl.stepT += dt * (run ? 2.2 : 1);
      if (playerCtl.stepT > 0.38) { playerCtl.stepT = 0; AudioSys.step(); }
      player.walkPhase += dt * (run ? 11 : 7);
    }
    if (keys['space'] && playerCtl.onGround && !dialogueOpen && !paused) {
      playerCtl.velY = playerJump();
      playerCtl.onGround = false;
      AudioSys.jump();
    }
    if (!playerCtl.onGround) {
      playerCtl.velY -= 16 * dt;
      playerCtl.pos.y += playerCtl.velY * dt;
      let landed = false;
      for (const c of World.colliders || []) {
        if (c.maxY <= 0.3 || c.isOuter) continue;
        if (c.maxY <= 1.3 && playerCtl.pos.y >= c.maxY - 0.25 &&
            playerCtl.pos.x > c.minX + 0.3 && playerCtl.pos.x < c.maxX - 0.3 &&
            playerCtl.pos.z > c.minZ + 0.3 && playerCtl.pos.z < c.maxZ - 0.3) {
          if (playerCtl.pos.y <= c.maxY && playerCtl.velY <= 0) {
            playerCtl.pos.y = c.maxY;
            playerCtl.velY = 0;
            playerCtl.onGround = true;
            landed = true;
            unlockAch('jump_master');
          }
        }
      }
      if (!landed && playerCtl.pos.y <= 0) {
        playerCtl.pos.y = 0;
        playerCtl.velY = 0;
        playerCtl.onGround = true;
      }
    }
    player.mesh.position.set(playerCtl.pos.x, playerCtl.pos.y, playerCtl.pos.z);
    Entities.animateWalk(player, moving, dt, run ? 1.4 : 1, !playerCtl.onGround);
    player.mesh.position.y = playerCtl.pos.y + (playerCtl.onGround ? (player.mesh.userData._bobY || 0) : 0);
    if (moving) {
      const targetAngle = Math.atan2(dirX, dirZ);
      let diff = targetAngle - player.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.mesh.rotation.y += Math.min(1, dt * 10) * diff;
    }
    if (!save.flags.inside) {
      const zone = World.zoneAt(playerCtl.pos);
      if (zone === 'inside') { save.flags.inside = true; persistSave(); unlockAch('inside'); }
    }
  }

  function updateCamera(dt) {
    const smooth = store.smoothing ? 14 : 60;
    const sens = 0.0022 * store.sensitivity;
    yaw.v -= mouseDX * sens;
    const inv = store.invertY ? -1 : 1;
    pitch.v += mouseDY * sens * inv;
    pitch.v = Math.max(-0.55, Math.min(0.85, pitch.v));
    mouseDX = 0; mouseDY = 0;

    const px = playerCtl.pos.x, pz = playerCtl.pos.z;
    const eyeH = 1.62 + playerCtl.pos.y;
    const dist = 4.2;
    let cx = px + Math.sin(yaw.v) * Math.cos(pitch.v) * dist;
    let cz = pz + Math.cos(yaw.v) * Math.cos(pitch.v) * dist;
    let cy = eyeH + Math.sin(pitch.v) * dist + 0.35;

    if (camInit) {
      camera.position.x += (cx - camera.position.x) * Math.min(1, dt * smooth);
      camera.position.y += (cy - camera.position.y) * Math.min(1, dt * smooth);
      camera.position.z += (cz - camera.position.z) * Math.min(1, dt * smooth);
    } else {
      camera.position.set(cx, cy, cz);
      camInit = true;
    }

    const minY = playerCtl.pos.y + 0.55;
    if (camera.position.y < minY) camera.position.y = minY;

    const lx = px - Math.sin(yaw.v) * 3;
    const lz = pz - Math.cos(yaw.v) * 3;
    const ly = eyeH + Math.tan(pitch.v) * 3 + 0.3;
    camera.lookAt(lx, ly, lz);

    const inside = World.zoneAt(playerCtl.pos) === 'inside';
    const amb = inside ? 0.55 : 1;
    sun.intensity = 1.15 * amb;
    hemi.intensity = 0.85 * amb;
  }

  function updateNPCs(dt) {
    const INSIDE = world.INSIDE;
    npcs.forEach(n => {
      let moving = false;
      if (n.talking) {
        Entities.moveNPC(n, dt, playerCtl.pos, INSIDE);
        return;
      }
      if (n.mesh.position.distanceTo(n.target) >= 0.4) {
        const dir = new THREE.Vector3().subVectors(n.target, n.mesh.position);
        dir.y = 0; dir.normalize();
        n.mesh.position.addScaledVector(dir, n.speed * dt);
        if (n.kind !== 'guard') {
          n.mesh.position.x = Math.max(INSIDE.minX, Math.min(INSIDE.maxX, n.mesh.position.x));
          n.mesh.position.z = Math.max(INSIDE.minZ, Math.min(INSIDE.maxZ, n.mesh.position.z));
        }
        moving = true;
        n.walkPhase += dt * (n.kind === 'guard' ? 6 : 7);
        Entities.turnTo(n, n.target.x, n.target.z, dt, 6);
      } else {
        n.waitT -= dt;
        if (n.waitT <= 0) {
          let nx, nz;
          if (n.kind === 'guard') {
            nx = n.home.x + Math.random() * 6 - 3;
            nz = n.home.z + Math.random() * 4 - 2;
          } else {
            nx = INSIDE.minX + Math.random() * (INSIDE.maxX - INSIDE.minX);
            nz = INSIDE.minZ + Math.random() * (INSIDE.maxZ - INSIDE.minZ);
          }
          n.target.set(nx, 0, nz);
          n.waitT = Math.random() * 4 + 2;
        }
      }
      if (n.mesh.position.distanceTo(playerCtl.pos) < 5) {
        Entities.turnTo(n, playerCtl.pos.x, playerCtl.pos.z, dt, 3);
      }
      Entities.animateWalk(n, moving, dt, 1);
    });
  }

  function updateCoins(dt, t) {
    const magnet = 1.6 + upgradeLevel('magnet') * 1.6;
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.mesh.rotation.y = t * 2 + c.spin;
      c.mesh.position.y = 0.8 + Math.sin(t * 2.5 + c.spin) * 0.1;
      const d = c.mesh.position.distanceTo(playerCtl.pos);
      if (d < magnet && d > 0.1) {
        const pull = new THREE.Vector3().subVectors(playerCtl.pos, c.mesh.position);
        pull.y = 0;
        pull.normalize().multiplyScalar(Math.min(8, 26 / d) * dt);
        c.mesh.position.add(pull);
      }
      if (d < 0.8) {
        scene.remove(c.mesh);
        coins.splice(i, 1);
        addCoins(1, false);
      }
    }
  }

  function updateParticles(dt) {
    if (!particles || !particles.visible) return;
    const pos = particles.geometry.attributes.position;
    const arr = pos.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= dt * 0.35;
      arr[i] += Math.sin(arr[i + 2] * 0.5 + performance.now() * 0.0002) * dt * 0.2;
      if (arr[i + 1] < 0.1) {
        arr[i + 1] = 8;
        arr[i] = playerCtl.pos.x + Math.random() * 60 - 30;
        arr[i + 2] = playerCtl.pos.z + Math.random() * 50 - 30;
      }
    }
    pos.needsUpdate = true;
  }

  function updateFlash(dt) {
    if (!flashLight || !(save.upgrades.flash > 0)) return;
    const lvl = upgradeLevel('flash');
    flashLight.intensity = 0.9 + lvl * 0.3;
    flashLight.distance = 10 + lvl * 4;
    const dir = new THREE.Vector3(-Math.sin(yaw.v), 0, -Math.cos(yaw.v));
    flashLight.position.set(
      playerCtl.pos.x - dir.x * 0.6,
      1.5 + playerCtl.pos.y,
      playerCtl.pos.z - dir.z * 0.6
    );
  }

  function updateHUD() {
    const zone = World.zoneAt(playerCtl.pos);
    $('compassText').textContent = zone === 'inside' ? 'внутри «Чикаго»' : zone === 'yard' ? 'двор заброшки' : 'улица у заброшки';
  }

  function tick() {
    requestAnimationFrame(tick);
    const now = performance.now();
    let dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    fpsAcc += dt; fpsFrames++;
    if (fpsAcc >= 0.5) {
      fpsVal = Math.round(fpsFrames / fpsAcc);
      fpsAcc = 0; fpsFrames = 0;
      if (store.showFps) $('fpsVal').textContent = fpsVal;
    }
    if (!running) { if (renderer) renderer.render(scene, camera); return; }
    if (paused) { renderer.render(scene, camera); return; }
    const t = now / 1000;
    if (!dialogueOpen) updatePlayer(dt);
    updateNPCs(dt);
    updateCoins(dt, t);
    updateParticles(dt);
    updateFlash(dt);
    updateCamera(dt);
    updateInteractHint();
    updateHUD();
    renderer.render(scene, camera);
  }

  function startGame() {
    $('titleScreen').classList.add('hidden');
    $('loadingScreen').classList.remove('hidden');
    setTimeout(() => {
      $('loadBar').style.width = '30%';
      $('loadText').textContent = 'СТРОИМ ЗДАНИЕ «ЧИКАГО»…';
      setTimeout(() => {
        $('loadBar').style.width = '65%';
        $('loadText').textContent = 'РАССТАВЛЯЕМ ЯЩИКИ И БОЧКИ…';
        setTimeout(() => {
          $('loadBar').style.width = '100%';
          $('loadText').textContent = 'ЗАПУСК…';
          setTimeout(() => {
            $('loadingScreen').classList.add('hidden');
            $('hud').classList.remove('hidden');
            running = true;
            lastT = performance.now();
            requestPlay();
            AudioSys.unlock();
            AudioSys.ambient();
            unlockAch('first_steps');
            updateCoinUI();
            if (save && save.upgrades.cap > 0) {
              const capM = new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.8 });
              const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.44), capM);
              cap.position.y = 1.95;
              player.mesh.add(cap);
            }
          }, 350);
        }, 420);
      }, 420);
    }, 60);
  }

  function openModal(id) {
    if (running && !paused && !modalOpen) setPaused(true);
    if (id === 'shopModal') refreshShop();
    if (id === 'achModal') refreshAchList();
    if (id === 'settingsModal') syncSettingsUI();
    $(id).classList.remove('hidden');
    modalOpen = id;
    AudioSys.click();
  }
  function closeModals() {
    ['shopModal', 'achModal', 'settingsModal'].forEach(id => $(id).classList.add('hidden'));
    modalOpen = null;
    AudioSys.click();
  }

  function setPaused(v) {
    paused = v;
    $('pauseOverlay').classList.toggle('hidden', !v);
    if (v && locked) {
      intentionalUnlock = true;
      document.exitPointerLock();
    }
  }

  function requestPlay() {
    if (!running || dialogueOpen || modalOpen) return;
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  }

  function syncSettingsUI() {
    document.querySelectorAll('#segQuality button').forEach(b => b.classList.toggle('on', b.dataset.q === store.quality));
    $('tglShadows').classList.toggle('on', store.shadows);
    $('tglFog').classList.toggle('on', store.fog);
    $('tglParticles').classList.toggle('on', store.particles);
    $('tglSmoothing').classList.toggle('on', store.smoothing);
    $('tglInvertY').classList.toggle('on', store.invertY);
    $('tglFps').classList.toggle('on', store.showFps);
    $('sensSlider').value = store.sensitivity;
    $('fovSlider').value = store.fov;
    $('volSlider').value = Math.round(store.volume * 100);
    $('fpsBox').classList.toggle('hidden', !store.showFps);
  }

  function bindUI() {
    $('btnPlay').addEventListener('click', () => { AudioSys.unlock(); startGame(); });
    $('btnShopTitle').addEventListener('click', () => openModal('shopModal'));
    $('btnAchTitle').addEventListener('click', () => openModal('achModal'));
    $('btnSettingsTitle').addEventListener('click', () => openModal('settingsModal'));
    $('btnShop').addEventListener('click', () => openModal('shopModal'));
    $('btnAch').addEventListener('click', () => openModal('achModal'));
    $('btnSettings').addEventListener('click', () => openModal('settingsModal'));
    $('btnResume').addEventListener('click', () => { setPaused(false); requestPlay(); });
    $('btnShopPause').addEventListener('click', () => openModal('shopModal'));
    $('btnAchPause').addEventListener('click', () => openModal('achModal'));
    $('btnSettingsPause').addEventListener('click', () => openModal('settingsModal'));

    document.querySelectorAll('.modalClose').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      closeModals();
      if (!paused) requestPlay();
    }));
    document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => {
      if (e.target === m) {
        closeModals();
        if (!paused) requestPlay();
      }
    }));

    document.querySelectorAll('#segQuality button').forEach(b => b.addEventListener('click', () => {
      store.quality = b.dataset.q;
      persistSettings();
      applySettings();
      AudioSys.click();
    }));
    const binds = [['tglShadows', 'shadows'], ['tglFog', 'fog'], ['tglParticles', 'particles'],
      ['tglSmoothing', 'smoothing'], ['tglInvertY', 'invertY'], ['tglFps', 'showFps']];
    binds.forEach(([elId, key]) => {
      $(elId).addEventListener('click', () => {
        store[key] = !store[key];
        persistSettings();
        applySettings();
        AudioSys.click();
      });
    });
    $('sensSlider').addEventListener('input', (e) => { store.sensitivity = parseFloat(e.target.value); persistSettings(); });
    $('fovSlider').addEventListener('input', (e) => { store.fov = parseInt(e.target.value, 10); persistSettings(); applySettings(); });
    $('volSlider').addEventListener('input', (e) => { store.volume = parseInt(e.target.value, 10) / 100; persistSettings(); applySettings(); });
    $('resetSaveBtn').addEventListener('click', () => {
      save = freshSave();
      persistSave();
      updateCoinUI();
      refreshShop();
      refreshAchList();
      AudioSys.deny();
    });

    document.addEventListener('pointerlockchange', () => {
      locked = document.pointerLockElement === canvas;
      if (locked) {
        if (paused) setPaused(false);
      } else if (running && !dialogueOpen && !modalOpen && !intentionalUnlock) {
        setPaused(true);
      }
      intentionalUnlock = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (locked && !dialogueOpen && !modalOpen && !paused) {
        mouseDX += e.movementX;
        mouseDY += e.movementY;
      }
    });

    document.addEventListener('keydown', (e) => {
      const code = e.code.toLowerCase();
      if (e.key === 'Escape' || code === 'escape') {
        if (dialogueOpen && dlg && dlg.currentNpc) { closeDialog(dlg.currentNpc); return; }
        if (modalOpen) { closeModals(); if (!paused) requestPlay(); return; }
        if (running) {
          if (paused) { setPaused(false); requestPlay(); }
          else setPaused(true);
        }
        return;
      }
      keys[code] = true;
      if (dialogueOpen && dlg && dlg.currentNpc) {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 4) {
          const buttons = document.querySelectorAll('#dOpts .dOpt');
          if (buttons[n - 1]) buttons[n - 1].click();
        }
        return;
      }
      if (modalOpen) return;
      if (code === 'keye' && running && !paused) tryInteract();
      if (code === 'keym' && running && !paused) openModal('shopModal');
      if (code === 'space') e.preventDefault();
    });
    document.addEventListener('keyup', (e) => { keys[e.code.toLowerCase()] = false; });

    $('pauseOverlay').addEventListener('click', (e) => {
      if (e.target === $('pauseOverlay')) { setPaused(false); requestPlay(); }
    });

    canvas.addEventListener('mousedown', () => {
      if (running && !dialogueOpen && !modalOpen && !paused) requestPlay();
    });

    window.addEventListener('beforeunload', persistSave);

    const info = save
      ? 'Сохранение: ' + save.coins + ' монет, достижений: ' + Object.keys(save.ach).length
      : 'Сохранение: новое приключение';
    $('saveInfo').textContent = info;
  }

  loadAll();
  if (!save) save = freshSave();
  story = Dialogues.makeStory();
  dlg = story;
  initThree();
  applySettings();
  bindUI();
  updateCoinUI();
  if (save.pos) {
    playerCtl.pos.set(save.pos.x, 0, save.pos.z);
  }
  tick();
})();
