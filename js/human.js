/* Real human heads. The surface, and how it differs between people, comes from MakeHuman's base mesh (released CC0, free for any use) and is packed in humandata.js.
   Every character gets a face of their own, worked out from their look, with real eyelids, ears, nostrils and lips and round eyes behind the lids.
   Everything worn on a head was laid out on the older, simpler head, so warp() moves it from that surface on to the new one. */
const Human = {
  get D() { // the packed shapes, opened once
    if (this.d) return this.d; const { m, b } = HUMANDATA, s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const K = { u2: Uint16Array, i2: Int16Array, i1: Int8Array, u1: Uint8Array }, d = { m }; for (const k in m.at) { const [o, n, t] = m.at[k]; d[k] = new K[t](u.buffer, o, n); } return this.d = d;
  },
  sm: (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); },
  rnd(c) { let h = 2166136261; for (const ch of [c.skin, c.eyes, c.hairC, c.hair, c.shirtC, c.body].join()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return i => { const s = Math.sin((h % 9973) * .731 + i * 127.1) * 43758.5453; return s - Math.floor(s); }; },
  /* which shapes this person is made of */
  mix(c, o = {}) {
    const fem = c.body === 'female', k = new THREE.Color(c.skin), l = k.r * .3 + k.g * .6 + k.b * .1, r = this.rnd(c), dark = 1 - this.sm(.1, .36, l), sex = fem ? 'female_' : 'male_', as = r(1) < .35 ? .25 + r(2) * .35 : r(2) * .2, B = { [sex + 'african']: dark * .85, [sex + 'asian']: (1 - dark * .85) * as, [sex + 'caucasian']: (1 - dark * .85) * (1 - as) }, v = (i, a, b) => a + (b - a) * r(i), f = c.face, M = fem
      ? { lipU: v(3, .2, .5), lipL: v(4, .12, .36), noseN: v(5, .2, .6), noseV: v(6, .1, .4), noseUp: v(7, 0, .5), hump: v(8, .2, .6), eyeS: v(9, .55, .85), eyeUp: v(10, .2, .8), eyeH: v(11, .1, .5), chinN: v(12, .1, .6), cheek: v(13, .1, .5), slim: v(14, .1, .5), bag: .6, bow: v(15, .2, .7) }
      : { jaw: v(3, .1, .55), chinW: v(4, 0, .35), cheek: v(5, .1, .5), gaunt: v(6, .1, .6), noseN: v(7, 0, .5), slim: v(8, .2, .7), eyeS: v(9, .1, .4), bag: v(10, 0, .5), dia: v(11, 0, .3), oval: v(12, 0, .3) };
    M.smile = ({ grin: .75, cheery: .9, smirk: .45, angry: -.35, tired: -.2 }[f] ?? (fem ? .3 : .1)); return { B, M, fem, dark, r, k: JSON.stringify([c.skin, c.eyes, c.hairC, c.hair, c.shirtC, c.body, c.face, c.beard, o.lip, o.lid, o.stern, o.mask]) };
  },
  shape(x) { // points of the whole head
    const D = this.D, n = D.m.n, P = new Float32Array(n * 3), S = D.m.scale; for (let i = 0; i < n * 3; i++) P[i] = D.base[i] * 1e-5; for (const k in x.B) { const w = x.B[k] * (S[k] || 0); if (w) for (let i = 0, a = D[k]; i < n * 3; i++) P[i] += a[i] * w; }
    for (const k in x.M) { const w = x.M[k] * S[k]; if (!w) continue; const I = D[k + '_i'], a = D[k]; for (let i = 0; i < I.length; i++) for (let q = 0; q < 3; q++) P[I[i] * 3 + q] += a[i * 3 + q] * w; }
    const E = [0, 0, 0, 0]; let W = 0; for (const k in x.B) { D.m[k].eye.forEach((v, i) => { E[i] += v * x.B[k]; }); W += x.B[k]; } x.eye = E.map(v => v / W); return P;
  },
  mask(k) { const D = this.D, a = D[k], I = D[k + '_i'], o = new Float32Array(D.m.n); for (let i = 0; i < I.length; i++) o[I[i]] = Math.min(1, Math.hypot(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) / 127); return o; },
  front(P, x, y) { // how far forward the face is at a spot, straight from the surface
    const T = this.D.tri; let z = 9; for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3; if (P[a + 2] > -.03) continue; const ax = P[a], ay = P[a + 1], bx = P[b] - ax, by = P[b + 1] - ay, cx = P[c] - ax, cy = P[c + 1] - ay, d = bx * cy - by * cx; if (Math.abs(d) < 1e-12) continue; const u = ((x - ax) * cy - (y - ay) * cx) / d, v = (bx * (y - ay) - by * (x - ax)) / d; if (u < -.001 || v < -.001 || u + v > 1.002) continue; z = Math.min(z, P[a + 2] + u * (P[b + 2] - P[a + 2]) + v * (P[c + 2] - P[a + 2])); } return z > 8 ? -.1 : z;
  },
  head(c, o = {}) {
    const D = this.D, { V, tube, curve, lock, skin } = Clay, x = this.mix(c, o), P = this.shape(x), fem = x.fem, n = D.m.n, sm = this.sm, g = (v, m, s) => Math.exp(-(((v - m) / s) ** 2)), [ex, ey, ez, er] = x.eye, K = new THREE.Color(c.skin), rgb = h => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; }, mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), L = [];
    const lum = K.r * .3 + K.g * .6 + K.b * .1, red = lum < .12 ? [.3, .07, .06] : [.62, .15, .13], lip = rgb(o.lip || '#' + new THREE.Color(c.skin).lerp(new THREE.Color(lum < .12 ? '#7a2c30' : '#a8323c'), fem ? .6 : .26).getHexString()), lid = rgb(o.lid || '#' + new THREE.Color(c.skin).lerp(new THREE.Color('#5a2a2c'), .5).getHexString()), hair = rgb(c.hairC), lU = this.mask('lipU'), lL = this.mask('lipL'), k0 = [K.r, K.g, K.b], col = new Float32Array(n * 3), ym = o.mouthY || .0995;
    for (let i = 0; i < n; i++) {
      const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], a = Math.abs(X), ao = D.ao[i] / 255, dx = (a - ex) / er, dy = (Y - ey) / er, f = Z < -.03 ? 1 : 0; let q = k0; const neck = 1 - sm(.0, .05, Y);
      q = mixc(q, red, f * ((fem && !o.mask ? .13 : .07) * g(a, ex + .014, .022) * g(Y, ey - .045, .02) + .1 * g(a, 0, .016) * g(Y, ey - .05, .016)) + (a > .085 && Z > -.03 ? .08 : 0));
      if (f) { const near = Math.hypot(dx * .8, dy); q = mixc(q, lid, (fem ? .5 : .16) * sm(.2, .5, dy) * (1 - sm(.95, 1.5, dy)) * (1 - sm(1.1, 1.6, Math.abs(dx)))); q = mixc(q, lid, .12 * (1 - sm(1, 1.9, near)) * (dy < 0 ? 1 : .5)); }
      if (f && c.beard && c.beard !== 'none') { const jaw = (1 - sm(.118, .15, Y - Math.max(0, a - .045) * 1.3)) * sm(.012, .035, Y) * (Math.max(lU[i], lL[i]) < .4 ? 1 : 0); q = mixc(q, mixc(k0.map(v => v * .55), hair, .4), .42 * clamp(jaw, 0, 1)); }
      if (f && !o.mask && o.brow !== 0) { const u = (a - ex + .0265) / .053, yb = ey + er * (fem ? 1.27 : 1.14) + .004 * Math.sin(Math.PI * clamp(u * .82 + .08, 0, 1)) - .008 * Math.max(0, u - .66); if (u > -.1 && u < 1.1) q = mixc(q, mixc(k0.map(v => v * .5), hair, .6), .5 * g(Y, yb, .0042) * sm(-.1, .1, u) * (1 - sm(.85, 1.1, u))); }
      const lp = clamp(Math.max(lU[i], lL[i]) * 2.2 - .25, 0, 1) * f * (a < .036 ? 1 : 0); q = mixc(q, lL[i] > lU[i] ? lip.map(v => v * 1.1) : lip.map(v => v * .88), lp * .92);
      const s = ao * ao * .25 + ao * .75, sh = .38 + .66 * s; for (let w = 0; w < 3; w++) col[i * 3 + w] = Math.min(1, q[w] * (w ? sh * (w === 1 ? .94 + .06 * s : .92 + .08 * s) : Math.pow(sh, .8)));
    }
    const build = (I, f) => { const A = new Float32Array(I.length * 3), C = new Float32Array(I.length * 3); for (let i = 0; i < I.length; i++) { const v = I[i] * 3; A.set([P[v], P[v + 1], P[v + 2]], i * 3); C.set(f ? f : [col[v], col[v + 1], col[v + 2]], i * 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(A, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (f) { G.computeVertexNormals(); return G; } const Nn = new Float32Array(n * 3), F = G.attributes.position.array; for (let i = 0; i < I.length; i += 3) { const a = i * 3, ux = F[a + 3] - F[a], uy = F[a + 4] - F[a + 1], uz = F[a + 5] - F[a + 2], vx = F[a + 6] - F[a], vy = F[a + 7] - F[a + 1], vz = F[a + 8] - F[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; for (let q = 0; q < 3; q++) { const v = I[i + q] * 3; Nn[v] += X; Nn[v + 1] += Y; Nn[v + 2] += Z; } } const NN = new Float32Array(I.length * 3); for (let i = 0; i < I.length; i++) { const v = I[i] * 3, l = Math.hypot(Nn[v], Nn[v + 1], Nn[v + 2]) || 1; NN.set([Nn[v] / l, Nn[v + 1] / l, Nn[v + 2] / l], i * 3); } G.setAttribute('normal', new THREE.BufferAttribute(NN, 3)); G.userData.mt = 1; return G; };
    L.push(build(D.tri)); const lash = fem ? [.03, .014, .014] : hair.map(v => v * .4); if (fem) { const U = []; for (let i = 0; i < D.lash.length; i += 3) if ([0, 1, 2].every(q => P[D.lash[i + q] * 3 + 1] > ey - er * .12)) U.push(D.lash[i], D.lash[i + 1], D.lash[i + 2]); L.push(build(U, lash)); }
    { const lipY = (() => { let u = 9, l = -9; for (let i = 0; i < n; i++) { if (Math.abs(P[i * 3]) > .004 || P[i * 3 + 2] > -.09) continue; if (lU[i] > .3) u = Math.min(u, P[i * 3 + 1]); if (lL[i] > .3) l = Math.max(l, P[i * 3 + 1]); } return u > 8 || l < -8 ? ey - .0765 : (u + l) / 2; })(), zf = this.front(P, 0, lipY + .006) + .012, Q = []; for (let i = 0; i < 12; i++) Q.push([Math.cos(i / 12 * TAU) * .034, lipY + Math.sin(i / 12 * TAU) * .009]); L.push(Clay.poly(Q, xx => zf + xx * xx * 14, '#2a0d0e', 0)); } // the dark between the lips
    /* round eyes: white, a ringed iris with streaks, the pupil and a catch light, shaded under the upper lid */
    const E = rgb(c.eyes), R = er * .985, big = fem ? 1.08 : 1, A = [0, 7, 10.5, 11, 15, 20, 25, 28, 30.5, 32, 40, 52, 66, 84].map((v, i) => i < 10 ? v * big : v), N = 28;
    for (const s of [-1, 1]) {
      const Gd = A.map(a => Array.from({ length: N }, (_, j) => { const t = j / N * TAU, q = a * Clay.RAD; return V(s * ex + Math.sin(q) * Math.cos(t) * R, ey + Math.sin(q) * Math.sin(t) * R, ez - Math.cos(q) * R * (a < 34 ? 1 + .03 * Math.cos(q * 2.6) : 1)); }));
      const e = skin(Gd, (i, j) => { const t = (j + .5) / N * TAU, up = Math.sin(t) * Math.sin(A[i + 1] * Clay.RAD), sh = 1 - .55 * sm(.12, .5, up), str = .82 + .36 * Math.abs(Math.sin(j * 2.4 + i)); let q = i < 2 ? [.006, .005, .006] : i === 2 ? E.map(v => v * .3) : i < 7 ? E.map(v => v * str * [0, 0, 0, .8, 1.25, 1.3, .9][i] * (1 + .35 * Math.max(0, -Math.sin(t))) + .008) : i < 9 ? E.map(v => v * .22 + .004) : mixc([.78, .74, .72], [.66, .44, .4], sm(38, 84, A[i]) * .7); q = q.map(v => Math.min(1, v * sh)); return '#' + new THREE.Color(...q).getHexString(); }, { wrap: 1, cap: 0, flip: 1 });
      L.push(e); const gl = (ax, ay, r) => { const q = V(s * ex + ax * R, ey + ay * R, 0); q.z = ez - Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay)) * R * 1.045; return Clay.poly(Array.from({ length: 8 }, (_, i) => [q.x + Math.cos(i / 8 * TAU) * r * R, q.y + Math.sin(i / 8 * TAU) * r * R]), () => q.z, '#ffffff', 0); }; L.push(gl(-.14, .17, .095), gl(.16, -.15, .045));
    }
    /* eyebrows made of hairs that follow the brow */
    const st = o.stern ?? (c.face === 'angry' ? .25 : 0), lift = { grin: .002, cheery: .003 }[c.face] || 0, bc = [.8, 1, 1.2].map(v => tone(c.hairC, v)), th = fem ? .8 : 1.25; if (o.brow !== 0) for (const s of [-1, 1]) for (let i = 0, m = fem ? 34 : 40; i < m; i++) {
      const u = i / (m - 1), bx = ex + lerp(-.0265, .0265, u), by = ey + er * (fem ? 1.27 : 1.14) + lift + (fem ? .0062 : .0035) * Math.sin(Math.PI * Math.min(1, u * .82 + .08)) * 1.1 - .006 * Math.max(0, u - .66) * 3 * .5 - st * .02 * (1 - u) + (c.face === 'smirk' && s > 0 ? .0025 : 0), w = th * (u < .15 ? .55 + u * 3 : 1.05 - .75 * (u - .15)), an = lerp(1.25, -.35, Math.pow(u, .55)), l = .0085 * (.8 + x.r(i + 20) * .4), j = (x.r(i + 60) - .5) * .003 * w; const p = (X, Y, of) => V(s * X, Y, this.front(P, s * X, Y) - of);
      L.push(tube([p(bx, by + j - .0022 * w, .0002), p(bx + Math.cos(an) * l * .5, by + j + Math.sin(an) * l * .5, .0011), p(bx + Math.cos(an - .35) * l, by + j + Math.sin(an - .35) * l, .0003)], [.0011 * w, .00095 * w, .0002], bc[i % 3], { n: 3 })); L[L.length - 1].userData.mt = 2;
    }
    if (c.beard === 'full' || c.beard === 'tache') { const B = []; for (let i = 0; i < n; i++) { const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], a = Math.abs(X); if (Z > -.035 || Math.max(lU[i], lL[i]) > .3) continue; const t = (Y - .042) / .285, tache = a < .034 && t > .245 && t < .295, full = c.beard === 'full' && (t < .19 + Math.max(0, a - .03) * 2.6 && t > -.06 && !(a < .03 && t > .16)); if (!tache && !full) continue; const d = V(X * .25, -1, -.25).normalize(), l = tache ? .012 : .016 + .008 * x.r(i), r0 = V(X, Y, Z), w = V(X, 0, Z + .02).normalize(); B.push(lock([r0.clone(), r0.clone().addScaledVector(d, l * .5).addScaledVector(w, .005), r0.clone().addScaledVector(d, l).addScaledVector(w, .0035)], tache ? .0032 : .0044, tone(c.hairC, .75 + x.r(i + 9) * .5), { seg: 3, n: 3, up: w })); B[B.length - 1].userData.mt = 2; } L.push(...B); }
    if (c.face === 'scarred') L.push(tube([.062, .05, .036, .024, .008, -.004].map((d, i) => { const X = .05 + (i % 2) * .002, Y = ey - .012 + d - .03; return V(X, Y, this.front(P, X, Y) - .0004); }), .0015, '#a8605a', { n: 4 }));
    for (const q of L) if (q.index) throw new Error('indexed'); return { list: L, P, x };
  },
};
/* ---------- fitting what people wear ---------- */
Object.assign(Human, {
  C: [0, .1845, -.004], NA: 120, NE: 72, size: { male: .845, female: .8 },
  MAPS: { plain: [[-9, -9], [0, 0], [.234, .232], [.357, .3], [.56, .5], [.67, .6], [1, 1], [9, 9]], anime: [[-9, -9], [0, 0], [.19, .232], [.335, .33], [.445, .5], [.62, .612], [1, 1], [9, 9]] },
  rise(y, kind) { const M = this.MAPS[kind]; let t = (y - .042) / .285, i = 0; while (i < M.length - 2 && t > M[i + 1][0]) i++; t = lerp(M[i][1], M[i + 1][1], (t - M[i][0]) / (M[i + 1][0] - M[i][0])); return .042 + t * .285; },
  /* distance from the middle of the head to a surface in every direction */
  table(get, n) {
    const { NA, NE, C } = this, R = new Float32Array(NA * NE), p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let t = 0; t < n; t++) {
      for (let q = 0; q < 3; q++) get(t * 3 + q, p[q]); const e = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2]))), k = Math.min(24, Math.ceil(e / .003) + 1);
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, v = j / k, w = 1 - u - v, x = p[0][0] * w + p[1][0] * u + p[2][0] * v - C[0], y = p[0][1] * w + p[1][1] * u + p[2][1] * v - C[1], z = p[0][2] * w + p[1][2] * u + p[2][2] * v - C[2], r = Math.hypot(x, y, z), a = Math.round((Math.atan2(x, -z) / TAU + .5) * NA) % NA, b = Math.min(NE - 1, Math.floor((Math.asin(clamp(y / (r || 1), -1, 1)) / Math.PI + .5) * NE)); if (r > R[b * NA + a]) R[b * NA + a] = r; }
    }
    for (let pass = 0; pass < 12; pass++) { const O = R.slice(); let bad = 0; for (let b = 0; b < NE; b++) for (let a = 0; a < NA; a++) if (!O[b * NA + a]) { let s = 0, w = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const B = b + j; if (B < 0 || B >= NE) continue; const v = O[B * NA + (a + i + NA) % NA]; if (v) { s += v; w++; } } if (w) R[b * NA + a] = s / w; else bad = 1; } if (!bad) break; }
    return R;
  },
  look(R, x, y, z) { const { NA, NE } = this, r = Math.hypot(x, y, z) || 1, a = (Math.atan2(x, -z) / TAU + .5) * NA, b = clamp((Math.asin(clamp(y / r, -1, 1)) / Math.PI + .5) * NE - .5, 0, NE - 1), a0 = Math.floor(a), b0 = Math.min(NE - 2, Math.floor(b)), u = a - a0, v = b - b0, g = (i, j) => R[(b0 + j) * NA + (a0 + i) % NA]; return lerp(lerp(g(0, 0), g(1, 0), u), lerp(g(0, 1), g(1, 1), u), v); },
  kept: {},
  tables(W, kind, old) { // the old surface (lifted to the new heights) and the new one
    const fem = W === FORM.female, k = kind + fem; if (this.kept[k]) return this.kept[k]; const A = old.attributes.position, x = this.mix({ ...DEFAULTS[fem ? 'female' : 'male'] }), P = this.shape(x), T = this.D.tri.filter((v, i, a) => { const j = i - i % 3; return ![0, 1, 2].some(q => Math.abs(P[a[j + q] * 3]) > .0935 && P[a[j + q] * 3 + 2] > -.02 && P[a[j + q] * 3 + 1] > .11 && P[a[j + q] * 3 + 1] < .225); });
    return this.kept[k] = { o: this.table((i, p) => { p[0] = A.getX(i); p[1] = this.rise(A.getY(i), kind); p[2] = A.getZ(i); }, A.count / 3), n: this.table((i, p) => { const v = T[i] * 3; p[0] = P[v]; p[1] = P[v + 1]; p[2] = P[v + 2]; }, T.length / 3) };
  },
  warp(g, t, kind, f) {
    const p = g.attributes.position, { C } = this, sm2 = d => this.sm(-.001, .001, d); for (let i = 0; i < p.count; i++) { let x = p.getX(i) / f, y = p.getY(i) / f, z = p.getZ(i) / f; const y0 = y; y = this.rise(y, kind); const dx = x - C[0], dy = y - C[1], dz = z - C[2], r = Math.hypot(dx, dy, dz) || 1e-6, o = this.look(t.o, dx, dy, dz), n = this.look(t.n, dx, dy, dz), low = this.sm(-.05, .05, y), k = lerp(1, (r < o ? r * n / o : r + n - o) / r, low); void y0; p.setXYZ(i, C[0] + dx * k, C[1] + dy * k, C[2] + dz * k - (z < -.05 ? (.0016 + .0042 * Math.exp(-((x / .016) ** 2)) * Math.exp(-(((y - .163) / .016) ** 2))) * sm2(r - o) + .012 * Math.exp(-(((y - .187) / .022) ** 2)) * this.sm(.0, .004, r - o) : 0)); } // visors and lenses clear the lashes p.needsUpdate = true;
  },
  src: null,
  begin() { this.src = null; },
  /* called once the pieces of a look are made: takes the real head out and moves the rest on to it */
  fit(M, c, W) {
    const S = this.src; this.src = null; if (!S) return null; let f = 1, real = null; const flat = k => (M[k] || []).flat(9).filter(Boolean); for (const g of flat('head')) if (g.userData.real) { real = g; f = g.attributes.position.array[0] / g.userData.real; if (Math.abs(f - 1) > .002) g.scale(1 / f, 1 / f, 1 / f); }
    const t = this.tables(W, S.kind, S.old), done = new Set(); for (const k of ['head', 'glow', 'lit_head']) for (const g of flat(k)) if (g !== real && !done.has(g)) { done.add(g); this.warp(g, t, S.kind, f); } M.head = flat('head').filter(g => g !== real); return real;
  },
  /* one piece ready for the game: points, smooth shading, colours and what each part is made of */
  pack(L, n0) { let n = 0; for (const g of L) n += g.attributes.position.count; const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'mt']) { const s = k === 'mt' ? 1 : 3, A = new Float32Array(n * s); let i = 0; for (const g of L) { const q = g.attributes[k]; if (q) A.set(q.array, i); else A.fill(g.userData.mt || 0, i, i + g.attributes.position.count); i += g.attributes.position.count * s; } o.setAttribute(k, new THREE.BufferAttribute(A, s)); } L.forEach(g => g.dispose()); return o; },
});
{
  const was = sculptHead, anime = animeHead, give = (c, W, H, o, kind) => { Human.src = { kind, old: H.list[0].clone() }; const L = Human.head({ ...c, body: W === FORM.female ? 'female' : 'male' }, o).list, g = Human.pack(L); g.userData.real = g.attributes.position.array[0]; return { ...H, list: [g] }; };
  sculptHead = function (c, W, o = {}) { const H = was(o.paint ? c : { ...c, beard: 'none', face: 'calm' }, W, o.paint ? o : { mask: 1 }); if (o.paint) { Human.src = { kind: 'plain', old: was({ ...c, beard: 'none' }, W, { mask: 1 }).list[0] }; return H; } return give(c, W, H, o, 'plain'); };
  animeHead = function (c, W, o = {}) { const H = anime(c, W, o); return o.lids || !o.sly ? H : give(c, W, H, { lip: o.lip, lid: o.sly }, 'anime'); }; // the two looks that are meant to be drawn in anime style keep that face
}
/* ---------- bodies ---------- */
/* Shirts, trousers, straps and bare skin were all laid out over smooth tubes. This moves every point from the tube to the same place on a real body:
   collarbones and shoulders, ribs and waist, the curve of the back, thighs, knees and calves. Hands, feet and the joints stay where they were. */
