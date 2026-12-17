const PALETTES = [
  // 0: Carmesí clásico profundo
  { base: [0.78, 0.04, 0.22], mid: [0.94, 0.24, 0.44], rim: [1.0, 0.84, 0.88], deep: [0.35, 0.01, 0.10] },
  // 1: Rubí aterciopelado oscuro
  { base: [0.58, 0.02, 0.16], mid: [0.85, 0.12, 0.32], rim: [0.98, 0.68, 0.78], deep: [0.24, 0.00, 0.07] },
  // 2: Carmesí cálido con destellos dorados (tipo Rembrandt)
  { base: [0.82, 0.09, 0.24], mid: [0.96, 0.46, 0.28], rim: [1.0, 0.88, 0.56], deep: [0.40, 0.02, 0.12] },
  // 3: Dorado miel con vetas carmesí
  { base: [0.92, 0.64, 0.14], mid: [0.88, 0.24, 0.36], rim: [1.0, 0.92, 0.68], deep: [0.45, 0.12, 0.08] },
  // 4: Ámbar dorado luminoso
  { base: [0.96, 0.76, 0.22], mid: [0.94, 0.48, 0.26], rim: [1.0, 0.95, 0.78], deep: [0.52, 0.24, 0.06] }
];

const C = {
  indigo: [0.10, 0.02, 0.18],
  gold: [0.98, 0.82, 0.22],
  leafD: [0.09, 0.24, 0.11],
  leafL: [0.28, 0.48, 0.30]
};

function tulipSurface(o) {
  const N = 140;
  const R = new Float32Array(N + 1);
  const Zt = new Float32Array(N + 1);
  const PH = new Float32Array(N + 1);
  let r = 0.04 * o.L;
  let z = 0;

  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const ph = o.phi0 - o.cup * Math.sin(Math.PI * Math.pow(u, 0.72)) + o.lip * Math.pow(u, 3.2);
    R[i] = r;
    Zt[i] = z;
    PH[i] = ph;
    r += Math.sin(ph) * o.L / N;
    z += Math.cos(ph) * o.L / N;
  }

  const ca = Math.cos(o.az);
  const sa = Math.sin(o.az);
  const width = u => o.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.66)), 0.54);

  function pos(u, v) {
    const uc = clamp(u, 0, 1);
    const f = uc * N;
    const i = Math.min(N - 1, f | 0);
    const t = f - i;
    const rr = R[i] + (R[i + 1] - R[i]) * t;
    const zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t;
    const ph = PH[i] + (PH[i + 1] - PH[i]) * t;
    const w = width(uc);
    const nr = -Math.cos(ph);
    const nz = Math.sin(ph);
    const tw = o.tw * uc;
    const ct = Math.cos(tw);
    const st = Math.sin(tw);
    const off = w * (
      -o.k * (1.0 - 0.25 * uc) * v * v
      + o.ruf * Math.sin(uc * o.fr + o.ph + v * 1.6) * v * v * smooth(0.50, 0.95, uc)
      - 0.08 * Math.exp(-(v * v) / 0.028) * Math.sin(Math.PI * uc)
    );
    const sv = v * w;
    const sideAmt = sv * ct - off * st;
    const nAmt = sv * st + off * ct;
    const rad = rr + nr * nAmt;
    const zloc = zz + nz * nAmt;
    const tang = sideAmt + o.bend * uc * uc * o.L;
    return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
  }

  function inner(u) {
    const i = Math.round(clamp(u, 0, 1) * N);
    const ph = PH[i];
    return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)];
  }

  return { pos, width, inner };
}

function addTepal(fr, o, mode, nPts, nHair, palIndex = 0) {
  nPts = Math.round(nPts * DENSITY);
  nHair = Math.round(nHair * DENSITY);
  const S = tulipSurface(o);
  const flameSeed = rnd(0, 40);
  const pal = PALETTES[palIndex % PALETTES.length];

  for (let i = 0; i < nPts; i++) {
    const u = Math.pow(rand(), 0.85);
    const v = rnd(-1, 1);
    const av = Math.abs(v);
    const P = S.pos(u, v);
    const e = 0.004;
    const Pu = S.pos(u + e, v);
    const Pv = S.pos(u, v + e);
    let nl = norm(cross(
      [Pu[0] - P[0], Pu[1] - P[1], Pu[2] - P[2]],
      [Pv[0] - P[0], Pv[1] - P[1], Pv[2] - P[2]]
    ));
    const ni = S.inner(u);
    if (nl[0] * ni[0] + nl[1] * ni[1] + nl[2] * ni[2] < 0) nl = [-nl[0], -nl[1], -nl[2]];

    let n = fr.dir(nl);
    const W = fr.pt(P);
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];

    let c;
    if (mode === 'leaf') {
      c = mix3(C.leafD, C.leafL, 0.25 + 0.55 * rand() * u);
      const rib = 0.5 + 0.5 * Math.cos(v * 24.0);
      c = mix3(c, C.leafL, 0.16 * rib + (av < 0.06 ? 0.40 : 0));
    } else {
      const flame = 0.5 + 0.5 * Math.sin(v * 18.0 + Math.sin(u * 8.5 + flameSeed) * 2.1);
      const flameMask = smooth(0.28, 0.88, flame) * smooth(0.22, 0.92, u);
      c = mix3(pal.base, pal.mid, smooth(0.28, 0.86, av));
      if (av < 0.16 && u > 0.22) c = mix3(c, pal.deep, 0.42 * (1 - av / 0.16));
      c = mix3(c, pal.rim, Math.max(flameMask * 0.58, Math.max(smooth(0.84, 1.0, av) * 0.75, smooth(0.90, 1.0, u) * 0.45)));

      const eye = 1.0 - smooth(0.08, 0.28, u);
      const goldRing = smooth(0.14, 0.24, u) * (1.0 - smooth(0.24, 0.36, u));
      c = mix3(c, C.indigo, eye * 0.92);
      c = mix3(c, C.gold, goldRing * 0.82);
    }

    const diff = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    let sh = (0.42 + 0.78 * diff) * (0.55 + 0.45 * smooth(0, 0.28, u)) * (0.86 + 0.28 * rand());
    if (rand() < 0.035) sh *= 1.45;
    c = [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)];
    put(PTS, W, c, [0, 0, 0], rand(), 0);
    if (i % 14 === 0) surfSamples.push(W);
  }

  
  for (let i = 0; i < nHair; i++) {
    const u = 0.08 + 0.92 * Math.pow(rand(), 0.8);
    const v = rand() < 0.5 ? -1 : 1;
    const P = S.pos(u, v);
    const Q = S.pos(Math.min(1.02, u + 0.03 * rnd(-1, 2)), v * 1.25);
    let d = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
    d = norm([d[0] + rnd(-0.32, 0.32), d[1] + rnd(-0.32, 0.32), d[2] + rnd(-0.32, 0.32)]);
    const len = o.L * rnd(0.014, 0.038) * (mode === 'leaf' ? 0.55 : 1);
    const W = fr.pt(P);
    const V = fr.dir(d).map(x => x * len);
    const base = mode === 'leaf' ? [0.42, 0.62, 0.36] : pal.mid;
    const tip = mode === 'leaf' ? [0.68, 0.82, 0.58] : pal.rim;
    const seed = rand();
    put(HAIR, W, base, V, seed, 0);
    put(HAIR, W, tip, V, seed, 1);
  }
}

