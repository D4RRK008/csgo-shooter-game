/* Modelled characters. Every piece here is real geometry in body space, hung on the same joints as the older box figures (see body.js),
   so walking, aiming, reloading, falling over and hits all work as before. Angles are in degrees from the front, positive to the character's +x side. */
const tone = (c, k) => { const o = {}; new THREE.Color(c).getRGB(o, THREE.SRGBColorSpace); const f = v => Math.round(clamp(v * k + (k > 1 ? (k - 1) * .035 : 0), 0, 1) * 255); return `rgb(${f(o.r)},${f(o.g)},${f(o.b)})`; }; // darker or lighter without turning grey
const Clay = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, col = c => new THREE.Color(c);
  const geo = (P, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  /* a grid of points [rows][columns] to faces; the outside is where row direction x column direction points */
  function skin(G, c, o = {}) {
    const P = [], C = [], n = G[0].length, wrap = o.wrap ? n : n - 1, memo = {}, K = typeof c === 'function' ? (i, j) => { const k = c(i, j); return memo[k] ||= col(k); } : (memo.x = col(c), () => memo.x);
    const t = (a, b, d, k) => { if (o.flip) [b, d] = [d, b]; if (a.distanceToSquared(b) < 1e-11 || b.distanceToSquared(d) < 1e-11 || a.distanceToSquared(d) < 1e-11) return; for (const v of [a, b, d]) { P.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } };
    for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < wrap; j++) { const q = (j + 1) % n, a = G[i][j], b = G[i][q], d = G[i + 1][j], e = G[i + 1][q], k = K(i, j); if ((i + j) % 2) { t(a, d, b, k); t(b, d, e, k); } else { t(a, d, e, k); t(a, e, b, k); } }
    const cap = (R, up, k) => { const m = V(0, 0, 0); R.forEach(v => m.add(v)); m.multiplyScalar(1 / R.length); for (let j = 0; j < R.length; j++) { const a = R[j], b = R[(j + 1) % R.length]; up ? t(m, b, a, k) : t(m, a, b, k); } };
    if (o.cap !== 0 && o.wrap) { if (o.cap !== 2) cap(G[0], false, K(0, 0)); if (o.cap !== 1) cap(G[G.length - 1], true, K(G.length - 2, 0)); } return geo(P, C);
  }
  /* rings, low to high: [y, half width, front depth, back depth, x shift, z shift] */
  const sup = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), 2 / p);
  const at = (R, y) => { let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [0, 1, 2, 3, 4, 5].map(q => lerp(a[q] ?? (q === 2 || q === 3 ? a[1] : 0), b[q] ?? (q === 2 || q === 3 ? b[1] : 0), k)); };
  const pt = (r, a, off = 0, p = 2.25) => { const s = sup(Math.sin(a * RAD), p), c = sup(Math.cos(a * RAD), p); return V((r[4] || 0) + s * (r[1] + off), r[0], (r[5] || 0) - c * ((c > 0 ? r[2] ?? r[1] : r[3] ?? r[1]) + off)); };
  function loft(R, c, o = {}) { // n sides, arc [from, to], f(point, angle, row): final nudge
    const n = o.n || 14, A = o.arc, L = []; for (let j = 0; j < (A ? n + 1 : n); j++) L.push(A ? lerp(A[0], A[1], j / n) : j / n * 360 + (o.turn || 0));
    const rows = o.rows ? Array.from({ length: o.rows + 1 }, (_, i) => at(R, lerp(R[0][0], R[R.length - 1][0], i / o.rows))) : R.map(r => at(R, r[0])); rows.forEach((r, i) => { r[0] = o.rows ? r[0] : R[i][0]; });
    const G = rows.map((r, i) => L.map((a, j) => { const v = pt(r, a, o.off || 0, o.p); return o.f ? o.f(v, a, i, j) || v : v; })); return skin(G, c, { wrap: !A, cap: o.cap });
  }
  /* cloth, armour or a strap with real thickness, lying over rings R between two heights */
  function shell(R, y0, y1, off, th, c, o = {}) {
    const n = o.n || 18, A = o.arc, rows = o.rows || 1, L = []; for (let j = 0; j < (A ? n + 1 : n); j++) L.push(A ? lerp(A[0], A[1], j / n) : j / n * 360);
    const row = (q, d) => L.map((a, j) => { const dy = o.dy ? o.dy(a, q) : 0, y = lerp(y0, y1, q) + dy, r = at(R, y); r[0] = y; const v = pt(r, a, off + d + (o.puff ? o.puff(a, q) : 0), o.p); return o.f ? o.f(v, a, q) || v : v; });
    const G = [row(0, 0)]; for (let i = 0; i <= rows; i++) G.push(row(i / rows, th)); G.push(row(1, 0)); if (!A || o.inner) { for (let i = rows - 1; i >= 0; i--) G.push(row(i / rows, 0)); }
    const L2 = [skin(G, c, { wrap: !A, cap: 0 })]; if (A) for (const e of [0, L.length - 1]) { const S = Array.from({ length: rows + 1 }, (_, i) => [G[i + 1][e], pt((r => { r[0] = lerp(y0, y1, i / rows) + (o.dy ? o.dy(L[e], i / rows) : 0); return r; })(at(R, lerp(y0, y1, i / rows))), L[e], off, o.p)]); L2.push(skin(S, typeof c === 'function' ? c(0, 0) : c, { flip: !e })); } return L2;
  }
  function tube(pts, r, c, o = {}) { // along points; wide: stretch across, up: which way the flat side faces, tip: end in a point
    const n = o.n || 6, N = pts.length, T = pts.map((p, i) => V(0, 0, 0).subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize()), G = []; let h = (o.up || V(0, 0, -1)).clone();
    pts.forEach((p, i) => { const t = T[i], a = h.clone().addScaledVector(t, -h.dot(t)); if (a.lengthSq() < 1e-6) a.set(1, 0, 0).addScaledVector(t, -t.x); a.normalize(); if (!o.fixed) h = a; const b = V(0, 0, 0).crossVectors(t, a), R = typeof r === 'function' ? r(i / (N - 1)) : Array.isArray(r) ? r[i] : r; G.push(Array.from({ length: n }, (_, j) => { const q = (j + (o.turn || 0)) / n * Math.PI * 2; return p.clone().addScaledVector(a, Math.cos(q) * R * (o.thick ?? 1)).addScaledVector(b, Math.sin(q) * R * (o.wide || 1)); })); });
    return skin(G.reverse(), c, { wrap: 1 });
  }
  const curve = (P, n = 8) => new THREE.CatmullRomCurve3(P, false, 'centripetal').getPoints(n);
  const lock = (P, w, c, o = {}) => tube(curve(P, o.seg || 7), q => w * (q < .25 ? .55 + q * 1.8 : Math.max(.04, 1 - Math.pow((q - .25) / .75, o.pw || 1.7))), c, { n: 4, thick: o.thick || .42, up: o.up, ...o }); // a chunk of hair
  const paint = (g, c) => { if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } const k = col(c), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  const bx = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0, r = .004) => { const b = Math.min(r, w * .3, h * .3, d * .3), g = new THREE.BoxGeometry(w, h, d); if (r) { g.dispose(); const X = w / 2, Y = h / 2, Z = d / 2, q = (y, i) => [[X - i, Z], [X, Z - b], [X, -Z + b], [X - i, -Z], [-X + i, -Z], [-X, -Z + b], [-X, Z - b], [-X + i, Z]].map(p => V(p[0], y, p[1])), k = (y) => q(y, b).map(p => V(p.x * (1 - b / X), y, p.z * (1 - b / Z))); const G = [k(-Y), q(-Y + b, b), q(Y - b, b), k(Y)].map(R => R.reverse()); return place(skin(G, c, { wrap: 1 }), x, y, z, rx, ry, rz); } return place(paint(g, c), x, y, z, rx, ry, rz); };
  /* put a piece made around the origin (its back towards +z) onto the surface */
  const stick = (g, R, y, a, off = 0, p, tilt = 0) => { const r = at(R, y), u = pt(r, a - 4, 0, p), w = pt(r, a + 4, 0, p), v = pt(r, a, off, p), t = w.sub(u).normalize(), ang = Math.atan2(-t.z, t.x), up = pt(at(R, y + .03), a, 0, p), dn = pt(at(R, y - .03), a, 0, p), nx = -t.z, lean = o => { const d = V(0, 0, 0).subVectors(up, dn), out = V(t.z, 0, -t.x); return Math.atan2(d.dot(out), .06); }; void nx; if (tilt) g.rotateZ(tilt); g.rotateX(clamp(-lean() * .9, -.4, .4)); g.rotateY(ang); g.translate(v.x, y, v.z); return g; };
  const buckle = (w, h, c, t = .006) => [bx(w, t, .008, 0, h / 2, -.004, c, 0, 0, 0, 0), bx(w, t, .008, 0, -h / 2, -.004, c, 0, 0, 0, 0), bx(t, h, .008, w / 2, 0, -.004, c, 0, 0, 0, 0), bx(t, h, .008, -w / 2, 0, -.004, c, 0, 0, 0, 0), bx(w * .55, t * .7, .006, w * .18, 0, -.007, tone(c, .8), 0, 0, 0, 0)];
  const cross = (h, c, t = .005) => { const w = h * .13, A = (sx, sy, x, y) => bx(sx, sy, t, x, y, -t / 2, c, 0, 0, 0, 0); return [A(w, h, 0, 0), A(h * .6, w, 0, h * .16), A(w * 1.7, w * .7, 0, h * .5), A(w * 1.7, w * .7, 0, -h * .5), A(w * .7, w * 1.7, h * .3, h * .16), A(w * .7, w * 1.7, -h * .3, h * .16)]; };
  const chain = (P, r, c) => { const q = new THREE.CatmullRomCurve3(P), n = Math.max(2, Math.round(q.getLength() / (r * 2.5))), L = []; for (let i = 0; i <= n; i++) { const p = q.getPoint(i / n), t = q.getTangent(i / n), g = paint(new THREE.TorusGeometry(r, r * .32, 3, 5), i % 2 ? c : tone(c, .82)); g.scale(1.35, .85, 1); if (i % 2) g.rotateX(Math.PI / 2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), t)); L.push(g.translate(p.x, p.y, p.z)); } return L; };
  const rose = (r, c) => { const L = [paint(new THREE.IcosahedronGeometry(r * .34, 0), tone(c, .55))]; for (const [n, d, h, s, k] of [[3, .3, .3, .42, .75], [5, .58, .16, .55, .95], [7, .88, 0, .62, 1.15]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + n, g = paint(new THREE.SphereGeometry(r * s, 5, 4, 0, Math.PI, 0, Math.PI), tone(c, k * (i % 2 ? 1 : .88))); g.scale(1, .95, .34); g.rotateX(-.5 + h); g.translate(0, 0, r * d); g.rotateY(a); L.push(g.translate(0, h * r * 1.2, 0)); } for (const g of L) g.rotateX(-Math.PI / 2); return L; };
  const poly = (Q, f, c, off) => { const S = Q.map(q => new THREE.Vector2(q[0], q[1])), P = [], C = [], k = col(c); if (THREE.ShapeUtils.isClockWise(S)) S.reverse(); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(S, [])) for (const i of [a, d, b]) { P.push(S[i].x, S[i].y, f(S[i].x, S[i].y) - off); C.push(k.r, k.g, k.b); } return geo(P, C); };
  function done(list, soft = 0, grit = .05) { // join pieces; soft: how far flat faces blend together
    const L = list.flat(9).filter(Boolean); let n = 0; for (const g of L) n += g.attributes.position.count; const P = new Float32Array(n * 3), C = new Float32Array(n * 3); n = 0; for (const g of L) { P.set(g.attributes.position.array, n); C.set(g.attributes.color.array, n); n += g.attributes.position.array.length; g.dispose(); }
    const o = geo(P, C); return facet(soft ? soften(o, soft) : o, grit);
  }
  const joinUp = L => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { let n = 0; for (const g of L) n += g.attributes[k].array.length; const A = new Float32Array(n); n = 0; for (const g of L) { A.set(g.attributes[k].array, n); n += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(A, 3)); } L.forEach(g => g.dispose()); return o; };
  return { V, RAD, skin, at, pt, loft, shell, tube, curve, lock, paint, bx, stick, buckle, cross, chain, rose, poly, done, joinUp };
})();

