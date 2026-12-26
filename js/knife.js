/* Knife in first person: a real fist on the handle, the free hand open in front, slashes, a stab and a look at the blade.
   Hand space: the wrist is the origin, fingers point to -z and the back of the hand faces +y. The left hand is a mirror image. */
const Knife = {
  SL: .343, LEN: [.0595, .036, .027], start: 0, turn: 0,
  // fingers: [spread, first, second, third bend] from index to little finger. thumb: direction of its two parts (right hand)
  POSE: {
    fist: { f: [[0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0]], t: [[-.5, -.84, .16], [-.55, -.78, -.2]] },
    open: { f: [[.2, .12, .34, .24], [.06, .02, .3, .22], [-.09, .1, .36, .26], [-.27, .24, .42, .3]], t: [[-.74, -.3, -.6], [-.5, -.22, -.84]] },
    pinch: { f: [[.1, 0, .1, .08], [.03, .02, .14, .12], [-.06, .05, .2, .16], [-.18, .1, .28, .22]], t: [[-.55, -.7, -.45], [.3, -.5, -.82]] }, // one handle between thumb and first finger, the other lying on the rest
    axle: { f: [[.16, -.04, .1, .08], [.04, -.02, .12, .1], [-.08, 0, .16, .12], [-.24, .06, .24, .18]], t: [[-.25, -.96, -.1], [-.1, -.99, -.05]] }, // the thumb sticks out and the knife turns around it
    ring: { f: [[0, 1.5, .14, .1], [.02, -.02, .2, .18], [-.08, .02, .26, .2], [-.22, .08, .32, .24]], t: [[-.95, -.1, -.3], [-.8, -.1, -.6]] }, // first finger through the ring
    palm: { f: [[.12, .04, .14, .1], [.02, .02, .12, .1], [-.08, .05, .14, .1], [-.2, .1, .18, .14]], t: [[-.98, -.14, .02], [-.93, -.1, -.3]] },
  },
  // where the right hand goes: p position, b direction of the blade, u direction of the back of the hand
  R: {
    blade: { idle: { p: [.2, -.155, -.4], b: [-.74, .3, -.6], u: [.12, .84, .5] }, wind: { p: [.27, -.06, -.36], b: [-.1, .72, -.68], u: [.62, .6, .5] }, cut: { p: [-.1, -.17, -.42], b: [-.95, .02, -.3], u: [.05, .9, .42] }, pull: { p: [.2, -.12, -.27], b: [-.6, .3, -.74], u: [.2, .93, .3] }, stab: { p: [.1, -.12, -.52], b: [-.5, .34, -.8], u: [.2, .93, .3] }, show: { p: [.09, -.2, -.42], f: [-.12, .92, -.36], u: [-.12, -.36, -.92] }, pinch: { p: [.17, -.235, -.45], f: [-.74, .6, -.3], u: [-.22, -.12, -.97] }, axle: { p: [.1, -.19, -.43], f: [-.3, .9, -.3], u: [-.16, -.28, -.95] }, side1: { p: [.12, -.13, -.42], b: [-.86, .5, -.1], u: [.12, .2, .97] }, side2: { p: [.05, -.17, -.45], b: [.5, .85, -.12], u: [-.08, -.1, -.99] }, low: { p: [.24, -.42, -.32], b: [-.5, -.3, -.8], u: [.3, .8, .5] } },
    claw: { idle: { p: [.15, -.155, -.4], b: [.86, .34, -.3], u: [-.2, .84, .5] }, wind: { p: [.25, -.07, -.36], b: [.9, .4, .1], u: [-.3, .8, .5] }, cut: { p: [-.12, -.16, -.43], b: [.6, .5, -.62], u: [-.5, .8, .3] }, pull: { p: [.19, -.02, -.33], b: [.7, .7, 0], u: [-.5, .6, .6] }, stab: { p: [.04, -.14, -.5], b: [.75, .1, -.65], u: [-.1, .95, .3] }, show: { p: [.1, -.135, -.42], f: [-.06, .94, -.33], u: [-.1, -.33, -.94] }, side1: { p: [-.02, -.16, -.43], b: [.84, .5, -.1], u: [-.1, .16, .98] }, side2: { p: [.13, -.14, -.44], b: [-.93, .26, -.24], u: [-.2, -.16, -.96] }, low: { p: [.22, -.42, -.32], b: [.6, -.5, -.6], u: [.2, .8, .5] } },
  },
  L: { idle: { p: [-.235, -.2, -.4], f: [.42, .22, -.88], u: [-.42, .84, .34] }, away: { p: [-.34, -.33, -.32], f: [.3, .1, -.95], u: [-.5, .8, .3] }, low: { p: [-.34, -.46, -.3], f: [.3, -.1, -.95], u: [-.4, .85, .3] } },
  basis(x, y) { const X = new THREE.Vector3(...x).normalize(), Y = new THREE.Vector3(...y), Z = X.clone().cross(Y).normalize(); Y.crossVectors(Z, X); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); },
  slant(k) { return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * this.SL); },
  poses() { // turn the tables above into positions and rotations, once
    const o = { L: {} }; for (const k of ['blade', 'claw']) { o[k] = {}; for (const [n, v] of Object.entries(this.R[k])) { const s = k === 'claw' ? 1 : -1; o[k][n] = { p: new THREE.Vector3(...v.p), q: v.f ? this.face(v) : this.basis(v.b.map(a => a * s), v.u).multiply(this.slant(1)) }; } }
    for (const [n, v] of Object.entries(this.L)) o.L[n] = { p: new THREE.Vector3(...v.p), q: this.face(v) }; return o;
  },
  face(v) { return this.basis(new THREE.Vector3(...v.f).cross(new THREE.Vector3(...v.u)).toArray(), v.u); }, // from where the fingers (f) and back of the hand (u) point
  hand(s, cfg) { // s: 1 right, -1 left
    const glove = cfg.gloves !== 'none', c = glove ? cfg.gloves : cfg.skin, d = shade(c, glove ? .72 : .9), hi = shade(c, glove ? 1.45 : 1.04), root = new THREE.Group(), F = [], T = [], mesh = (L, to) => { const m = new THREE.Mesh(mergeGeo(L), VC); m.userData.kn = s > 0 ? 'R' : 'L'; to.add(m); return m; };
    const B = [Bx(.086, .031, .072, 0, .001, -.05, c, 0, 0, 0, .012), Bx(.068, .034, .04, 0, 0, -.012, c, 0, 0, 0, .012), Bx(.03, .026, .046, s * -.032, -.002, -.03, c, 0, s * .35, 0, .011)]; // palm, heel, base of the thumb
    if (glove) { B.push(Bx(.06, .008, .044, s * .003, .0175, -.047, d, 0, 0, 0, .004), Bx(.074, .046, .034, 0, 0, .016, d, 0, 0, 0, .012), Bx(.078, .05, .008, 0, 0, .034, c, 0, 0, 0, .004), Bx(.034, .006, .017, s * .012, .0245, .014, hi, 0, 0, 0, .003)); for (const x of [-.0105, .0105]) B.push(Bx(.0022, .0024, .038, x, .0222, -.047, hi, 0, 0, 0, .001)); }
    mesh(B, root);
    for (let i = 0; i < 4; i++) { let at = root; const J = [], k = [.95, 1.04, 1, .88][i], w = [.0195, .02, .0195, .018][i]; for (let j = 0; j < 3; j++) { const g = new THREE.Group(); g.rotation.order = 'YXZ'; if (j) g.position.z = -this.LEN[j - 1] * (j === 1 ? 1 : k); else g.position.set(s * (-.0315 + i * .021), -.003, -.0977 + i * .0075); at.add(g); at = g; J.push(g); const l = this.LEN[j] * (j ? k : 1), z = w - j * .001, L = [Bx(z, z - .0005, l + .011, 0, 0, -l / 2 + (j === 2 ? .002 : 0), j === 1 ? c : j ? d : c, 0, 0, 0, .0065)]; if (!j && glove) L.push(Bx(w * .86, .007, .021, 0, .0085, -.004, d, 0, 0, 0, .0034), Bx(w * .7, .0045, .016, 0, .0085, -.034, hi, 0, 0, 0, .002)); if (j === 1 && glove) L.push(Bx(w * .7, .004, .015, 0, .0082, -.018, d, 0, 0, 0, .0018)); if (j === 2 && !glove) L.push(Bx(w * .6, .002, .011, 0, .0088, -.021, shade(c, 1.18), 0, 0, 0, .001)); mesh(L, g); } F.push(J); }
    for (const [l, w] of [[.044, .023], [.036, .0205]]) { const g = new THREE.Group(); root.add(g); mesh([Bx(w, w - .001, l + .012, 0, 0, -l / 2, T.length ? d : c, 0, 0, 0, .0075)], g); g.userData.l = l; T.push(g); }
    return { root, F, T, s };
  },
  shape(h, A, B, k) { // bend the fingers between two poses
    const a = this.POSE[A], b = this.POSE[B], Q = (this.tq ||= {}), dir = (n, i) => Q[n + i + h.s] ||= new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(this.POSE[n].t[i][0] * h.s, this.POSE[n].t[i][1], this.POSE[n].t[i][2]).normalize());
    h.F.forEach((J, i) => J.forEach((g, j) => g.rotation.set(-lerp(a.f[i][j + 1], b.f[i][j + 1], k), j ? 0 : h.s * lerp(a.f[i][0], b.f[i][0], k), 0)));
    h.T.forEach((g, i) => { g.quaternion.copy(dir(A, i)).slerp(dir(B, i), k); if (!i) g.position.set(h.s * -.036, -.008, -.012); else g.position.set(0, 0, -h.T[0].userData.l).applyQuaternion(h.T[0].quaternion).add(h.T[0].position); });
  },
  build(e, inner, gun) {
    this.P ||= this.poses(); const claw = gun.userData.fx === FX.moon, V = inner.userData.knife = { claw, gun, arm: {} };
    for (const [n, s, P] of [['R', 1, e.av.parts.armR], ['L', -1, e.av.parts.armL]]) {
      if (!P.children[0].visible) { if (n === 'R') { V.R = { root: new THREE.Group(), F: [], T: [], s }; inner.add(V.R.root); } continue; }
      const h = V[n] = this.hand(s, e.cfg), g = V.arm[n] = new THREE.Group(), k = .345 * .235 / e.av.D.aw * (e.av.D.aw < .2 ? .92 : 1); inner.add(h.root, g); { const r = e.av.sleeve('arm' + n)[0].userData.real; r ? g.scale.set(r * .92, r, r * .92) : g.scale.set(k, .95, k); }
      for (const q of e.av.sleeve('arm' + n)) { const m = q.clone(); m.castShadow = false; m.userData = { kn: 'arm' + n }; m.material = q.userData.mat0 || q.material; m.position.y += .63; g.add(m); }
    }
    V.R.root.add(gun); // the knife follows the right hand
    const C = Math.cos(this.SL), sn = Math.sin(this.SL), at = (x, y, z) => new THREE.Vector3(x * C - z * sn, y, x * sn + z * C - .0868), Y = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), M = claw ? this.basis([0, -1, 0], [0, 0, 1]) : this.basis([0, 1, 0], [0, 0, 1]);
    V.hold = claw ? { p: at(.032, -.0345, .0415), q: Y(-this.SL).multiply(M) } : { p: at(-.006, -.0335, .0375), q: Y(-this.SL).multiply(M) };
    V.kind = claw ? 'claw' : (V.flip = gun.userData.flip) ? 'flip' : gun.userData.fx === FX.chop || gun.userData.fx && gun.userData.fx.heavy ? 'axe' : 'plain'; V.t0 = -9; V.snd = 0; V.drawn = this.pick(this.DRAW[V.kind]);
    this.start = Game.t; this.turn = 0; this.last = e.swing;
  },
  track(T, t) { // [time, position and rotation] keys, eased
    let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; const [a, A] = T[i], [b, B] = T[i + 1], k = clamp((t - a) / (b - a), 0, 1), q = k * k * (3 - 2 * k); return { p: A.p.clone().lerp(B.p, q), q: A.q.clone().slerp(B.q, q) };
  },
  frame(e, s, ph) {
    const V = Game.vmIn.userData.knife, t = Game.t, P = this.P[V.claw ? 'claw' : 'blade'], L = this.P.L, vm = Game.vm; vm.scale.setScalar(1); vm.rotation.set(0, 0, 0);
    if (e.swing !== this.last) { this.last = e.swing; this.turn ^= 1; Inspect.stop(); }
    const sw = t - (e.swing === undefined ? -9 : e.swing), lk = t - Inspect.t0, dr = t - this.start; let r, l = this.track([[0, L.idle], [1, L.idle]], 0), mv = null;
    if (sw < .42 && !e.swingB) { r = this.track(this.turn ? [[0, P.idle], [.05, P.wind], [.17, P.cut], [.24, P.cut], [.42, P.idle]] : [[0, P.idle], [.1, P.cut], [.21, P.wind], [.26, P.wind], [.42, P.idle]], sw); l = this.track([[0, L.idle], [.05, L.away], [.24, L.away], [.42, L.idle]], sw); }
    else if (sw < .8 && e.swingB) { r = this.track([[0, P.idle], [.07, P.pull], [.17, P.stab], [.34, P.stab], [.8, P.idle]], sw); l = this.track([[0, L.idle], [.15, L.away], [.4, L.away], [.8, L.idle]], sw); }
    else if (lk < Inspect.len) { if (V.t0 !== Inspect.t0) { V.t0 = Inspect.t0; V.snd = 0; V.looked = this.pick(this.LOOK[V.kind], V.looked); } mv = this.move(V, V.looked, lk, P); r = mv.r; const q = V.looked.T; l = this.track([[0, L.idle], [.35, L.low], [q - .5, L.low], [q, L.idle]], lk); }
    else if (dr < V.drawn.T) { mv = this.move(V, V.drawn, dr, P); r = mv.r; l = this.track([[V.drawn.T - .45, L.low], [V.drawn.T, L.idle]], dr); } else r = this.track([[0, P.idle], [1, P.idle]], 0);
    const w = clamp(Game.vc.aspect / 1.78, .36, 1.12), bx = Math.cos(ph) * .008 * s, by = Math.abs(Math.sin(ph)) * .009 * s, br = Math.sin(t * 1.5) * .0022, ju = (e.vel.y || 0) * -.003;
    vm.position.set(bx - Game.swx, by + Game.swy + ju, 0);
    for (const [n, h, o, k] of [['R', V.R, r, 1], ['L', V.L, l, -1]]) {
      if (!h) continue; const see = k > 0 || w > .55; h.root.visible = see; if (V.arm[n]) V.arm[n].visible = see; /* no room for the free hand on a tall screen */ if (!see) continue; o.p.x *= w; o.p.y += br * k; if (w < .7) { o.p.z -= (.7 - w) * .75; o.p.y -= (.7 - w) * .22; } else if (TOUCH && k > 0) o.p.x -= .05; /* clear of the buttons */ h.root.position.copy(o.p); h.root.quaternion.copy(o.q);
      if (h.F.length) n === 'R' ? this.shape(h, ...(mv ? mv.h : ['fist', 'fist', 0])) : this.shape(h, 'open', 'palm', .16 + Math.sin(t * 1.1) * .16);
      const g = V.arm[n]; if (g) { const A = new THREE.Vector3(0, 0, .03).applyQuaternion(o.q).add(o.p), D = new THREE.Vector3(k * (.36 * w + .02) + o.p.x * .2, -.46, .06).sub(A).normalize(); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); g.position.copy(A); }
    }
    const g = mv ? mv.g : V.hold; V.gun.position.copy(g.p); V.gun.quaternion.copy(g.q); if (V.flip) { V.flip[0].rotation.x = mv ? -mv.a : 0; V.flip[1].rotation.x = mv ? -mv.b : 0; }
  },
  pick(L, last) { const A = L.length > 1 ? L.filter(m => m !== last) : L; return A[Math.floor(Math.random() * A.length)]; },
  /* where the knife sits in the hand. spin: turns so far, around the thumb, or around the first finger through the ring */
  grip(V, n, spin) {
    const T = THREE.Vector3, Y = a => new THREE.Quaternion().setFromAxisAngle(new T(0, 1, 0), a), put = (q, c, at) => ({ q, p: at.clone().sub(c.clone().applyQuaternion(q)) });
    if (n === 'pinch') return put(Y(.06).multiply(this.basis([0, -1, 0], [1, 0, 0])), new T(0, -.0105, .068), new T(-.044, -.0385, -.085));
    if (n === 'axle') return put(Y(.5 + spin * TAU).multiply(this.basis([0, -1, 0], [1, 0, 0])), new T(0, -.0345, .012), new T(-.05, -.064, -.017));
    if (n === 'ring') return put(Y(-this.SL - spin * TAU).multiply(this.basis([0, -1, 0], [0, 0, 1])), new T(0, this.RING[0], this.RING[1]), new T(-.0315, -.05, -.1015));
    return V.hold;
  },
  /* moves are lists of [time, arm pose, finger pose, how the knife is held]. a, b: how far blade and free handle are folded. spin: [from, to, turns]. toss: [from, to] */
  move(V, m, t, P) {
    const S = (a, b, x = t) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, K = m.k; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], k = S(A[0], B[0]), s = m.spin, x = s ? clamp((t - s[0]) / (s[1] - s[0]), 0, 1) : 0, spin = s ? s[2] * (x < .12 ? x * x / .24 : x - .06) / .94 : 0;
    const g0 = this.grip(V, A[3], spin), g1 = this.grip(V, B[3], spin), g = { p: g0.p.clone().lerp(g1.p, k), q: g0.q.clone().slerp(g1.q, k) }, r = this.track([[A[0], P[A[1]]], [B[0], P[B[1]]]], t); let a = 0, b = 0;
    if (m.shut) { const [c, d] = m.shut; a = Math.PI * (1 - S(c, d)); b = Math.PI * (1 - S(c + .05, d + .1)); } for (const [c, d, e, f] of m.flick || []) { a += Math.PI * (S(c, d) - S(e, f)); b += Math.PI * (S(c + .04, d + .08) - S(e + .05, f + .1)); r.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .34 * (Math.sin(Math.PI * S(c, d)) - Math.sin(Math.PI * S(e, f))))); }
    if (m.rest) { const [c, d] = m.rest, u = S(c, c + .25) * (1 - S(d - .25, d)); if (V.flip) b += .46 * u; const j = V.flip ? 1 : .55; r.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin((t - c) * 2.3) * .16 * u * j, Math.sin((t - c) * 1.7) * .1 * u * j, Math.sin((t - c) * 1.9) * .32 * u * j))); } // the light runs along the blade
    if (m.toss) { const [c, d] = m.toss, u = clamp((t - c) / (d - c), 0, 1); if (u > 0 && u < 1) { const o = new THREE.Vector3(0, 0, -.06), at = o.clone().applyQuaternion(g.q); g.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -TAU * u)); g.p.add(at).sub(o.applyQuaternion(g.q)).add(new THREE.Vector3(0, 4 * u * (1 - u) * .17, 0).applyQuaternion(r.q.clone().invert())); } }
    const n = (m.snd || []).filter(q => t >= q).length; if (n > V.snd) m.spin && t < s[1] ? Snd.noise(null, .07, .11, 2600, 1, 'bandpass', 900) : Snd.click(2600, .1); V.snd = n; return { r, g, a, b, h: [A[2], B[2], k] };
  },
};
Knife.RING = [-.004, .099]; // middle of the ring on the curved knife
{
  const I = 'idle', F = 'fist', H = 'hold', N = 'pinch', X = 'axle', hold = (t, e) => [[t, N, N, N], [e, N, N, N], [e + .5, I, F, H]];
  Knife.LOOK = {
    flip: [ // the three looks take turns at random and all end in the same hold
      { T: 4.6, k: [[0, I, F, H], [.42, N, N, N], ...hold(1.9, 4.1)], flick: [[.46, .66, .84, 1.02], [1.16, 1.34, 1.5, 1.68]], rest: [1.8, 4.1], snd: [.74, 1.12, 1.42, 1.78] }, // forwards and backwards
      { T: 4.6, k: [[0, I, F, H], [.24, N, X, X], [.4, X, X, X], [1.72, X, X, X], ...hold(1.96, 4.1)], spin: [.26, 1.76, 4], rest: [1.95, 4.1], snd: [.4, .78, 1.14, 1.5, 1.9] }, // around the thumb again and again
      { T: 4.4, k: [[0, I, F, H], [.4, N, N, N], [1.0, N, N, N], [1.2, X, X, X], [1.62, X, X, X], ...hold(1.86, 3.9)], flick: [[.44, .62, .76, .94]], spin: [1.08, 1.68, 1], rest: [1.85, 3.9], snd: [.7, 1.2, 1.82] }, // one flick, one turn
    ],
    claw: [{ T: 4.6, k: [[0, I, F, H], [.34, 'show', 'ring', 'ring'], [1.86, 'show', 'ring', 'ring'], [2.08, 'side2', F, H], [3.0, 'side2', F, H], [3.45, 'side1', F, H], [4.2, 'side1', F, H], [4.6, I, F, H]], rest: [2.1, 4.2], spin: [.2, 1.9, 5], snd: [.4, .72, 1.04, 1.36, 1.7, 2.04] }],
    plain: [{ T: 3.7, k: [[0, I, F, H], [.48, 'side1', F, H], [1.55, 'side1', F, H], [2.05, 'side2', F, H], [3.2, 'side2', F, H], [3.7, I, F, H]], rest: [.5, 3.2] }],
    axe: [{ T: 3.9, k: [[0, I, F, H], [.48, 'side1', F, H], [1.2, 'side1', F, H], [1.34, 'side1', 'open', H], [1.76, 'side1', 'open', H], [1.86, 'side1', F, H], [2.3, 'side2', F, H], [3.4, 'side2', F, H], [3.9, I, F, H]], toss: [1.28, 1.84], rest: [2, 3.4], snd: [1.84] }],
  };
  Knife.DRAW = {
    flip: [{ T: .98, k: [[0, 'low', N, N], [.26, N, N, N], [.64, N, N, N], [.98, I, F, H]], shut: [.2, .44], snd: [.54] }, { T: 1.12, k: [[0, 'low', X, X], [.24, X, X, X], [.7, X, X, X], [.86, N, X, X], [1.12, I, F, H]], shut: [.16, .42], spin: [.12, .76, 1], snd: [.3, .78] }],
    claw: [{ T: .95, k: [[0, 'low', 'ring', 'ring'], [.24, 'show', 'ring', 'ring'], [.52, 'show', 'ring', 'ring'], [.68, 'show', F, H], [.95, I, F, H]], spin: [0, .58, 2], snd: [.2, .42, .66] }],
    plain: [{ T: .45, k: [[0, 'low', F, H], [.45, I, F, H]] }], axe: [{ T: .45, k: [[0, 'low', F, H], [.45, I, F, H]] }],
  };
}