Object.assign(Human, {
  get B() { if (this.b) return this.b; const s = atob(BODYDATA.b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return this.b = new Uint16Array(u.buffer); },
  BN: 96,
  old(R, y0, y1, rows, lob) { // the tube's own distance from its middle, by real direction
    const { at, pt } = Clay, N = this.BN, o = new Float32Array(rows * N), lo = R[0][0], hi = R[R.length - 1][0]; for (let i = 0; i < rows; i++) { const y = clamp(lerp(y0, y1, i / (rows - 1)), lo + .001, hi - .001); let pa = null, pr = 0; for (let j = 0; j <= 240; j++) { const r = at(R, y); r[0] = y; const v = pt(r, j * 1.5 - 180); if (lob) lobes(v); let a = (Math.atan2(v.x, -v.z) / TAU + .5) * N; const d = Math.hypot(v.x, v.z); if (pa !== null) { if (a < pa - N / 2) a += N; for (let q = Math.ceil(pa - .5); q <= a - .5; q++) { const k = a > pa ? (q + .5 - pa) / (a - pa) : 0; o[i * N + ((q % N) + N) % N] = lerp(pr, d, k); } } pa = a % N; if (a >= N) pa = a - N; pr = d; } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) if (!o[i * N + j]) o[i * N + j] = o[i * N + (j + 1) % N] || o[i * N + (j + N - 1) % N] || .05; return o;
  },
  parts: { torso: ['t', .0, .6], arm: ['a', -.29, -.06], fore: ['f', -.235, .03], leg: ['l', -.47, -.1], shin: ['s', -.33, .035] }, // rings, and where the change is at full strength
  plan: {},
  planFor(W, part, flat) {
    const fem = W === FORM.female, key = (fem ? 'female_' : 'male_') + part, id = key + !!flat; if (this.plan[id]) return this.plan[id]; const [o, rows, y0, y1] = BODYDATA.m[key], n = BODYDATA.na, T = this.B, N = this.BN, R = W[this.parts[part][0]], was = this.old(R, y0, y1, rows, fem && part === 'torso' && !flat), now = new Float32Array(rows * N);
    for (let i = 0; i < rows; i++) { const y = lerp(y0, y1, i / (rows - 1)); for (let j = 0; j < N; j++) { const a = (j + .5) / N * n - .5, a0 = Math.floor(a), u = a - a0, g = q => T[o + i * n + ((q % n) + n) % n] / 2e4, th = ((j + .5) / N * 2 - 1) * Math.PI, c = Math.cos(th); let v = lerp(g(a0), g(a0 + 1), u), w = was[i * N + j];
      if (part === 'torso') { const chest = fem ? this.sm(-.05, .4, c) * this.sm(.19, .28, y) * (1 - this.sm(.47, .55, y)) : 0, seat = clamp(-c * 1.5, 0, 1) * Math.exp(-(((y + .02) / .11) ** 2)); v = lerp(v, w, chest); if (fem) v = lerp(v, Math.max(v, w * .97), seat); }
      else if (part === 'leg' && fem && y > -.2) v = lerp(v, Math.max(v, w * .97), clamp(-c, 0, 1) * clamp((y + .2) / .08, 0, 1));
      now[i * N + j] = v; } }
    const t = this.plan[id] = { was, now, rows, y0, y1 }, J = { leg: ['shin', -SK.TH, 0], shin: ['leg', 0, -SK.TH], arm: ['fore', -SK.UA, 0], fore: ['arm', 0, -SK.UA] }[part]; if (J) { // both sides of a knee or elbow share one shape, so nothing steps there
      const row = (p, y) => { const [o, r, a, b] = BODYDATA.m[(fem ? 'female_' : 'male_') + p], v = clamp((y - a) / (b - a), 0, 1) * (r - 1), i = Math.min(r - 2, Math.floor(v)); return Array.from({ length: N }, (_, j) => { const A = (j + .5) / N * n - .5, a0 = Math.floor(A), g = (k, q) => T[o + k * n + ((q % n) + n) % n] / 2e4; return lerp(lerp(g(i, a0), g(i, a0 + 1), A - a0), lerp(g(i + 1, a0), g(i + 1, a0 + 1), A - a0), v - i); }); }, mine = row(part, J[1]), other = row(J[0], J[2]);
      for (let i = 0; i < rows; i++) { const y = lerp(y0, y1, i / (rows - 1)), k = 1 - this.sm(.015, .1, Math.abs(y - J[1])); for (let j = 0; j < N; j++) now[i * N + j] += (other[j] - mine[j]) * .5 * k; } }
    return t;
  },
  mould(g, part, s, W, flat) {
    const t = this.planFor(W, part, flat), N = this.BN, [, lo, hi] = this.parts[part], [c0, c1] = { arm: [-.28, 9], fore: [-9, -.02], leg: [-.43, 9], shin: [-9, 0] }[part] || [-9, 9], p = g.attributes.position, sm = this.sm; for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * s, y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-5) continue; const v = clamp((clamp(y, c0, c1) - t.y0) / (t.y1 - t.y0), 0, 1) * (t.rows - 1), i0 = Math.min(t.rows - 2, Math.floor(v)), q = v - i0, a = (Math.atan2(x, -z) / TAU + .5) * N - .5 + N, a0 = Math.floor(a), u = a - a0, L = T => { const A = a0 % N, B = (a0 + 1) % N; return lerp(lerp(T[i0 * N + A], T[i0 * N + B], u), lerp(T[i0 * N + N + A], T[i0 * N + N + B], u), q); };
      let k = part === 'torso' ? sm(-.04, .08, y) * (1 - sm(.525, .6, y)) : part === 'arm' ? 1 - sm(hi, .04, y) * .35 : part === 'fore' ? sm(-.3, lo, y) : part === 'leg' ? 1 - sm(-.2, -.09, y) : sm(-.38, lo, y); if (!k) continue;
      const w = L(t.was), n = L(t.now), m = lerp(r, r < w ? r * n / w : r + n - w, k) / r; p.setX(i, x * m * s); p.setZ(i, z * m);
    } p.needsUpdate = true;
  },
  dress(M, c, W) { const flat = c.chest === 'flat'; for (const k in M) { const m = /^(?:lit_)?(torso|skirt|arm|fore|leg|shin)([RL]?)$/.exec(k); if (!m) continue; const seen = new Set(); for (const g of [M[k]].flat(9).filter(Boolean)) if (!seen.has(g) && g.attributes) { seen.add(g); this.mould(g, m[1] === 'skirt' ? 'torso' : m[1], m[2] === 'L' ? -1 : 1, W, flat); } } },
});
{ const fit = Human.fit; Human.fit = function (M, c, W) { this.dress(M, c, W); return fit.call(this, M, c, W); }; }