/* ---------- the two bodies ---------- */
const FORM = {
  male: { armX: .212, legX: .1, head: .93,
    t: [[-.1, .06, .06, .07], [-.06, .14, .098, .112], [.02, .166, .104, .12], [.1, .16, .104, .106], [.19, .158, .104, .098], [.29, .175, .113, .106], [.38, .195, .124, .118], [.46, .2, .114, .122], [.53, .185, .09, .11], [.575, .13, .072, .09], [.605, .072, .062, .072], [.66, .06, .06, .064]],
    a: [[-.31, .03], [-.28, .046, .048, .046], [-.2, .05, .054, .05], [-.12, .056, .06, .057], [-.05, .066, .068, .068], [.0, .066, .066, .068], [.035, .05, .052, .054], [.055, .02]],
    f: [[-.275, .03, .034, .034], [-.22, .032, .037, .036], [-.14, .043, .046, .044], [-.07, .05, .052, .05], [-.02, .048, .048, .049], [.015, .04], [.035, .015]],
    l: [[-.46, .04], [-.43, .062, .066, .062], [-.34, .07, .078, .07], [-.22, .084, .092, .088], [-.1, .096, .1, .106], [-.02, .098, .1, .11], [.04, .07, .08, .08]],
    s: [[-.39, .04, .042, .046], [-.32, .043, .044, .05], [-.24, .053, .05, .066], [-.14, .062, .056, .08], [-.06, .058, .06, .066], [0, .058, .064, .058], [.035, .035]],
    h: [[0, .036, .086, .02], [.05, .056, .102, .036], [.13, .073, .107, .056], [.25, .083, .107, .084], [.4, .089, .104, .108], [.56, .092, .101, .12], [.72, .091, .102, .122], [.86, .08, .09, .108], [.95, .054, .06, .076], [1, .012, .014, .02]] },
  female: { armX: .17, legX: .094, head: .89,
    t: [[-.1, .05, .05, .06], [-.06, .136, .084, .104], [.0, .162, .09, .116], [.06, .158, .09, .11], [.13, .134, .084, .092], [.2, .118, .08, .08], [.28, .124, .084, .084], [.36, .139, .094, .092], [.42, .146, .094, .095], [.48, .148, .082, .094], [.535, .14, .068, .084], [.575, .1, .056, .07], [.605, .056, .048, .056], [.66, .044, .044, .048]],
    a: [[-.31, .02], [-.28, .035, .037, .036], [-.2, .037, .04, .038], [-.12, .041, .044, .042], [-.05, .048, .05, .049], [.0, .049, .049, .05], [.03, .038, .038, .04], [.048, .014]],
    f: [[-.275, .023, .026, .026], [-.22, .025, .029, .028], [-.14, .033, .036, .034], [-.07, .038, .04, .038], [-.02, .036, .036, .037], [.015, .03], [.03, .012]],
    l: [[-.46, .034], [-.43, .052, .056, .052], [-.34, .061, .068, .06], [-.22, .077, .084, .08], [-.1, .091, .093, .1], [-.02, .094, .092, .105], [.04, .066, .072, .078]],
    s: [[-.39, .031, .033, .037], [-.32, .034, .035, .042], [-.24, .044, .041, .057], [-.14, .052, .046, .068], [-.06, .047, .049, .055], [0, .048, .053, .048], [.035, .028]],
    h: [[0, .03, .083, .02], [.05, .046, .095, .034], [.13, .061, .103, .054], [.25, .073, .103, .082], [.4, .084, .1, .104], [.56, .089, .097, .116], [.72, .088, .098, .118], [.86, .077, .086, .104], [.95, .052, .057, .074], [1, .012, .014, .02]] },
};
for (const b in FORM) for (const k of 'tafls') for (const q of FORM[b][k]) { q[2] ??= q[1]; q[3] ??= q[1]; } // round where no depth is given
for (const k of 'af') for (const q of FORM.female[k]) for (const i of [1, 2, 3]) q[i] *= .93;
const HY = t => .042 + t * .285; // face heights: 0 chin, 1 crown

