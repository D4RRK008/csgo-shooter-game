/* Modelled hands and forearms for your own view. Fingers are jointed tubes laid around each weapon's grip, and the arm is the
   character's own sleeve (sculpt.js), so cuffs, straps and gloves match what other players see. Same weapon space as firstperson.js. */
const Hands = {
  R: .0105, // finger radius
  finger(P, r, c, tip, nail) { // P: points from knuckle to fingertip
    const { V, tube, curve, paint } = Clay, q = curve(P.map(p => V(...p)), 13), n = q.length, e = q[n - 1].clone().sub(q[n - 2]).normalize(), rr = q.map((_, i) => { const u = i / (n - 1); return r * (1 - .13 * u) * (1 + .06 * Math.cos(u * Math.PI * 6)) * (i ? 1 : .85); });
    q.push(q[n - 1].clone().addScaledVector(e, r * .5), q[n - 1].clone().addScaledVector(e, r * .8)); rr.push(r * .68, r * .28); const L = [tube(q, rr, i => i < 5 ? tip : i % 5 === 4 ? tone(c, .88) : c, { n: 8, up: V(0, 1, 0) })];
    if (nail) { const o = V(...nail), g = paint(new THREE.IcosahedronGeometry(1, 1), tone(c, 1.16)), z = e.clone(), x = z.clone().cross(o).normalize(); g.scale(r * .62, r * .2, r * .72).applyMatrix4(new THREE.Matrix4().makeBasis(x, o, x.clone().cross(o))); const p = q[n - 1].clone().addScaledVector(o, r * .78); L.push(g.translate(p.x, p.y, p.z)); } return L;
  },
  pad(x0, x1, y0, y1, z0, z1, c) { // a rounded palm or heel inside these limits
    const H = [[0, .5], [.07, .8], [.26, .98], [.55, 1], [.82, .94], [.95, .74], [1, .45]], w = (x1 - x0) / 2, d = (z1 - z0) / 2; return Clay.loft(H.map(([q, k]) => [lerp(y0, y1, q), w * k, d * k, d * k, (x0 + x1) / 2, (z0 + z1) / 2]), c, { n: 14, p: 2.7 });
  },
  wrist(from, w, c, d, glove) { // palm to sleeve
    const { V, tube } = Clay, A = V(...w.at), D = V(...w.to).sub(A).normalize(), B = V(...from), e = A.clone().addScaledVector(D, .085), m = B.clone().lerp(A, .55), L = [tube([B, m, A, e], [.024, .0285, .0275, .027], c, { n: 12 })]; if (glove) L.push(tube([A.clone().addScaledVector(D, .022), A.clone().addScaledVector(D, .04)], .0305, d, { n: 12 })); return L;
  },
  view(id, c, glove) {
    const R = [], L = [], out = {}, S = this.R, d = tone(c, .8), tp = glove ? tone(c, .86) : tone(c, 1.05), gun = FP.fore[id], W = FP.wrist[id], pist = id === 'p9' || id === 'mag44', nail = v => glove ? null : v, F = (T, P, n, r = S) => T.push(...this.finger(P, r, c, tp, nail(n)));
    if (gun || pist) {
      const f0 = id === 'p9' ? [-.022, .2] : id === 'breach' ? [-.006, .3] : [-.004, .27], B = id === 'p9' ? .05 : id === 'breach' ? .092 : .062, w = .023, o = w + S + .0005, k = B + (id === 'breach' ? .036 : .03);
      for (let i = 0; i < 3; i++) { const y = -.048 - i * .0235, f = f0[0] + (-.03 - y) * f0[1] - .004 - S, e = Math.min(B - y * .24, .1); F(R, [[o - .002, y, e + .008], [o + .001, y, (e + f) / 2], [o, y, f + .003], [o * .4, y, f - .001], [-o * .55, y, f], [-o, y - .001, f + .006], [-o, y - .002, f + .03]], [-1, 0, 0]); if (glove) R.push(this.pad(o + .004, o + .0125, y - .008, y + .008, f + .004, f + .022, d)); }
      R.push(this.pad(-.016, w + .018, -.112, -.034, k, k + .026, c)); F(R, [[w + .009, -.036, .055], [w + .0095, -.03, .025], [w + .009, -.028, -.012], [w + .006, -.0285, -.046]], [1, 0, 0], .0088); F(R, [[.002, -.05, k + .012], [-.02, -.044, k + .002], [-w - .0105, -.038, k - .02], [-w - .0105, -.034, .046]], [-1, 0, 0], .0105);
      out.r = pist ? FP.join([.012, -.075, k + .014], [.42, -.5, .5], W[0]) : { at: [.026, -.108, k + .058], to: [.22, -.56, .52] }; this.box(out, 'r', R); R.push(...this.wrist([.006, -.076, k + .014], out.r, c, d, glove));
      if (pist) { const q = w + S * 3 + .001; for (let i = 0; i < 3; i++) { const y = -.052 - i * .0235, f = f0[0] + (-.03 - y) * f0[1] - .004 - S * 3; F(L, [[-q, y, f + .082], [-q - .001, y, f + .045], [-q, y, f + .008], [-q * .55, y, f], [0, y, f - .0005], [w * .7, y, f + .001]], [0, 0, -1]); if (glove) L.push(this.pad(-q - .0125, -q - .004, y - .008, y + .008, f + .008, f + .026, d)); }
        L.push(this.pad(-q - .013, -q + .009, -.113, -.036, .02, .078, c)); F(L, [[-q + .002, -.05, .06], [-q + .006, -.031, .036], [-w - .0135, -.02, .008], [-w - .012, -.014, -.022]], [-1, 0, 0], .0098); out.l = FP.join([-w - .028, -.078, .036], [-.6, -.5, .4], W[1]); this.box(out, 'l', L); L.push(...this.wrist([-q, -.076, .046], out.l, c, d, glove)); }
      if (gun) { const [z, w1, u, t, sx] = gun, o1 = w1 + S + .0015, b = u - .003 - S; for (let i = 0; i < 4; i++) { const a = z - .042 + i * .0215, l = [.034, .043, .041, .032][i]; F(L, [[-w1 - .014, b - .001, a], [-w1 * .3, b - .0015, a], [w1 * .6, b, a], [o1 - .002, b + .005, a], [o1, u + .012, a], [o1 - .0005, u + l, a - .001]], [1, 0, 0]); }
        L.push(this.pad(-w1 - .034, -w1 - .003, u - .034, u + .02, z - .046, z + .046, c), this.pad(-w1 - .03, w1 * .5, u - .043, u - .02, z - .042, z + .042, c)); if (glove) L.push(this.pad(-w1 - .0375, -w1 - .03, u - .026, u + .01, z - .034, z + .03, d)); F(L, [[-w1 - .018, u + .008, z + .032], [-w1 - .0145, u + .024, z + .012], [-w1 - .0135, u + .034, z - .018], [-w1 - .0125, u + .037, z - .046]], [-1, 0, 0], .0106);
        out.l = FP.join([-w1 - .02, u - .016, z + .002], [sx, -.5, .34], t); this.box(out, 'l', L); L.push(...this.wrist([-w1 - .018, u - .014, z + .008], out.l, c, d, glove)); }
    } else if (id !== 'bomb') { // grenades
      for (let i = 0; i < 4; i++) { const y = -.036 + i * .0225, x = .0515 + S; F(R, [[x - .006, y, .06], [x, y, .03], [x, y, -.03], [x - .005, y, -.057], [x - .026, y, -.0635], [-.008, y, -.0635], [-.028, y, -.061]], [0, 0, -1]); } R.push(this.pad(-.032, .068, -.05, .042, .0565, .082, c)); F(R, [[-.014, .005, .071], [-.046, .012, .061], [-.0625, .02, .028], [-.0625, .026, -.004]], [-1, 0, 0]);
      out.r = FP.join([.03, -.01, .045], [.42, -.5, .5], W[0]); this.box(out, 'r', R); R.push(...this.wrist([.026, -.006, .064], out.r, c, d, glove));
    } else for (const s of [-1, 1]) { // the bomb, one hand on each end
      const T = s > 0 ? R : L, n = s > 0 ? 'r' : 'l'; for (let i = 0; i < 4; i++) { const z = -.04 + i * .0245; F(T, [[s * .1, -.0135, z], [s * .15, -.0135, z], [s * .178, -.01, z], [s * .1855, .012, z], [s * .1855, .05, z], [s * .1845, .082, z]], [s, 0, 0]); } T.push(this.pad(...(s > 0 ? [.11, .194] : [-.194, -.11]), -.032, -.006, -.046, .05, c)); F(T, [[s * .17, -.012, .046], [s * .18, .008, .064], [s * .168, .036, .069], [s * .15, .056, .068]], [0, 0, 1]);
      out[n] = FP.join([s * .183, .02, .02], [s * .4, -.5, .5], W[s > 0 ? 0 : 1]); this.box(out, n, T); T.push(...this.wrist([s * .172, -.012, .02], out[n], c, d, glove)); }
    for (const [n, T] of [['r', R], ['l', L]]) out[n.toUpperCase()] = T.length ? [Object.assign(Clay.done(T, .55, .05), { name: 'done' })] : []; return out;
  },
  box(out, n, T) { const b = new THREE.Box3(); for (const g of T) { g.computeBoundingBox(); b.union(g.boundingBox); } out['c' + n] = [(b.min.x + b.max.x) / 2, b.min.y + .02, (b.min.z + b.max.z) / 2]; }, // middle of the hand, without the wrist
  arm(a, k) { // forearm and lower sleeve of the modelled character, straightened, wrist at -.63 as in firstArm
    const n = k.slice(-1), W = a.cfg.body === 'female' ? FORM.female : FORM.male, size = W === FORM.female ? 1.2 : 1.04, add = (g, y, top) => { const p = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, P = [], Q = [], K = []; for (let i = 0; i < p.count; i += 3) { if (top !== undefined && (p.getY(i) > top || p.getY(i + 1) > top || p.getY(i + 2) > top)) continue; for (let j = i; j < i + 3; j++) { P.push(p.getX(j), p.getY(j) + y, p.getZ(j)); Q.push(N.getX(j), N.getY(j), N.getZ(j)); K.push(C.getX(j), C.getY(j), C.getZ(j)); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return o; };
    const own = (g, y, top) => g.children.filter(m => m.isMesh).map(m => add(m.geometry, y, top)); let L;
    if (a.sculpted) L = [...own(a.joints['fore' + n], -.37), ...own(a.parts['arm' + n], -.08, -.05)];
    else { const M = {}; for (const q of ['armR', 'armL', 'foreR', 'foreL']) M[q] = []; const kit = Kit(a.cfg, W, M), s = n === 'R' ? 1 : -1; kit.arm(s, null, null, { off: 0, soft: .7 }); const B = [-.225, -.21, -.195].map((y, i) => Clay.tube(Array.from({ length: 13 }, (_, j) => Clay.pt(Clay.at(W.f, y), j * 30, .004)), .0045, ['#e8e3da', '#cfd3d6', '#3f8fb8'][i], { n: 5 })); L = [...M['fore' + n].map(g => add(g, -.37)), add(Clay.done(B, 0, .05), -.37), ...M['arm' + n].map(g => add(g, -.08, -.05))]; }
    return L.map(g => { const m = new THREE.Mesh(g, VC); m.userData.real = size; return m; });
  },
  /* the knife hands: same joints as Knife.hand, with shaped pieces instead of blocks */
  knife(s, cfg) {
    const { loft, paint, done, tube, V } = Clay, glove = cfg.gloves !== 'none', c = glove ? cfg.gloves : cfg.skin, d = tone(c, glove ? .72 : .92), root = new THREE.Group(), F = [], T = [], mesh = (L, to) => { const m = new THREE.Mesh(done(L, .55, .05), VC); m.userData.kn = s > 0 ? 'R' : 'L'; to.add(m); return m; };
    const lay = g => g.rotateX(-Math.PI / 2), egg = (x, y, z, a, b, e, q) => place(paint(new THREE.IcosahedronGeometry(1, 1), q).scale(a, b, e), x, y, z); // rings run along the finger
    const P = [lay(loft([[-.04, .026, .021, .02], [-.012, .028, .019, .0195], [.012, .036, .018, .0185], [.045, .0435, .0165, .0165], [.072, .043, .0155, .0145], [.092, .039, .0125, .012], [.1, .03, .007, .007]], c, { n: 16, p: 2.6, rows: 9, f: v => { v.y -= clamp((s * v.x + .034) / .068, 0, 1) * .02 * clamp((v.y - .03) / .06, 0, 1); } })), egg(s * -.03, -.003, -.028, .02, .0145, .028, c)];
    if (glove) P.push(tube([V(0, 0, .034), V(0, 0, .012)], .0225, d, { n: 12, wide: 1.3, up: V(0, 1, 0) }), egg(s * .003, .0165, -.05, .028, .004, .02, d)); mesh(P, root);
    for (let i = 0; i < 4; i++) { let at = root; const J = [], k = [.95, 1.04, 1, .88][i], w = [.0102, .0105, .0102, .0094][i]; for (let j = 0; j < 3; j++) { const g = new THREE.Group(); g.rotation.order = 'YXZ'; if (j) g.position.z = -Knife.LEN[j - 1] * (j === 1 ? 1 : k); else g.position.set(s * (-.0315 + i * .021), -.003, -.0977 + i * .0075); at.add(g); at = g; J.push(g); mesh(this.bone(Knife.LEN[j] * (j ? k : 1), w * (1 - j * .06), w * (.95 - j * .07), j === 2 ? tone(c, glove ? .86 : 1.05) : c, lay, j === 2), g); if (glove && !j) g.add(Object.assign(new THREE.Mesh(done([egg(0, w * .72, -.005, w * .85, w * .5, .011, d)], .5, .05), VC), { userData: { kn: s > 0 ? 'R' : 'L' } })); if (!glove && j === 2) g.add(Object.assign(new THREE.Mesh(done([egg(0, w * .72, -.02, w * .55, w * .18, .0062, tone(c, 1.16))], .5, 0), VC), { userData: { kn: s > 0 ? 'R' : 'L' } })); } F.push(J); }
    for (const [l, w] of [[.044, .0122], [.036, .0108]]) { const g = new THREE.Group(); root.add(g); mesh(this.bone(l, w, w * .92, T.length ? tone(c, glove ? .86 : 1.05) : c, lay, T.length), g); g.userData.l = l; T.push(g); }
    return { root, F, T, s };
  },
  bone(l, a, b, c, lay, end) { return [lay(Clay.loft([[-a * .75, a * .45], [-a * .35, a * .92], [l * .22, a * .96], [l * .7, b * .96], [l, b], [l + b * (end ? .4 : .3), b * .82], [l + b * .72, b * .34]].map(r => [r[0], r[1], r[1], r[1]]), c, { n: 9, p: 2.2 }))]; },
};
{
  const old = firstArm; firstArm = function (a, k) { const c = a.cfg; return a.sculpted || c.shirt === 'summer' && c.pants === 'summer' && !Object.keys(c.paint || {}).length && !(c.pics || []).length ? Hands.arm(a, k) : old(a, k); };
  FP.hands = function (id, c, glove) { return Hands.view(id, c, glove); }; Knife.hand = function (s, cfg) { return Hands.knife(s, cfg); };
}