/* Hair in fine strands: each chunk of the older hair becomes a few thin ones that fall together */
{
  const was = sculptHair; sculptHair = function (c, W, hp, kind) {
    if (Style.lite || kind === 'afro') return was(c, W, hp, kind); const one = Clay.lock, { V, curve, tube } = Clay, base = new THREE.Color(c.hairC), rnd = i => { const s = Math.sin(i * 91.17) * 43758.5; return s - Math.floor(s); }; let n = 0;
    Clay.lock = (P, w, col, o = {}) => {
      const seg = Math.max(5, o.seg || 6), pts = curve(P, seg), m = w > .016 ? 4 : w > .01 ? 3 : 2, up = (o.up || V(0, 0, -1)).clone().normalize(), L = []; n++; for (let i = 0; i < m; i++) {
        const u = m > 1 ? i / (m - 1) * 2 - 1 : 0, r1 = rnd(n * 7 + i), r2 = rnd(n * 13 + i * 3), end = 1 - r1 * .14, Q = pts.map((p, j) => { const q = j / (pts.length - 1), a = pts[Math.min(pts.length - 1, j + 1)], b = pts[Math.max(0, j - 1)], t = a.clone().sub(b).normalize(), s = t.clone().cross(up).normalize(), e = Math.min(1, q * 3 + .35) * (1 - q * .45); return p.clone().addScaledVector(s, u * w * .74 * e + Math.sin(q * 5 + r1 * 6) * w * .12).addScaledVector(up, (r2 - .4) * w * .34 * Math.sin(Math.PI * q)); });
        const k = new THREE.Color(col).lerp(base, .55).multiplyScalar(.86 + r2 * .3); L.push(tube(Q, q => w * .47 * (q < .2 ? .6 + q * 2 : Math.max(.03, 1 - Math.pow((q / end - .2) / .8, o.pw ? o.pw * 1.1 : 2.1))), '#' + k.getHexString(), { n: 4, thick: .62, up }));
      } return Clay.joinUp(L);
    }; try { return was(c, W, hp, kind); } finally { Clay.lock = one; }
  };
}