/* a modelled face: brow, sockets, nose, cheeks, lips and chin are shaped into the head, eyes are layered pieces */
function sculptHead(c, W, o = {}) {
  const { V, RAD, skin, at, pt, tube, lock, curve, poly, done, bx, paint } = Clay, fem = W === FORM.female, H = W.h, K = c.skin, g = (v, m, s) => Math.exp(-(((v - m) / s) ** 2)), out = [];
  const bump = (x, t) => { const a = Math.abs(x) / .088, n = fem ? 1 : 1.3; return g(a, 0, .1 * n) * (g(t, .425, .042) * .019 + g(t, .5, .1) * .011) * n + g(a, .17 * n, .07) * g(t, .4, .028) * .006 * n + g(a, 0, .3) * (g(t, .3, .025) * .005 + g(t, .235, .028) * .006) - g(a, 0, .3) * g(t, .18, .025) * .003 + g(a, 0, .26) * g(t, .1, .06) * .008 - g(a, .46, .2) * g(t, .565, .06) * .01 + g(a, .42, .36) * g(t, .675, .045) * (fem ? .004 : .008) + g(a, .68, .2) * g(t, .43, .07) * .006 - g(a, .72, .2) * g(t, .24, .08) * .004; };
  const P = 2.35, ring = t => { const r = at(H, t); r[0] = HY(t); return r; }, zAt = (x, y) => { const t = (y - .042) / .285, r = at(H, t), u = Math.min(.999, Math.abs(x) / r[1]); return -r[2] * Math.pow(1 - Math.pow(u, P), 1 / P) - bump(x, t); };
  const T = [0, .04, .09, .14, .185, .22, .25, .275, .3, .34, .38, .405, .43, .47, .51, .55, .59, .63, .67, .71, .78, .87, .95, 1], A = []; for (const a of [0, 6, 12, 18, 25, 32, 40, 49, 60, 74, 92, 115, 145]) { A.push(a); if (a) A.unshift(-a); } A.push(180);
  const beard = c.beard, sh = new THREE.Color(K).lerp(new THREE.Color(c.hairC), .17).getStyle() , sh2 = new THREE.Color(K).lerp(new THREE.Color(c.hairC), .12).getStyle(), rosy = new THREE.Color(K).lerp(new THREE.Color('#c0483e'), .1).getStyle(), lid = new THREE.Color(K).lerp(new THREE.Color(o.lid || '#7a3430'), fem ? .34 : .12).getStyle();
  const G = T.map(t => A.map(a => { const v = pt(ring(t), a, 0, P); if (Math.abs(a) < 90) v.z -= bump(v.x, t) * Math.min(1, Math.cos(a * RAD) * 1.7); return v; }));
  out.push(done([skin(G, (i, j) => { const t = T[i], a = Math.abs(A[j] + 2); if (beard === 'stubble' && t < .33 + (a > 40 ? (a - 40) * .004 : 0) && a < 88 && !(t > .21 && t < .3 && a < 16)) return t < .1 || a > 30 ? sh : sh2; if (t > .555 && t < .625 && a > 15 && a < 38) return lid; if (t > .33 && t < .47 && a > 27 && a < 50) return rosy; return K; }, { wrap: 1 })], .72, .012));
  const L = [], S = [], brow = tone(c.hairC, .8), mask = o.mask;
  for (const s of [-1, 1]) { // eyes
    const X = u => s * (.0385 + u * .0205), Y = v => HY(.56) + v * .0125, ang = o.stern ?? (fem ? .16 : .06), up = u => (1 - u * u) * .86 + u * ang, dn = u => -(1 - u * u) * .62 + u * ang, U = [-1, -.75, -.45, -.1, .25, .6, .85, 1], f = (x, y) => zAt(x, y);
    L.push(poly([...U.map(u => [X(u), Y(up(u))]), ...U.slice(1, -1).reverse().map(u => [X(u), Y(dn(u))])], f, '#eee9e6', .0022));
    const disc = (r, cx, cy, k, off, sq = 1) => { const Q = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, u = cx + Math.cos(a) * r, v = cy + Math.sin(a) * r * 1.64 * sq; Q.push([X(u), Y(clamp(v, dn(clamp(u, -1, 1)) + .02, up(clamp(u, -1, 1)) - .02))]); } L.push(poly(Q, f, k, off)); };
    disc(.54, -.04, .1, tone(c.eyes, .4), .003); disc(.46, -.04, .08, c.eyes, .0036); disc(.32, -.04, -.12, tone(c.eyes, 1.5), .0044, .7); disc(.23, -.04, .1, '#0d0a0c', .0062); { const Q = [[-.02, .5], [.14, .5], [.14, .26], [-.02, .26]].map(q => [X(q[0] * s + .06), Y(q[1])]); L.push(poly(Q, f, '#ffffff', .0076)); }
    const e = (u, v, off) => V(X(u), Y(v), f(X(u), Y(v)) - off); L.push(tube(U.map(u => e(u, up(u) + .06, .0035)), q => (fem ? .0026 : .0017) * (.55 + q * .7), fem ? '#1a1013' : tone(c.hairC, .5), { n: 4 }), tube(U.map(u => e(u, dn(u) - .02, .0022)), .0009, tone(K, .5), { n: 3 }));
    if (fem) L.push(lock([e(.8, up(.8), .003), e(1.12, up(1) + .3, .004), e(1.36, up(1) + .75, .001)], .0026, '#1a1013', { seg: 3 }));
    S.push(tube(U.map(u => e(u * 1.04, up(u) + .55, .001)), .0023, lid, { n: 5 })); // fold of the eyelid
    const b = [-1.1, -.6, 0, .6, 1.25].map((u, i) => { const y = Y(1.95 + [0, .28, .5, .55, .1][i] + u * ang * 1.6 - (o.stern || 0) * 2); return V(X(u), y, zAt(X(u), y) - .002); }); L.push(tube(curve(b, 7), q => (fem ? .0036 : .0052) * (q < .2 ? .7 + q : 1.1 - q * .75), brow, { n: 4, wide: 1, thick: .7, fixed: 1 }));
    const er = [[0, .0], [.4, .009], [.75, .012], [1, .006]]; void er; S.push(Clay.done([place(paint(new THREE.SphereGeometry(.026, 8, 6), K).scale(.32, 1.15, .7), s * (at(H, .5)[1] + .003), HY(.49), .016, -.15, s * .35, 0), place(paint(new THREE.SphereGeometry(.017, 7, 5), tone(K, .78)).scale(.3, 1.05, .62), s * (at(H, .5)[1] + .0085), HY(.495), .013, -.15, s * .35, 0)], .3)); // ears
  }
  if (!mask) { const m = (x, t, off) => { const y = HY(t); return V(x, y, zAt(x, y) - off); }, w = fem ? .023 : .026, lip = o.lip || new THREE.Color(K).lerp(new THREE.Color('#a03a40'), fem ? .55 : .24).getStyle(), smile = { grin: .012, cheery: .014, smirk: .008 }[c.face] || (c.face === 'angry' ? -.008 : 0);
    S.push(tube([-1, -.6, -.2, 0, .2, .6, 1].map(u => m(u * w, .288 + (1 - u * u) * .012 + smile * u * u - (u ? 0 : .005), .0005)), q => (fem ? .0036 : .0026) * Math.sin(Math.PI * (.08 + q * .84)) + .0006, lip, { n: 6 }), tube([-.9, -.5, 0, .5, .9].map(u => m(u * w, .252 + u * u * .018 + smile * u * u, .0005)), q => (fem ? .0046 : .0034) * Math.sin(Math.PI * (.08 + q * .84)) + .0006, tone(lip, 1.12), { n: 6 })); L.push(tube([-1.05, -.5, 0, .5, 1.05].map(u => m(u * w, .273 + smile * u * u, .0025)), .0011, '#3a1416', { n: 3 }), ...[-1, 1].map(s => bx(.005, .0026, .004, s * .0065, HY(.385), zAt(s * .0065, HY(.385)) + .001, tone(K, .42), 0, 0, 0, 0))); }
  const hp = (a, t, off = 0) => { const r = at(H, clamp(t, .3, 1)); r[0] = HY(t); return pt(r, a, off, 2.2); };
  if (beard === 'full' || beard === 'tache') for (let i = 0; i < (beard === 'full' ? 34 : 0); i++) { const a = -80 + (i % 12) * 14.5 + (i > 11) * 5, r = Math.floor(i / 12), t = [.33, .2, .09][r] + Math.abs(a) * .0012, y = HY(t), x = at(H, t)[1] * Math.sin(a * RAD), z = Math.abs(a) < 55 ? zAt(x, y) : pt(ring(t), a, 0, P).z; if (r < 1 && Math.abs(a) < 26) continue; L.push(lock([V(x, y + .016, z + .003), V(x * 1.08, y - .008, z - .008), V(x * 1.02, y - .034, z - .002)], .0115, tone(c.hairC, .8 + (i % 4) * .1), { seg: 4, up: V(Math.sin(a * RAD), 0, -Math.cos(a * RAD)) })); }
  if (beard === 'full' || beard === 'tache') for (const s of [-1, 1]) L.push(lock([V(s * .001, HY(.345), zAt(0, HY(.345)) - .002), V(s * .016, HY(.335), zAt(.016, HY(.335)) - .004), V(s * .033, HY(.25), zAt(.033, HY(.25)) - .001)], .0068, tone(c.hairC, .9), { seg: 5 }));
  if (c.face === 'scarred') L.push(tube([[.052, .7], [.047, .6], [.05, .5], [.044, .4]].map(([x, t]) => V(x, HY(t), zAt(x, HY(t)) - .001)), .0018, '#a8504a', { n: 4 }));
  return { list: [...out, done(S, .5, .02), done(L, 0, .03)], hp, zAt, ring };
}

