'use strict';
const Tex = (() => {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function noiseOverlay(x, amount, alpha) {
    const w = x.canvas.width, h = x.canvas.height;
    for (let i = 0; i < amount; i++) {
      const px = Math.random() * w, py = Math.random() * h;
      const v = Math.random() * 0.14 * alpha;
      x.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + v + ')' : 'rgba(0,0,0,' + v + ')';
      x.fillRect(px, py, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
  }

  function brick() {
    const c = makeCanvas(512, 512), x = c.getContext('2d');
    x.fillStyle = '#8e4435';
    x.fillRect(0, 0, 512, 512);
    const bw = 96, bh = 34, gap = 6;
    const cols = ['#93483a', '#8a4032', '#9c4f3f', '#82392c', '#964739', '#7e3629'];
    let y = 0, row = 0;
    while (y < 512) {
      let off = (row % 2) * (bw / 2 + gap / 2);
      let px = -off;
      while (px < 512) {
        x.fillStyle = cols[(Math.random() * cols.length) | 0];
        x.fillRect(px + gap / 2, y + gap / 2, bw - gap, bh - gap);
        x.fillStyle = 'rgba(0,0,0,0.08)';
        x.fillRect(px + gap / 2, y + gap / 2 + bh - gap - 3, bw - gap, 3);
        px += bw + gap;
      }
      y += bh + gap;
      row++;
    }
    const grd = x.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, 'rgba(30,25,20,0.22)');
    grd.addColorStop(0.5, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(25,20,15,0.30)');
    x.fillStyle = grd;
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      const sx = Math.random() * 512, sy = Math.random() * 512;
      const g2 = x.createRadialGradient(sx, sy, 2, sx, sy, 20 + Math.random() * 36);
      g2.addColorStop(0, 'rgba(40,32,26,0.35)');
      g2.addColorStop(1, 'rgba(40,32,26,0)');
      x.fillStyle = g2;
      x.fillRect(sx - 60, sy - 60, 120, 120);
    }
    noiseOverlay(x, 3500, 1);
    return c;
  }

  function asphalt() {
    const c = makeCanvas(512, 512), x = c.getContext('2d');
    x.fillStyle = '#4d4a46';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2400; i++) {
      const g = 55 + Math.random() * 50;
      x.fillStyle = 'rgba(' + g + ',' + (g - 3) + ',' + (g - 8) + ',0.5)';
      x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 4, 1 + Math.random() * 4);
    }
    for (let i = 0; i < 16; i++) {
      const sx = Math.random() * 512, sy = Math.random() * 512;
      const g2 = x.createRadialGradient(sx, sy, 4, sx, sy, 30 + Math.random() * 50);
      g2.addColorStop(0, 'rgba(60,70,45,0.18)');
      g2.addColorStop(1, 'rgba(60,70,45,0)');
      x.fillStyle = g2;
      x.fillRect(sx - 90, sy - 90, 180, 180);
    }
    for (let i = 0; i < 5; i++) {
      x.strokeStyle = 'rgba(30,28,25,0.5)';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(Math.random() * 512, Math.random() * 512);
      x.lineTo(Math.random() * 512, Math.random() * 512);
      x.stroke();
    }
    return c;
  }

  function dirt() {
    const c = makeCanvas(512, 512), x = c.getContext('2d');
    x.fillStyle = '#6b5a44';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 45; i++) {
      const sx = Math.random() * 512, sy = Math.random() * 512, r = 20 + Math.random() * 80;
      const g2 = x.createRadialGradient(sx, sy, 2, sx, sy, r);
      const tone = Math.random();
      if (tone < 0.35) g2.addColorStop(0, 'rgba(96,82,60,0.55)');
      else if (tone < 0.7) g2.addColorStop(0, 'rgba(82,72,52,0.5)');
      else g2.addColorStop(0, 'rgba(112,96,66,0.45)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g2;
      x.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    for (let i = 0; i < 700; i++) {
      const g = 70 + Math.random() * 45;
      x.fillStyle = 'rgba(' + g + ',' + (g - 12) + ',' + (g - 30) + ',0.4)';
      x.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 1 + Math.random() * 3);
    }
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = 'rgba(88,102,48,0.3)';
      x.lineWidth = 1;
      x.beginPath();
      const gx = Math.random() * 512, gy = Math.random() * 512;
      x.moveTo(gx, gy);
      x.lineTo(gx + Math.random() * 10 - 5, gy - 4 - Math.random() * 6);
      x.stroke();
    }
    noiseOverlay(x, 2500, 1);
    return c;
  }

  function concrete() {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#9a978f';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const g = 130 + Math.random() * 50;
      x.fillStyle = 'rgba(' + g + ',' + g + ',' + (g - 6) + ',0.35)';
      x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    for (let i = 0; i < 8; i++) {
      const sx = Math.random() * 256, sy = Math.random() * 256;
      const g2 = x.createRadialGradient(sx, sy, 1, sx, sy, 12 + Math.random() * 20);
      g2.addColorStop(0, 'rgba(60,58,52,0.3)');
      g2.addColorStop(1, 'rgba(60,58,52,0)');
      x.fillStyle = g2;
      x.fillRect(sx - 40, sy - 40, 80, 80);
    }
    noiseOverlay(x, 1200, 1);
    return c;
  }

  function plank() {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#5d4529';
    x.fillRect(0, 0, 256, 256);
    const ph = 36;
    for (let y = 0; y < 256; y += ph) {
      const shade = 0.85 + Math.random() * 0.3;
      const base = [93 + (Math.random() * 24 - 12), 69 + (Math.random() * 18 - 9), 41 + (Math.random() * 12 - 6)];
      x.fillStyle = 'rgb(' + (base[0] * shade | 0) + ',' + (base[1] * shade | 0) + ',' + (base[2] * shade | 0) + ')';
      x.fillRect(0, y, 256, ph - 2);
      for (let i = 0; i < 26; i++) {
        x.strokeStyle = 'rgba(50,34,18,0.3)';
        x.lineWidth = 1;
        x.beginPath();
        const ly = y + Math.random() * (ph - 4);
        x.moveTo(0, ly);
        x.bezierCurveTo(80, ly + Math.random() * 3 - 1.5, 170, ly + Math.random() * 3 - 1.5, 256, ly);
        x.stroke();
      }
      x.fillStyle = 'rgba(30,20,10,0.6)';
      x.fillRect(0, y + ph - 2, 256, 2);
    }
    return c;
  }

  function corrugated() {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#6e757a';
    x.fillRect(0, 0, 256, 256);
    for (let px = 0; px < 256; px += 16) {
      const grd = x.createLinearGradient(px, 0, px + 16, 0);
      grd.addColorStop(0, 'rgba(0,0,0,0.3)');
      grd.addColorStop(0.5, 'rgba(255,255,255,0.12)');
      grd.addColorStop(1, 'rgba(0,0,0,0.3)');
      x.fillStyle = grd;
      x.fillRect(px, 0, 16, 256);
    }
    for (let i = 0; i < 40; i++) {
      const sx = Math.random() * 256, sy = Math.random() * 256;
      const g2 = x.createRadialGradient(sx, sy, 1, sx, sy, 10 + Math.random() * 24);
      g2.addColorStop(0, 'rgba(120,70,40,0.35)');
      g2.addColorStop(1, 'rgba(120,70,40,0)');
      x.fillStyle = g2;
      x.fillRect(sx - 40, sy - 40, 80, 80);
    }
    return c;
  }

  function graffiti() {
    const c = makeCanvas(512, 256), x = c.getContext('2d');
    x.clearRect(0, 0, 512, 256);
    const words = ['ЧИКАГО', 'БОГДАН', 'ЖЭ-5', 'СТОЙ'];
    const cols = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#e84393'];
    words.forEach((w) => {
      x.save();
      x.translate(30 + Math.random() * 340, 40 + Math.random() * 140);
      x.rotate(Math.random() * 0.3 - 0.15);
      x.font = '900 ' + (34 + Math.random() * 22) + 'px Arial';
      const col = cols[(Math.random() * cols.length) | 0];
      x.fillStyle = col;
      x.strokeStyle = 'rgba(0,0,0,0.55)';
      x.lineWidth = 8;
      x.strokeText(w, 0, 0);
      x.fillText(w, 0, 0);
      x.strokeStyle = 'rgba(255,255,255,0.35)';
      x.lineWidth = 2;
      x.strokeText(w, 2, -2);
      x.restore();
    });
    x.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 8; i++) {
      x.lineWidth = 2 + Math.random() * 3;
      x.beginPath();
      x.arc(Math.random() * 512, Math.random() * 256, 8 + Math.random() * 24, 0, Math.PI * 2);
      x.stroke();
    }
    return c;
  }

  function woodCrate() {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#8a6a3a';
    x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#5e4522';
    x.lineWidth = 10;
    x.strokeRect(5, 5, 118, 118);
    x.beginPath();
    x.moveTo(5, 5); x.lineTo(123, 123);
    x.moveTo(123, 5); x.lineTo(5, 123);
    x.stroke();
    x.fillStyle = 'rgba(0,0,0,0.25)';
    x.fillRect(5, 60, 118, 8);
    noiseOverlay(x, 500, 1);
    return c;
  }

  function toTex(canvas, repeat, aniso) {
    const t = new THREE.CanvasTexture(canvas);
    if (repeat) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    t.anisotropy = aniso || 4;
    return t;
  }

  const api = {
    get(name, repeat, aniso) {
      const key = name + '|' + (repeat ? repeat.join(',') : '');
      if (!cache[key]) {
        const gens = { brick, asphalt, dirt, concrete, plank, corrugated, graffiti, woodCrate };
        if (!gens[name]) return null;
        cache[key] = toTex(gens[name](), repeat, aniso);
      }
      return cache[key];
    },
    graffitiCanvas: graffiti
  };
  return api;
})();