/* Short cuts: a close cap with hundreds of small hairs that lie down the sides and sweep over the top */
{
  const was = sculptHair; sculptHair = function (c, W, hp, kind) {
    if (!['short', 'swept', 'spiky', 'buzz'].includes(kind)) return was(c, W, hp, kind); const { V, skin, tube } = Clay, K = new THREE.Color(c.hairC), L = [], lite = Style.lite, buzz = kind === 'buzz', rnd = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }, shade = v => '#' + K.clone().multiplyScalar(v).getHexString(), S = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    const line = a => { const q = Math.abs(a); return q < 50 ? .812 - .01 * Math.cos(q * .12) : q < 66 ? lerp(.815, .7, S((q - 50) / 16)) : q < 78 ? lerp(.7, .5, S((q - 66) / 12)) : q < 92 ? lerp(.5, .56, S((q - 78) / 14)) : q < 112 ? lerp(.56, .36, S((q - 92) / 20)) : lerp(.36, .2, S((q - 112) / 50)); };
    const A = Array.from({ length: 49 }, (_, i) => -180 + i * 7.5), nape = a => .007 * S((Math.abs(a) - 105) / 40), off = t => buzz ? .0045 : lerp(.0045, .012, S((t - .55) / .35)), R = 18, cap = Array.from({ length: R + 1 }, (_, r) => A.map(a => { const t = lerp(line(a), .992, Math.pow(r / R, .85)); return hp(a, t, r ? (off(t) + nape(a) * (1 - S((t - .5) / .25))) * Math.min(1, r / 2) : .0005); })); { const m = V(0, 0, 0), top = cap[R]; top.forEach((v, i) => { if (i) m.add(v); }); m.multiplyScalar(1 / (top.length - 1)).y += .002; cap.push(top.map(v => V(0, 0, 0).lerpVectors(m, v, .04))); }
    L.push(skin(cap, (i, j) => shade(.66 + rnd(i * 31 + j) * .14), { wrap: 0 })); let n = 0; const hair = (P, w, k) => L.push(tube(P, q => w * (q < .3 ? .7 + q : Math.max(.05, 1.15 - q * 1.05)), shade(k), { n: 3, thick: .6, up: P[0].clone().setY(0).normalize() }));
    const N = lite ? 90 : buzz ? 200 : 300; for (let i = 0; i < N; i++) { const a = -180 + (i * 137.508) % 360, lo = line(a), t = lo + (i % 7 + rnd(i)) / 7 * ((buzz ? .97 : .84) - lo), len = buzz ? .035 : .075 + .06 * rnd(i + 5), e = Math.max(lo - .012, t - len); if (t - e < .012) continue; const np = nape(a) * (1 - S((t - .5) / .25)), b = a + (Math.abs(a) < 90 ? Math.sign(a) * 5 : 0) + (rnd(i + 3) - .5) * 6, o = off(t) + np; n++; hair([hp(a, t, o * .7), hp(lerp(a, b, .5), (t + e) / 2, o * 1.25 + .0015), hp(b, e, off(e) * .8 + np * .6 + .0005)], (lite ? .009 : .0055) * (buzz ? .7 : 1), .86 + rnd(i + 11) * .26); }
    if (!buzz) { // the top: find the scalp under a spot, then sweep across it
      const at = (x, z, o) => { const a = Math.atan2(x, -z) / Clay.RAD, r = Math.hypot(x, z); let lo = .62, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, v = hp(a, m, 0); Math.hypot(v.x, v.z) > r ? lo = m : hi = m; } return hp(a, lo, 0).add(V(0, o, 0)); };
      const M = lite ? 70 : 230, sw = kind === 'swept', sp = kind === 'spiky'; for (let i = 0; i < M; i++) { const q = Math.sqrt((i + .5) / M), th = i * 2.39996, x = Math.cos(th) * q * .07, z = .012 + Math.sin(th) * q * .102, front = S((-z - .02) / .07), r1 = rnd(i + 40), r2 = rnd(i + 80), h = (sp ? .034 : sw ? .028 : .02) * (.55 + .45 * front) + r1 * .006, dz = sp ? .012 : lerp(.03, sw ? .05 : .034, front), dx = sp ? x * .25 : sw ? .026 + r2 * .01 : .014 * Math.sign(x + .02) + (r2 - .5) * .016, x1 = x + dx * .5, z1 = z + dz * .45, x2 = x + dx, z2 = z + dz; n++;
        hair([at(x, z, .006), at(x, z, h * .8).add(V(dx * .1, 0, sp ? 0 : -.006 * front)), at(x1, z1, h * (sp ? 1.5 : 1.12)).add(V(0, 0, 0)), at(x2, z2, sp ? h * 1.9 : h * .5 + .006)], lite ? .012 : .0075, .9 + r2 * .26); } }
    const g = Clay.done(L, .25, .03); return [g];
  };
}

Human.nape = e => { // the neck takes the light of the shoulders where they meet, so no line shows
  if (!e.neck || !e.torso) return; const P = e.torso.attributes.position, N = e.torso.attributes.normal, p = e.neck.attributes.position, n = e.neck.attributes.normal, I = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > .585 && y < .65 && Math.hypot(P.getX(i), P.getZ(i)) < .1 && N.getY(i) > -.5) I.push(i); } if (!I.length) return;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - Human.sm(.625, .665, y); if (!k) continue; let d = 1e9, b = 0; for (const j of I) { const q = (P.getX(j) - p.getX(i)) ** 2 + (P.getY(j) - y) ** 2 * .5 + (P.getZ(j) - p.getZ(i)) ** 2; if (q < d) { d = q; b = j; } } const X = lerp(n.getX(i), N.getX(b), k), Y = lerp(n.getY(i), N.getY(b), k), Z = lerp(n.getZ(i), N.getZ(b), k), l = Math.hypot(X, Y, Z) || 1; n.setXYZ(i, X / l, Y / l, Z / l); }
};
