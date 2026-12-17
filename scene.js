function addLeaf(origin, axis, L) {
  const fr = frame(origin, axis);
  addTepal(
    fr,
    {
      L,
      W: L * 0.135, // Más estrechas y lanceoladas como hojas reales de tulipán
      az: 0,
      phi0: rnd(0.45, 0.65),
      cup: rnd(0.14, 0.24),
      lip: rnd(0.35, 0.55), // Punta arqueada elegantemente hacia afuera
      tw: rnd(-0.22, 0.22),
      bend: rnd(-0.06, 0.06),
      k: 0.32,
      ruf: 0.10,
      fr: 7,
      ph: rnd(0, TAU)
    },
    'leaf',
    5800,
    90,
    0
  );
}

function addBud(center, axis, L) {
  const fr = frame(center, axis);
  const nBud = Math.round(9000 * DENSITY);

  for (let i = 0; i < nBud; i++) {
    const s = rand();
    const th = rnd(0, TAU);
    const seam = Math.cos(3 * th);
    const rad = 0.24 * L * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.66)), 0.74) * (1 + 0.08 * seam);
    const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
    let n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.22 - s * 0.45]));
    if (n[2] < 0) n = n.map(x => -x);

    let c = mix3([0.32, 0.54, 0.20], [0.88, 0.34, 0.48], smooth(0.30, 0.90, s));
    if (seam < -0.72) c = mix3(c, [0.24, 0.42, 0.16], 0.55);
    const sh = (0.32 + 0.8 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])) * rnd(0.85, 1.15);

    put(PTS, p, c.map(x => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
    if (i % 14 === 0) surfSamples.push(p);
    if (i % 22 === 0) {
      const d = fr.dir(norm([
        Math.cos(th) + rnd(-0.4, 0.4),
        Math.sin(th) + rnd(-0.4, 0.4),
        rnd(-0.3, 0.5)
      ])).map(x => x * L * rnd(0.02, 0.05));
      const seed = rand();
      put(HAIR, p, [0.86, 0.88, 0.60], d, seed, 0);
      put(HAIR, p, [1, 0.98, 0.92], d, seed, 1);
    }
  }
}

function addStem(a, ctrl, b, rad) {
  const nStem = Math.round(4200 * DENSITY);

  for (let i = 0; i < nStem; i++) {
    const t = rand();
    const m = 1 - t;
    const th = rnd(0, TAU);
    const c = [0, 1, 2].map(q => m * m * a[q] + 2 * m * t * ctrl[q] + t * t * b[q]);
    const n = [Math.cos(th), 0, Math.sin(th)];
    const p = [c[0] + n[0] * rad, c[1], c[2] + n[2] * rad];
    const sh = (0.26 + 0.75 * Math.max(0, n[0] * LIGHT[0] + Math.abs(n[2]) * LIGHT[2])) * rnd(0.8, 1.15);

    put(PTS, p, [0.24 * sh, 0.46 * sh, 0.20 * sh], [0, 0, 0], rand(), 0);
    if (i % 40 === 0) surfSamples.push(p);
  }
}

function buildScene() {
  const grip = [0.0, -1.42, 0.0];
  const flowers = [];
  const buds = [];

  // 1. Corona central superior (una bien cerrada y una abierta)
  flowers.push({ c: [-0.20, 1.24,  0.16], a: [-0.14, 0.94,  0.30], L: 0.92, open: -0.04, pal: 0 });
  flowers.push({ c: [ 0.22, 1.20, -0.18], a: [ 0.15, 0.93, -0.32], L: 0.90, open:  0.20, pal: 2 });

  // 2. Anillo alto (alterna cerrada y abierta)
  const topPals = new Array(0, 1, 2, 0, 1, 2);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * TAU + 0.52;
    const rad = 0.70;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = 0.84 + rnd(-0.06, 0.06);
    const isOpen = i % 2 === 1;
    flowers.push({
      c: [x, y, z],
      a: norm([x * 0.85, 0.84, z * 0.85]),
      L: 0.92,
      open: isOpen ? 0.20 : -0.04,
      pal: topPals[i]
    });
  }

  // 3. Anillo medio-inferior (alterna bien abiertas y cerradas en 360°)
  const midPals = new Array(0, 2, 3, 1, 0, 2, 4, 1);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU + Math.PI * 0.5;
    const rad = 1.04;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = 0.26 + rnd(-0.07, 0.07);
    const isGold = midPals[i] >= 3;
    const isOpen = i % 2 === 0;
    flowers.push({
      c: [x, y, z],
      a: norm([x, isGold ? 0.34 : 0.48, z]),
      L: isGold ? 0.88 : 0.94,
      open: isGold ? 0.24 : (isOpen ? 0.22 : -0.04),
      pal: midPals[i]
    });
  }

