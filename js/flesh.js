/* Hands as one continuous skin. A hand is described by simple rounded pieces (fingers, palm, thumb muscle, wrist); this melts them into
   a single surface, so fingers grow out of the palm with webbing and knuckles, and shades the creases. Shapes are kept and reused:
   only the colours are worked out again for another character. The knife hands bend, so their skin follows the finger joints. */
const Flesh = {
  kept: new Map(), H: .0041,
  sm(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
  step(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); },

  /* ----- pieces ----- */
  limb(P, R, c, o = {}) { // a bending round piece through points P with radii R
    const n = P.length, b = [9, 9, 9, -9, -9, -9], L = [0]; P.forEach((p, i) => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[k] - R[i] * 1.16); b[k + 3] = Math.max(b[k + 3], p[k] + R[i] * 1.16); } if (i) L.push(L[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2])); });
    const S = []; for (let i = 0; i < n - 1; i++) { const a = P[i], q = P[i + 1], x = q[0] - a[0], y = q[1] - a[1], z = q[2] - a[2]; S.push([a[0], a[1], a[2], x, y, z, 1 / Math.max(1e-10, x * x + y * y + z * z), R[i], R[i + 1] - R[i], i / (n - 1), 1 / (n - 1)]); }
    return { b, S, c, P, R, len: L[n - 1], ...o };
  },
  pad(x0, x1, y0, y1, z0, z1, c, rk = .96) { const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], r = Math.min(...h) * rk; return { b: [x0, y0, z0, x1, y1, z1], m: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: h.map(v => v - r), r, c }; },
  far(p, x, y, z) { // distance to one piece; for limbs this.u is how far along it is
    if (p.S) {
      if (p.ax !== undefined) { if (p.ax === 0) x = p.mid + (x - p.mid) / 1.13; else if (p.ax === 1) y = p.mid + (y - p.mid) / 1.13; else z = p.mid + (z - p.mid) / 1.13; }
      let d = 9; for (const s of p.S) { const X = x - s[0], Y = y - s[1], Z = z - s[2]; let t = (X * s[3] + Y * s[4] + Z * s[5]) * s[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = X - s[3] * t, b = Y - s[4] * t, c = Z - s[5] * t, e = Math.sqrt(a * a + b * b + c * c) - s[7] - s[8] * t; if (e < d) { d = e; this.u = s[9] + s[10] * t; } } return d;
    }
    const a = Math.abs(x - p.m[0]) - p.h[0], b = Math.abs(y - p.m[1]) - p.h[1], c = Math.abs(z - p.m[2]) - p.h[2], A = Math.max(a, 0), B = Math.max(b, 0), C = Math.max(c, 0); return Math.sqrt(A * A + B * B + C * C) + Math.min(Math.max(a, b, c), 0) - p.r;
  },
  out(b, x, y, z) { const a = Math.max(b[0] - x, x - b[3], 0), c = Math.max(b[1] - y, y - b[4], 0), d = Math.max(b[2] - z, z - b[5], 0); return a || c || d ? Math.sqrt(a * a + c * c + d * d) : 0; },
  at(M, x, y, z) { // the whole hand; also notes which piece is nearest
    let w = .06; this.who = null; for (const p of M.palm) { const q = p.k || .013; if (this.out(p.b, x, y, z) > w + q) continue; w = this.sm(w, this.far(p, x, y, z), q); } const palm = w; let near = w, U = 0, who = null;
    for (const f of M.fingers) { const o = this.out(f.b, x, y, z); if (o > w + .004 && o > near) continue; const d = this.far(f, x, y, z), u = this.u; if (d < near) { near = d; U = u; who = f; } const k = lerp(f.k || .013, .0012, this.step(f.k0 ?? .08, f.k1 ?? .42, u)); w = this.sm(w, this.sm(palm, d, k), .0011); }
    for (const p of M.trim) { if (this.out(p.b, x, y, z) > w) continue; const d = this.far(p, x, y, z); if (d < w) { w = d; who = p; } } this.who = who; this.u = U; return w;
  },

  /* ----- surface ----- */
  *melt(M, h) { // points, normals, faces, plus the piece, place along it and crease shade of every point
    const b = [9, 9, 9, -9, -9, -9]; for (const p of [...M.palm, ...M.fingers, ...M.trim]) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p.b[k]); b[k + 3] = Math.max(b[k + 3], p.b[k + 3]); }
    const q = 4, B = [0, 1, 2].map(k => Math.ceil((b[k + 3] - b[k] + h * 5) / h / q)), [X, Y, Z] = B.map(v => v * q + 1), x0 = b[0] - h * 2.5, y0 = b[1] - h * 2.5, z0 = b[2] - h * 2.5, F = new Float32Array(X * Y * Z).fill(1), D = new Uint8Array(X * Y * Z), r = q * h * .88 + .004;
    for (let k = 0; k < B[2]; k++) for (let j = 0; j < B[1]; j++, yield) for (let i = 0; i < B[0]; i++) { const d = this.at(M, x0 + (i + .5) * q * h, y0 + (j + .5) * q * h, z0 + (k + .5) * q * h), on = Math.abs(d) < r; if (!on && d > 0) continue; for (let c = 0; c <= q; c++) for (let e = 0; e <= q; e++) for (let a = 0; a <= q; a++) { const I = i * q + a + X * (j * q + e + Y * (k * q + c)); if (D[I]) continue; if (on) { D[I] = 1; F[I] = this.at(M, x0 + (i * q + a) * h, y0 + (j * q + e) * h, z0 + (k * q + c) * h); } else F[I] = -1; } }
    const id = new Int32Array(X * Y * Z).fill(-1), P = [], N = [], T = [], O = [], own = [], U = [], C = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], e = h * .4, g = [0, 0, 0];
    const grad = (x, y, z) => { const a = this.at(M, x + e, y - e, z - e), b = this.at(M, x - e, y - e, z + e), c = this.at(M, x - e, y + e, z - e), d = this.at(M, x + e, y + e, z + e); g[0] = a - b - c + d; g[1] = c - a - b + d; g[2] = b - a - c + d; const l = Math.hypot(...g) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return (a + b + c + d) / 4; };
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++, j % 4 || (yield)) for (let i = 0; i < X - 1; i++) {
      const I = i + X * (j + Y * k); let m = 0; for (let n = 0; n < 8; n++) if (F[I + C[n]] < 0) m |= 1 << n; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, c] of E) { if (((m >> a) & 1) === ((m >> c) & 1)) continue; const fa = F[I + C[a]], t = fa / (fa - F[I + C[c]]); x += lerp(a & 1, c & 1, t); y += lerp((a >> 1) & 1, (c >> 1) & 1, t); z += lerp(a >> 2, c >> 2, t); n++; }
      x = x0 + (i + x / n) * h; y = y0 + (j + y / n) * h; z = z0 + (k + z / n) * h; const d = clamp(grad(x, y, z), -h, h); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; grad(x, y, z);
      id[I] = P.length / 3; P.push(x, y, z); N.push(...g); let a = 0; for (const [s, w] of [[.0035, .5], [.009, .5]]) a += w * clamp(this.at(M, x + g[0] * s, y + g[1] * s, z + g[2] * s) / s, 0, 1); this.at(M, x - g[0] * .001, y - g[1] * .001, z - g[2] * .001); O.push(a); own.push(this.who); U.push(this.u);
    }
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const I = i + X * (j + Y * k), s = F[I] < 0; for (const [n, a, c] of [[1, X, X * Y], [X, X * Y, 1], [X * Y, 1, X]]) { if (F[I + n] < 0 === s) continue; const p = id[I - a - c], q = id[I - c], r = id[I], t = id[I - a]; if (p < 0 || q < 0 || r < 0 || t < 0) continue; s ? T.push(p, q, r, p, r, t) : T.push(p, r, q, p, t, r); } }
    return { P: new Float32Array(P), N: new Float32Array(N), T, O, own: own.map(o => o ? M.fingers.indexOf(o) >= 0 ? 1 + M.fingers.indexOf(o) : -1 - M.trim.indexOf(o) : 0), U };
  },
  /* making a hand takes a moment, so all of them are made a little at a time in the menu, before they are needed */
  later: null, todo: [], sig: '',
  warm(ms) {
    const c = UI.cfg, g = c.gloves !== 'none', sig = g ? 'g' : 'b'; if (this.sig !== sig) { this.sig = sig; this.todo = ['ak', 'p9', 'shiv', 'frag', ...Object.keys(FP.fore), 'mag44', 'flash', 'smoke', 'bomb'].filter((v, i, a) => a.indexOf(v) === i && (G[v] || v === 'bomb')); this.run = null; }
    const end = performance.now() + ms; while (performance.now() < end) {
      if (this.run) { const s = this.run[1].next(); if (s.done) { if (!this.kept.has(this.run[0])) this.kept.set(this.run[0], s.value); this.run = this.jobs.shift(); } continue; }
      const id = this.todo.shift(); if (!id) return; this.jobs = []; this.later = (key, M, h) => { if (!this.kept.has(key)) this.jobs.push([key, this.melt(M, h)]); }; const n = Hands.nail; try { G[id] && G[id].melee ? [1, -1].forEach(s => Hands.knife(s, c)) : FP.hands(id, g ? c.gloves : c.skin, g); } finally { this.later = null; Hands.nail = n; } this.run = this.jobs.shift();
    }
  },
  shape(key, M, h) { let k = this.kept.get(key); if (!k && this.later) { this.later(key, M, h); return null; } if (!k) { const L = this.melt(M, h); let s; do s = L.next(); while (!s.done); k = s.value; this.kept.set(key, k); if (this.kept.size > 120) this.kept.delete(this.kept.keys().next().value); } return k; },

  /* ----- colour ----- */
  geo(k, M, c, tip, glove, flat) { // tip: fingertip colour
    const g = new THREE.BufferGeometry(), n = k.P.length / 3, A = new Float32Array(n * 3), col = v => { const o = new THREE.Color(v); return [o.r, o.g, o.b]; }, base = col(c), tp = col(tip), tr = M.trim.map(p => col(p.c)), fc = M.fingers.map(f => f.c === c ? base : col(f.c));
    for (let i = 0; i < n; i++) { const w = k.own[i], u = k.U[i], ao = k.O[i], x = k.P[i * 3], y = k.P[i * 3 + 1], z = k.P[i * 3 + 2]; let q = w < 0 ? tr[-1 - w] : w > 0 ? fc[w - 1] : base, t = 0; if (w > 0) { t = this.step(.8, .95, u); if (!glove) t = Math.max(t, .45 * Math.exp(-(((u - .42) / .06) ** 2)), .35 * Math.exp(-(((u - .74) / .05) ** 2))); } if (!glove && M.warm) for (const v of M.warm) t = Math.max(t, .75 * Math.exp(-((x - v[0]) ** 2 + (y - v[1]) ** 2 + (z - v[2]) ** 2) / 6e-5)); const s = lerp(flat ? .74 : glove ? .5 : .56, 1.02, ao) * (glove && w > 0 ? 1 - .28 * Math.exp(-(((u - .78) / .02) ** 2)) : 1), f = glove ? 0 : 1 - ao; for (let j = 0; j < 3; j++) A[i * 3 + j] = Math.min(1, lerp(q[j], tp[j], t) * s * (j ? 1 - f * (j === 1 ? .16 : .2) : 1)); }
    if (flat) { const L = k.T, P = new Float32Array(L.length * 3), N = new Float32Array(L.length * 3), C = new Float32Array(L.length * 3); L.forEach((v, i) => { for (let j = 0; j < 3; j++) { P[i * 3 + j] = k.P[v * 3 + j]; N[i * 3 + j] = k.N[v * 3 + j]; C[i * 3 + j] = A[v * 3 + j]; } }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
    g.setAttribute('position', new THREE.BufferAttribute(k.P.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(k.N.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); g.setIndex(k.T); return g;
  },
  nail(p, dir, up, r, c, lip, lite) { // a curved plate lying on the fingertip, with a paler edge
    const V = Clay.V, z = V(...dir).normalize(), o = V(...up).addScaledVector(z, -z.dot(V(...up))).normalize(), x = z.clone().cross(o), P = [], N = [], C = [], a = new THREE.Color(c), b = new THREE.Color(lip), R = lite ? 3 : 7, W = lite ? 3 : 6, at = (i, j) => { const v = i / R * 2 - 1, w = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v), 4))) * lerp(.9, 1, i / R), q = (j / W * 2 - 1) * w * .82; const e = Math.sin(q), f = Math.cos(q), edge = i === 0 || i === R || j === 0 || j === W, rr = r * (edge ? .95 : 1.055), l = r * (v * .82 - .1), dn = l > 0 ? Math.sqrt(1 - (l / r) ** 2 * .72) : 1; return [V(...p).addScaledVector(x, e * rr * dn).addScaledVector(o, f * rr * dn).addScaledVector(z, l), x.clone().multiplyScalar(e).addScaledVector(o, f + .25).normalize(), i >= R - 1 ? b : a]; };
    for (let i = 0; i < R; i++) for (let j = 0; j < W; j++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const [q, n, k] = at(i + u, j + v); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); C.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); for (const [k, A] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A, 3)); return g;
  },
  join(L) { const o = new THREE.BufferGeometry(), I = []; let base = 0; for (const g of L) { const n = g.attributes.position.count; if (g.index) for (const v of g.index.array) I.push(v + base); else for (let i = 0; i < n; i++) I.push(i + base); base += n; } for (const k of ['position', 'normal', 'color']) { const A = new Float32Array(base * 3); let n = 0; for (const g of L) { A.set(g.attributes[k].array, n); n += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(A, 3)); } o.setIndex(I); return o; },
  trim(c) { const k = new THREE.Color(c), l = k.r * .3 + k.g * .6 + k.b * .1; return l < .05 ? this.mix(c, '#8b939d', .3) : tone(c, .7); }, // panels on gloves: lighter on dark ones, darker on the rest
  mix(a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); },
  tips(c) { return this.lum(c) < .05 ? this.mix(c, '#8b939d', .12) : tone(c, .82); },
  lum(c) { const k = new THREE.Color(c); return k.r * .3 + k.g * .6 + k.b * .1; },
  nails(c) { const n = Hands.nail; return n ? [n, n] : [Hands.blush(tone(c, this.lum(c) < .12 ? 1.5 : 1.1), .12), tone(c, this.lum(c) < .12 ? 2.1 : 1.32)]; },
  R(u, r, root) { const g = (a, w) => Math.exp(-(((u - a) / w) ** 2)); return r * (1.05 - .14 * u + .06 * g(.42, .07) + .045 * g(.74, .05) - .035 * g(.58, .06) + .03 * g(.9, .06) - .1 * this.step(.94, 1, u) + root * Math.max(0, 1 - u / .55) ** 1.4); }, // thickness of a finger from knuckle to tip
};
{
  /* the pieces hands.js and grenades.js place around each weapon */
  Hands.finger = function (P, r, c, tip, nail, root = 0) {
    const n = 13, q = Clay.curve(P.map(p => Clay.V(...p)), n - 1), f = Flesh.limb(q.map(v => [v.x, v.y, v.z]), q.map((_, i) => Flesh.R(i / (n - 1), r, root)), c, { nail, r, thumb: !!root });
    if (!root) for (const k of [1, 2]) { const v = P.map(p => p[k]), a = Math.min(...v), b = Math.max(...v); if (b - a < .004) { f.ax = k; f.mid = (a + b) / 2; break; } } if (root) { f.k = .018; f.k0 = .2; f.k1 = .6; } return [f];
  };
  Hands.flesh = (P, R, c) => { const q = Clay.curve(P.map(p => Clay.V(...p)), 6); return Flesh.limb(q.map(v => [v.x, v.y, v.z]), q.map((_, i) => { const x = i / 6 * (R.length - 1), j = Math.min(R.length - 2, Math.floor(x)); return lerp(R[j], R[j + 1], x - j); }), c); };
  Hands.pad = (x0, x1, y0, y1, z0, z1, c) => Flesh.pad(x0, x1, y0, y1, z0, z1, c);
  Hands.wrist = (from, w, c) => { const { V } = Clay, A = V(...w.at), D = V(...w.to).sub(A).normalize(), B = V(...from), m = B.clone().lerp(A, .55), e = A.clone().addScaledVector(D, .085); return [Flesh.limb([B, m, A, e].map(v => [v.x, v.y, v.z]), [.026, .0285, .0275, .0305], c)]; };
  Hands.box = (out, n, T) => { const b = [9, 9, 9, -9, -9, -9]; for (const p of T) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p.b[k]); b[k + 3] = Math.max(b[k + 3], p.b[k + 3]); } out['c' + n] = [(b[0] + b[3]) / 2, b[1] + .02, (b[2] + b[5]) / 2]; };
  Hands.melt = (T, key, c, glove) => { // pieces to one hand
    const M = { palm: [], fingers: [], trim: [] }; for (const p of T.flat()) (p.r !== undefined && p.S ? M.fingers : p.c === c ? M.palm : M.trim).push(p); for (const p of M.trim) { p.r += .0024; p.b = p.b.map((v, i) => v + (i < 3 ? -.0024 : .0024)); } const k = Flesh.shape(key + (glove ? 'g' : 'b'), M, Flesh.H); if (!k) return []; const L = [Flesh.geo(k, M, c, glove ? Flesh.tips(c) : Hands.blush(c, .2), glove)];
    if (!glove) { const [a, b] = Flesh.nails(c); for (const f of M.fingers) if (f.nail) { const n = f.P.length, e = f.P[n - 1], q = f.P[n - 2]; L.push(Flesh.nail(e, [0, 1, 2].map(i => e[i] - q[i]), f.nail, f.R[n - 1] * 1.06, a, b)); } }
    return [Object.assign(Flesh.join(L), { name: 'done' })];
  };

  /* the knife hands: the same joints as Knife.hand under one skin. A half-turned helper joint sits at every bend, which keeps knuckles full */
  const MAT = Style.paintLight(new THREE.MeshLambertMaterial({ vertexColors: true })), WD = [.0106, .0109, .0106, .0098], LK = [.95, 1.04, 1, .88], SPREAD = [.2, .05, -.1, -.28];
  Hands.knife = function (s, cfg) {
    const { V } = Clay, glove = cfg.gloves !== 'none', c = glove ? cfg.gloves : cfg.skin, root = new THREE.Group(), F = [], T = [], B = [root], tag = s > 0 ? 'R' : 'L', d = Flesh.trim(c), G = at => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; at.add(g); return g; };
    const half = (at, g) => { const h = G(at); h.position.copy(g.position); h.quaternion.copy(g.quaternion); h.userData = { of: g, q: g.quaternion.clone() }; return h; }, H = [];
    for (let i = 0; i < 4; i++) { let at = root; const J = []; for (let j = 0; j < 3; j++) { const g = G(at); if (j) g.position.z = -Knife.LEN[j - 1] * (j === 1 ? 1 : LK[i]); else g.position.set(s * (-.0315 + i * .021), -.003, -.0977 + i * .0075); g.rotation.set(j ? -.12 : -.04, j ? 0 : s * SPREAD[i], 0); const h = half(at, g); H.push(h); B.push(h, g); at = g; J.push(g); } F.push(J); }
    const TD = Knife.POSE.open.t, aim = i => new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), V(TD[i][0] * s, TD[i][1], TD[i][2]).normalize()); let tp = V(s * -.036, -.008, -.012);
    for (const [i, l] of [[0, .044], [1, .036]]) { const g = G(root); g.quaternion.copy(aim(i)); g.position.copy(tp); tp = tp.clone().add(V(0, 0, -l).applyQuaternion(g.quaternion)); g.userData.l = l; const h = half(root, g); H.push(h); B.push(h, g); T.push(g); }
    root.updateMatrixWorld(true); const wp = (g, x, y, z) => g.localToWorld(V(x, y, z)), arr = v => [v.x, v.y, v.z], M = { palm: [], fingers: [], trim: [] };
    const chain = (Q, r, root0) => { const L = [0]; Q.forEach((p, i) => i && L.push(L[i - 1] + p.distanceTo(Q[i - 1]))); const n = 15, P = Array.from({ length: n }, (_, k) => { const x = k / (n - 1) * L[L.length - 1]; let i = 0; while (i < L.length - 2 && x > L[i + 1]) i++; return arr(Q[i].clone().lerp(Q[i + 1], (x - L[i]) / (L[i + 1] - L[i]))); }); return Object.assign(Flesh.limb(P, P.map((_, k) => Flesh.R(k / (n - 1), r, root0)), c, { r }), { L }); };
    F.forEach((J, i) => { const e = Knife.LEN[2] * LK[i]; M.fingers.push(chain([wp(J[0], 0, 0, 0), wp(J[1], 0, 0, 0), wp(J[2], 0, 0, 0), wp(J[2], 0, 0, -e)], WD[i], 0)); }); const tf = chain([wp(T[0], 0, 0, 0), wp(T[1], 0, 0, 0), wp(T[1], 0, 0, -.036)], .0116, .42); Object.assign(tf, { k: .02, k0: .2, k1: .62 }); M.fingers.push(tf);
    const X = (x, y, z) => [s * x, y, z], limb = (P, R, q = c) => Flesh.limb(P, R, q);
    for (let i = 0; i < 4; i++) { const k = F[i][0].position; M.palm.push(limb([X(-.017 + i * .0115, .0005, .004), arr(k)], [.0145, .0116 - (i === 3 ? .0008 : 0)]), limb([X(-.011 + i * .0075, .0112, -.012), [k.x * .8, .0092, k.z + .03], [k.x, .0045, k.z + .004]], [.003, .0046, .0088])); M.palm[M.palm.length - 1].k = .0055; M.palm.push(Object.assign(limb([[k.x, .0066, k.z + .005], [k.x, .0056, k.z + .0005]], [.0089, .0089]), { k: .006 })); }
    M.palm.push(limb([X(-.014, -.004, .004), X(-.031, -.007, -.022), X(-.037, -.006, -.046)], [.016, .0172, .011]), limb([X(.019, -.005, .006), X(.03, -.005, -.03), X(.034, -.003, -.062)], [.0145, .0138, .0105]), limb([X(-.009, 0, .002), X(-.0075, 0, .034)], [.0195, .0175]), limb([X(.009, 0, .002), X(.0075, 0, .034)], [.019, .0172]));
    M.warm = F.map(J => [J[0].position.x, .012, J[0].position.z + .002]); if (glove) { for (let i = 0; i < 4; i++) { const k = F[i][0].position; M.trim.push(limb([[k.x, .0116, k.z + .009], [k.x, .0108, k.z - .004]], [.0082, .0078], d)); } M.trim.push(...[-1, 0, 1].map(i => limb([X(-.002 + i * .0125, .0112 - i * .0006, -.026), X(-.0045 + i * .0142, .0112 - i * .001, -.064 + (i + 1) * .004)], [.0082, .0082], d))); }
    const k = Flesh.shape('knife' + tag + (glove ? 'g' : 'b'), M, Flesh.H); if (!k) return null; if (!k.W) this.weigh(k, M, B, s);
    const g = Flesh.geo(k, M, c, glove ? Flesh.tips(c) : this.blush(c, .2), glove); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(k.I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(k.W, 4));
    const m = new THREE.SkinnedMesh(g, MAT); m.frustumCulled = false; m.userData.kn = tag; root.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); (this.old ||= {})[tag] && this.old[tag].dispose(); this.old[tag] = m.skeleton;
    if (!glove) { const [a, b] = Flesh.nails(c); [...F.map((J, i) => [J[2], Knife.LEN[2] * LK[i], M.fingers[i]]), [T[1], .036, tf]].forEach(([at, l, f]) => { const n = new THREE.Mesh(Flesh.nail([0, 0, -l], [0, 0, -1], [0, 1, 0], f.R[14] * 1.07, a, b), SKINMAT); n.userData.kn = tag; at.add(n); }); }
    return { root, F, T, H, s };
  };
  Hands.weigh = function (k, M, B, s) { // which joints move each point of the skin
    const n = k.P.length / 3, I = k.I = new Uint16Array(n * 4), W = k.W = new Float32Array(n * 4); void B; void s;
    for (let v = 0; v < n; v++) {
      const x = k.P[v * 3], y = k.P[v * 3 + 1], z = k.P[v * 3 + 2]; let f = 0, best = 9; M.fingers.forEach((p, i) => { const d = Flesh.far(p, x, y, z); if (d < best) { best = d; f = i; } });
      const p = M.fingers[f], th = f === 4, a = p.P[0], b = p.P[1], l = p.len / (p.P.length - 1); Flesh.far(p, x, y, z); let q = Flesh.u * p.len; const back = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / l; if (back < l) q = Math.min(q, back);
      const off = Flesh.step(th ? .024 : .008, .001, best), w = new Map(), add = (i, h) => h > 1e-4 && w.set(i, (w.get(i) || 0) + h), base = 1 + f * 6, at = p.L.slice(0, -1); let on = -1, t = 1; // on: last joint passed, t: how far through the bend
      at.forEach((L, j) => { const r = th ? j ? .012 : .024 : j ? .0105 : .0125, e = clamp((q - L + r) / (2 * r), 0, 1); if (e > 0) { on = j; t = e * e * (3 - 2 * e); } });
      if (on < 0) add(0, 1); else { const id = j => j < 0 ? 0 : base + j * 2 + 1, m = base + on * 2, A = t < .5 ? [[id(on - 1), 1 - 2 * t], [m, 2 * t]] : [[m, 2 - 2 * t], [id(on), 2 * t - 1]]; for (const [i, h] of A) { add(i, h * off); add(0, h * (1 - off)); } }
      [...w].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([i, h], j) => { I[v * 4 + j] = i; W[v * 4 + j] = h; }); let S = 0; for (let j = 0; j < 4; j++) S += W[v * 4 + j]; for (let j = 0; j < 4; j++) W[v * 4 + j] /= S;
    }
  };
  const shape = Knife.shape; Knife.shape = function (h, ...a) { shape.call(this, h, ...a); if (h.H) for (const g of h.H) { const { of, q } = g.userData; g.position.copy(of.position); g.quaternion.copy(q).slerp(of.quaternion, .5); } };

  /* everyone's hands on the character itself: the same skin, with fewer faces */
  sculptHand = function (W, s, c, tip, nail) {
    const f = W === FORM.female, m = f ? .92 : 1.12, q = (x, y, z) => [-s * x * m, y * m, z * m], mid = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), M = { palm: [], fingers: [], trim: [] }, R = L => L.map(r => r * m), tc = tip || c;
    for (let i = 0; i < 4; i++) { const z = -.031 + i * .0205, l = [1, 1.09, 1.03, .84][i], a = q(.004, -.082, z), k = q(.003, -.118 * (.55 + l * .45), z * 1.02), n = q(.034 * l, -.133 * (.6 + l * .4), z * 1.02), t = q(.052 * l, -.107, z); M.fingers.push(Object.assign(Flesh.limb([a, mid(a, k, .55), k, mid(k, n, .5), n, mid(n, t, .7), t], R([.0112, .0102, .0107, .0096, .0099, .0088, .0066]), tip || c), { r: 1, k: .012 * m })); M.palm.push(Flesh.limb([q(.001, -.02, z * .55), a], R([.013, .0112]), c)); }
    M.fingers.push(Object.assign(Flesh.limb([q(.004, -.022, -.024), q(.01, -.042, -.044), q(.022, -.07, -.056), q(.038, -.092, -.056), q(.046, -.1, -.054)], R([.0165, .015, .0117, .0107, .0074]), c), { r: 1, k: .018, k0: .2, k1: .6 }));
    M.palm.push(Flesh.limb([q(.004, -.02, -.012), q(.01, -.045, -.027)], R([.016, .0145]), c), Flesh.limb([q(.003, -.02, .014), q(.006, -.06, .026)], R([.015, .0125]), c), Flesh.limb([q(0, .008, -.008), q(0, -.02, -.012)], R([.0175, .0165]), c), Flesh.limb([q(0, .008, .008), q(0, -.02, .012)], R([.0175, .0165]), c));
    const k = Flesh.shape('body' + s + f, M, .0092 * m), L = [Flesh.geo(k, M, c, tc, true, true)]; if (nail) for (const p of M.fingers) { const n = p.P.length, e = p.P[n - 1], b = p.P[n - 2], d = e.map((v, i) => v - b[i]); L.push(Flesh.nail(e, d, p === M.fingers[4] ? [-s * .2, -.5, -1] : [-s, -.6, 0], p.R[n - 1] * 1.08, nail, nail, true)); } if (L.length < 2) return L[0]; const P = Clay.joinUp(L); return P;
  };
  const tick = Game.frame; if (tick) Game.frame = function (...a) { const r = tick.apply(this, a); if (UI.cfg) Flesh.warm(this.state === 'play' ? 1.5 : 5); return r; };
}