function tulipTepalOpts(L, az, inner, openBoost) {
  return {
    L: L * (inner ? rnd(0.94, 1.0) : rnd(0.96, 1.03)),
    W: L * (inner ? rnd(0.30, 0.36) : rnd(0.28, 0.34)),
    az,
    phi0: (inner ? 0.68 : 0.78) + openBoost * 1.15 + rnd(-0.03, 0.03),
    cup: (inner ? 0.58 : 0.66) - openBoost * 0.85 + rnd(-0.03, 0.03),
    lip: rnd(0.08, 0.18) + openBoost * 0.45,
    tw: rnd(-0.16, 0.16),
    bend: rnd(-0.04, 0.04),
    k: inner ? rnd(0.34, 0.42) : rnd(0.38, 0.46),
    ruf: rnd(0.04, 0.10),
    fr: rnd(12, 16),
    ph: rnd(0, TAU)
  };
}

function addTulipStamens(fr, L) {
  const base = rnd(0, TAU);
  const nPistil = Math.round(620 * DENSITY);
  for (let k = 0; k < nPistil; k++) {
    const t = rand();
    const th = rnd(0, TAU);
    const lobe = 1.0 + 0.26 * Math.cos(3.0 * th) * smooth(0.62, 1.0, t);
    const rad = (0.036 + 0.025 * smooth(0.68, 1.0, t)) * L * lobe * Math.sqrt(rand());
    const p = [rad * Math.cos(th), rad * Math.sin(th), L * 0.46 * t];
    const c = mix3([0.52, 0.68, 0.28], [0.90, 0.94, 0.58], smooth(0.55, 1.0, t));
    const sh = rnd(0.75, 1.15);
    put(PTS, fr.pt(p), c.map(x => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
  }

  const nFil = Math.round(280 * DENSITY);
  const nAnth = Math.round(400 * DENSITY);
  for (let i = 0; i < 6; i++) {
    const a = base + i * TAU / 6 + rnd(-0.14, 0.14);
    const len = L * rnd(0.44, 0.52);
    const spread = rnd(0.14, 0.20);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const at = t => {
      const r = spread * len * Math.sin(t * 1.45);
      const z = len * t;
      return [ca * r, sa * r, z];
    };

    for (let k = 0; k < nFil; k++) {
      const t = rand() * 0.60;
      const p = at(t);
      const j = 0.009 * L;
      const c = mix3([0.24, 0.14, 0.30], [0.60, 0.50, 0.28], t);
      put(PTS, fr.pt([p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)]), c, [0, 0, 0], rand(), 0);
    }

    for (let k = 0; k < nAnth; k++) {
      const t = 0.56 + 0.44 * rand();
      const p = at(t);
      const th = rnd(0, TAU);
      const rad = 0.023 * L * Math.sin(Math.PI * ((t - 0.56) / 0.44));
      const ap = [p[0] + rad * Math.cos(th), p[1] + rad * Math.sin(th), p[2]];
      const pollen = rand() < 0.45;
      const c = pollen ? [0.98, 0.84, 0.18] : [0.14, 0.06, 0.22];
      put(PTS, fr.pt(ap), c, [0, 0, 0], rand(), 0);
    }
  }
}

function addTulip(center, axis, L, opts = {}) {
  const fr = frame(center, axis);
  const base = rnd(0, TAU);
  const openBoost = opts.open ?? 0.02;
  const n = opts.n || 6000;
  const pal = opts.pal ?? 0;

  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 3; i++) {
      const az = base + i * TAU / 3 + (k ? TAU / 6 : 0) + rnd(-0.06, 0.06);
      addTepal(
        fr,
        tulipTepalOpts(L, az, k === 1, openBoost),
        'tulip',
        k ? n : (n * 0.88) | 0,
        240,
        pal
      );
    }
  }
  addTulipStamens(fr, L);
}