/* hair is built from overlapping chunks over a close cap */
function sculptHair(c, W, hp, kind) {
  const { V, lock, skin, done, tube, curve, paint } = Clay, K = c.hairC, L = [], sd = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, k = i => tone(K, .78 + sd(i) * .5), outw = a => V(Math.sin(a * Clay.RAD), .25, -Math.cos(a * Clay.RAD)); if (kind === 'none') return [];
  const line = a => { const q = Math.abs(a); return q < 50 ? .83 : q < 72 ? lerp(.83, .6, (q - 50) / 22) : q < 98 ? .56 : lerp(.5, .1, clamp((q - 98) / 45, 0, 1)); }, tall = { buzz: .004, mohawk: .004 }[kind] ?? .012; // hairline by angle
  const A = Array.from({ length: 25 }, (_, i) => -180 + i * 15), cap = Array.from({ length: 6 }, (_, r) => A.map(a => hp(a, lerp(line(a), 1, Math.pow(r / 5, .8)), r ? tall : .002).add(V(0, r > 3 ? tall * .8 : 0, 0)))); L.push(skin(cap, (i, j) => tone(K, .72 + sd(i * 31 + j) * .16), { wrap: 0 }));
  let n = 0; const go = (P, w, o = {}) => { const a = P[0][0]; L.push(lock(P.map(p => p.isVector3 ? p : hp(...p)), w, k(++n), { up: outw(o.a ?? a), seg: 4, ...o })); };
  const layer = (rows, len, w, off, o = {}) => rows.forEach((t, r) => { const m = Math.round((o.m || 17) * (1 - Math.max(0, t - .8) * 1.6)); for (let i = 0; i < m; i++) { const a = -180 + (i + (r % 2) / 2) * 360 / m + sd(i + r * 40) * 7, q = Math.abs(a), e = Math.max(line(a) - .02, t - len * (.8 + sd(i * 3 + r) * .4)); if (o.skip && o.skip(a, t) || t - e < .04) continue; go([[a, t, off * .4], [a + (o.lean || 0) * .5, (t + e) / 2 + .02, off * 1.25], [a + (o.lean || 0), e, off * (o.flick ?? .75)]], w * (.85 + sd(i + r) * .3), { thick: .38 }); void q; } });
  if (kind === 'buzz') layer([.98, .86, .74, .6], .2, .016, .005);
  if (['short', 'swept', 'spiky'].includes(kind)) { layer([.97, .86, .74, .62], .26, .021, .014, { skip: (a, t) => Math.abs(a) < 60 && t < .9, m: 18 }); const top = kind === 'spiky' ? .075 : kind === 'swept' ? .042 : .03; for (let r = 0; r < 4; r++) for (let i = -3; i <= 3; i++) { const x = i * .019 + (r % 2) * .009, z0 = -.05 + r * .032, y = HY(1) - .006 - Math.abs(i) * .006, sx = kind === 'swept' ? .035 : i * .005; L.push(lock([V(x, y - .012, z0 + .02), V(x + sx * .4, y + top * .72, z0 - .012), V(x + sx, y + (kind === 'spiky' ? top * 1.15 : top * (r ? .5 : .1)), z0 - (kind === 'spiky' ? .03 : .055))], .019, k(++n), { up: V(0, 1, .2), seg: 5, thick: .5 })); } }
  if (kind === 'mohawk') for (let i = 0; i < 15; i++) { const a = -58 + i * 14.5, r = a * Clay.RAD, q = V((i % 2 - .5) * .012, HY(.62) + Math.cos(r) * .108, Math.sin(r) * .1), d = V((i % 2 - .5) * .01, Math.cos(r - .1), Math.sin(r - .1) + .15).multiplyScalar(.075); L.push(lock([q.clone().addScaledVector(d, -.15), q.clone().addScaledVector(d, .5), q.clone().add(d)], .021, k(++n), { up: V(1, 0, 0), seg: 4, thick: .45 })); }
  const fringe = (len, sw) => { for (let i = 0; i < 8; i++) { const a = -46 + i * 13, e = len + sd(i) * .06 + (Math.abs(a + sw) < 14 ? .1 : 0); go([[a * .5 + sw, .99, .012], [a * .9 + sw * .4, .87, .026], [a * 1.15, lerp(.8, e, .6), .019], [a * 1.28, e, .012]], .019, { a }); } };
  if (['bob', 'long', 'pony', 'buns', 'braids', 'shag'].includes(kind)) {
    const tied = ['pony', 'buns', 'braids'].includes(kind); fringe(tied ? .72 : .66, 10);
    if (tied) { layer([.98, .85, .72, .56, .42], .24, .024, .011, { skip: (a, t) => Math.abs(a) < 52, m: 17 }); for (const s of [-1, 1]) go([[s * 58, .82, .012], [s * 64, .55, .02], [s * 62, .3, .016], [s * 58, .12, .006]], .012); }
    else { const end = kind === 'bob' ? .02 : kind === 'shag' ? -.45 : -1.05; for (let r = 0; r < 3; r++) for (let i = 0; i < 17 - r; i++) { const a = 52 + (i + r * .5) * (256 / (16 - r)), w = .026, e = end + r * .13 + sd(i + r * 20) * .14, cu = (sd(i * 7 + r) - .5) * (kind === 'shag' ? .045 : .018); go([[a, .96 - r * .03, .01 + r * .007], [a, .66, .025 + r * .006], [a, .3, .026 + r * .007 + cu * .4], [a + cu * 90, lerp(.3, e, .6), .022 + r * .006 + cu], [a - cu * 120, e, kind === 'bob' ? .004 : .018]], w, { a, seg: 6, pw: 2.6 }); } }
    if (kind === 'pony') { const b = hp(180, .82, .02); L.push(tube([b.clone().add(V(0, 0, -.01)), b.clone().add(V(0, .003, .03))], .02, tone(c.hatC || '#222', .8), { n: 8 })); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = i ? .016 : 0, x = Math.cos(a) * q, y = Math.sin(a) * q; L.push(lock([b.clone().add(V(x, y, .02)), b.clone().add(V(x * 2, .02 + y * 2, .075)), b.clone().add(V(x * 2.6, -.09 + y, .1 + y)), b.clone().add(V(x * 1.8, -.27 - sd(i) * .06, .07 + sd(i + 9) * .03))], .023, k(++n), { up: V(x, y + .01, .02), seg: 8, pw: 2.4 })); } }
    if (kind === 'buns') for (const s of [-1, 1]) { const b = hp(s * 145, .92, .03); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; L.push(lock([b.clone().add(V(0, .035, 0)), b.clone().add(V(Math.cos(a) * .036, .012, Math.sin(a) * .036)), b.clone().add(V(Math.cos(a + .9) * .014, -.026, Math.sin(a + .9) * .014))], .024, k(++n), { up: V(Math.cos(a), .2, Math.sin(a)), seg: 5 })); } }
    if (kind === 'braids') for (const s of [-1, 1]) { const b = hp(s * 128, .2, .015); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const y = -i * .034; L.push(lock([b.clone().add(V(q * .011, y + .02, 0)), b.clone().add(V(q * .014, y, .006)), b.clone().add(V(-q * .008, y - .03, .002))], .015 * (1 - i * .035), k(++n), { up: V(s, 0, .4), seg: 4, thick: .7 })); } }
  }
  if (kind === 'afro') for (let i = 0; i < 120; i++) { const y = 1 - i / 119 * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -.35 && y < .42) continue; L.push(place(paint(new THREE.IcosahedronGeometry(.036, 0), k(i)), x * .128, HY(.62) + y * .135, z * .132 + .012, i, i * 2, 0)); }
  return [done(L, .12, .06)];
}