// Capullos
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * TAU + 0.4;
    const rad = 0.42;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    buds.push({
      c: [x, 1.42, z],
      a: norm([x * 0.42, 0.95, z * 0.42]),
      L: 0.62
    });
  }

  // Tallos 
  for (const f of [...flowers, ...buds]) {
    const ax = norm(f.a);
    const neck = [
      f.c[0] * 0.52 - ax[0] * 0.24,
      f.c[1] - ax[1] * 0.55 - 0.25,
      f.c[2] * 0.52 - ax[2] * 0.24
    ];
    addStem(f.c, neck, grip, 0.023);

    const foot = [
      -f.c[0] * 0.26,
      -2.40,
      -f.c[2] * 0.26
    ];
    addStem(grip, [0, -1.90, 0], foot, 0.022);
  }

  // hojas
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * TAU + 0.1;
    const outer = i % 2 === 0;
    const ox = Math.cos(ang) * (outer ? 0.22 : 0.15);
    const oz = Math.sin(ang) * (outer ? 0.22 : 0.15);
    const dir = norm([
      Math.cos(ang) * (outer ? 0.72 : 0.48),
      outer ? 0.68 : 0.86,
      Math.sin(ang) * (outer ? 0.72 : 0.48)
    ]);
    addLeaf([ox, outer ? -1.05 : -0.92, oz], dir, outer ? 1.48 : 1.38);
  }

  for (const b of buds) {
    addBud(b.c, b.a, b.L);
  }
  for (const f of flowers) {
    addTulip(f.c, f.a, f.L, { open: f.open, n: 5400, pal: f.pal });
  }


  const bins = new Map();
  const bh = 0.026;
  surfSamples.forEach((p, i) => {
    const k = Math.floor(p[1] / bh);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(i);
  });

  const maxConn = Math.round(4200 * DENSITY);
  let made = 0;
  let guard = 0;
  while (made < maxConn && guard++ < 250000) {
    const a = surfSamples[(rand() * surfSamples.length) | 0];
    const row = bins.get(Math.floor(a[1] / bh) + ((rand() * 3) | 0) - 1);
    if (!row) continue;

    const b = surfSamples[row[(rand() * row.length) | 0]];
    const d3 = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d3 < 0.22 || d3 > 0.80) continue;

    const g = rnd(0.22, 0.65);
    const col = [g, g * 0.95, g * 0.93];
    put(CONN, a, col, [0, 0, 0], rand(), 0);
    put(CONN, b, col, [0, 0, 0], rand(), 0);
    made++;
  }
}

const POLLEN = [];

function addPollen() {
  const count = Math.round(620 * DENSITY);
  for (let i = 0; i < count; i++) {
    const angle = rnd(0, TAU);
    const radius = rnd(0.22, 2.25);
    const pos = [
      Math.cos(angle) * radius,
      rnd(-2.2, 2.1),
      Math.sin(angle) * radius * 0.95
    ];

  
    const isHeart = rand() < 0.22;
    let col;

    if (isHeart) {
      col = rand() < 0.65 ? [0.92, 0.06, 0.24] : [0.72, 0.02, 0.18];
    } else {
      const r = rand();
      if (r < 0.55) col = [1.0, 0.76, 0.18];      // Oro intenso
      else if (r < 0.85) col = [0.95, 0.35, 0.48]; // Destello carmesí
      else col = [1.0, 0.88, 0.55];               // Chispa cálida
    }

    const drift = [rnd(-0.12, 0.12), rnd(0.06, 0.22), rnd(-0.12, 0.12)];
    put(POLLEN, pos, col, drift, rand(), isHeart ? 2.0 : 1.0);
  }
}

buildScene();
addPollen();