/* five jointed fingers, half closed the way the weapon grips expect */
function sculptHand(W, s, c, tip) {
  const { V, loft, tube, done, bx } = Clay, m = W === FORM.female ? .92 : 1.12, S = [], q = (x, y, z) => V(-s * x * m, y * m, z * m); 
  S.push(loft([[-.092, .012, .038, .04], [-.075, .0165, .041, .042], [-.045, .017, .038, .038], [-.015, .0165, .029, .029], [.008, .0175, .025, .026]].map(r => [r[0] * m, ...r.slice(1).map(v => v * m)]), c, { n: 12, p: 2.7, f: v => { v.x += -s * .004 * m * clamp(-v.y / .08, 0, 1); } }));
  for (let i = 0; i < 4; i++) { const z = -.031 + i * .0205, l = [1, 1.09, 1.03, .84][i], f = q(.004, -.082, z), k = q(.003, -.118 * (.55 + l * .45), z * 1.02), n = q(.034 * l, -.133 * (.6 + l * .4), z * 1.02), t = q(.052 * l, -.107, z); S.push(tube([f, V(0, 0, 0).lerpVectors(f, k, .55), k, V(0, 0, 0).lerpVectors(k, n, .5), n, V(0, 0, 0).lerpVectors(n, t, .7), t], [.0104, .0098, .0104, .0091, .0094, .0083, .0052].map(r => r * m), i => i < 2 && tip ? tip : c, { n: 6, up: V(0, 0, -1) })); }
  S.push(tube([q(.002, -.018, -.022), q(.01, -.042, -.044), q(.022, -.07, -.056), q(.038, -.092, -.056), q(.046, -.1, -.054)], [.014, .0135, .0112, .0098, .005].map(r => r * m), i => i < 1 && tip ? tip : c, { n: 6, up: V(0, 0, -1) }));
  return done(S, .35, .05);
}
/* boots: upper, toe cap, tongue, laces, welt and a lugged sole. h: shaft height on the shin, plat: extra sole */
function sculptBoot(W, c, o = {}) {
  const { V, loft, tube, done, bx, shell, stick, buckle, pt, at } = Clay, m = W === FORM.female ? .9 : 1.04, pl = o.plat || 0, sole = o.sole || tone(c, .45), F = [], S = [], G = -SK.FT, base = G + .026 + pl;
  const up = [[base, .046, .15, .062], [base + .018, .0475, .15, .063], [base + .034, .046, .138, .062], [base + .046, .043, .112, .06], [Math.max(base + .06, -.018), .042, .078, .058], [.012, .041, .055, .055], [.05, .043, .05, .054]].map(r => [r[0], r[1] * m, r[2] * m, r[3] * m, 0, 0]);
  F.push(loft(up, (i, j) => i < 2 ? tone(c, .82) : c, { n: 18, p: 2.4, f: (v, a, i) => { if (v.z < -.06 * m && i < 4) v.x *= 1.04 + .05 * Math.sin((-v.z / m - .06) * 30); } }));
  F.push(...shell(up, base + .004, base + .036, .001, .004, tone(c, 1.25), { arc: [-52, 52], n: 8, p: 2.4 })); // toe cap
  const sl = [[G, .046, .152, .064], [G + .008, .05, .158, .069], [base - .006, .05, .158, .069], [base + .004, .049, .155, .067]].map(r => [r[0], r[1] * m, r[2] * m, r[3] * m]);
  F.push(loft(sl, (i, j) => i === 2 ? tone(sole, 1.7) : j % 2 ? sole : tone(sole, 1.25), { n: 34, p: 2.7, f: (v, a, i, j) => { if (i < 2 && j % 2) { v.x *= .955; v.z *= .972; } if (pl && v.z > .005 && v.z < .02 && i < 1) v.y += .012; } }));
  for (let i = 0; i < 4; i++) { const y = base + .05 + i * .016, z = -(pt(at(up, y), 0, 0, 2.4).z) + .002, z2 = -(pt(at(up, y + .016), 0, 0, 2.4).z) + .002; for (const s of [-1, 1]) F.push(tube([V(s * .017, y, -z + .004), V(0, y + .009, -(z + z2) / 2 - .003), V(-s * .017, y + .016, -z2 + .004)], .0026, o.lace || '#d8cfbd', { n: 4 })); }
  const R = W.s, h = o.h || -.22, bulge = o.bulk || .008; // shaft
  S.push(...shell(R, -.385, h, 0, bulge, c, { n: 16, rows: 6, puff: (a, q) => q > .9 ? .003 : .0016 * Math.sin(q * 31 + a * .05) }), ...shell(R, h - .016, h + .008, bulge * .5, .008, tone(c, 1.2), { n: 16 }), ...shell(R, -.37, h + .012, bulge * .6, .005, tone(c, .75), { arc: [-26, 26], n: 4, rows: 4 }));
  const n = Math.round((h + .37) / .026); for (let i = 0; i < n; i++) { const y = -.362 + i * .026; if (y > (o.laceTop ?? 9)) break; const z = q => pt(at(R, q), 0, 0).z - bulge - .006; for (const s of [-1, 1]) S.push(tube([V(s * .02, y, z(y) + .005), V(0, y + .011, z(y + .011) - .003), V(-s * .02, y + .022, z(y + .022) + .005)], .0026, o.lace || '#d8cfbd', { n: 4 })); }
  for (const y of o.straps || []) { S.push(...shell(R, y - .013, y + .013, bulge, .007, tone(c, 1.35), { n: 16 }), ...buckle(.034, .034, o.metal || '#a9a6ad').map(g => stick(g, R, y, o.side * 52, bulge + .009)), stick(bx(.02, .022, .05, 0, 0, 0, tone(c, 1.15), 0, 0, 0, .003), R, y, o.side * 82, bulge + .014)); }
  return { foot: done(F, .15, .06), shaft: S };
}
