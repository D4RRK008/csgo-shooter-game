/* Knife in first person: a real fist on the handle, the free hand open in front, slashes, a stab and a look at the blade.
   Hand space: the wrist is the origin, fingers point to -z and the back of the hand faces +y. The left hand is a mirror image. */
const Knife = {
  SL: .343, LEN: [.0595, .036, .027], start: 0, turn: 0,
  // fingers: [spread, first, second, third bend] from index to little finger. thumb: direction of its two parts (right hand)
  POSE: {
    fist: { f: [[0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0], [0, 1.57, 1.57, 0]], t: [[-.5, -.84, .16], [-.55, -.78, -.2]] },
    open: { f: [[.2, .12, .34, .24], [.06, .02, .3, .22], [-.09, .1, .36, .26], [-.27, .24, .42, .3]], t: [[-.74, -.3, -.6], [-.5, -.22, -.84]] },
    palm: { f: [[.12, .04, .14, .1], [.02, .02, .12, .1], [-.08, .05, .14, .1], [-.2, .1, .18, .14]], t: [[-.98, -.14, .02], [-.93, -.1, -.3]] },
  },
  // where the right hand goes: p position, b direction of the blade, u direction of the back of the hand
  R: {
    blade: { idle: { p: [.2, -.155, -.4], b: [-.74, .3, -.6], u: [.12, .84, .5] }, wind: { p: [.27, -.06, -.36], b: [-.1, .72, -.68], u: [.62, .6, .5] }, cut: { p: [-.1, -.17, -.42], b: [-.95, .02, -.3], u: [.05, .9, .42] }, pull: { p: [.2, -.12, -.27], b: [-.6, .3, -.74], u: [.2, .93, .3] }, stab: { p: [.1, -.12, -.52], b: [-.5, .34, -.8], u: [.2, .93, .3] }, show: { p: [.09, -.2, -.42], f: [-.12, .92, -.36], u: [-.12, -.36, -.92] }, low: { p: [.24, -.42, -.32], b: [-.5, -.3, -.8], u: [.3, .8, .5] } },
    claw: { idle: { p: [.15, -.155, -.4], b: [.86, .34, -.3], u: [-.2, .84, .5] }, wind: { p: [.25, -.07, -.36], b: [.9, .4, .1], u: [-.3, .8, .5] }, cut: { p: [-.12, -.16, -.43], b: [.6, .5, -.62], u: [-.5, .8, .3] }, pull: { p: [.19, -.02, -.33], b: [.7, .7, 0], u: [-.5, .6, .6] }, stab: { p: [.04, -.14, -.5], b: [.75, .1, -.65], u: [-.1, .95, .3] }, show: { p: [.1, -.135, -.42], f: [-.06, .94, -.33], u: [-.1, -.33, -.94] }, low: { p: [.22, -.42, -.32], b: [.6, -.5, -.6], u: [.2, .8, .5] } },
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
    V.rest = claw ? { p: new THREE.Vector3(.006, -.0415, -.062), q: Y(-.7).multiply(M) } : { p: new THREE.Vector3(.002, -.0415, -.045), q: Y(-.85).multiply(M) };
    if (gun.userData.fx === FX.chop) V.rest.p.set(.01, -.0475, -.035);
    this.start = Game.t; this.turn = 0; this.last = e.swing;
  },
  track(T, t) { // [time, position and rotation] keys, eased
    let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; const [a, A] = T[i], [b, B] = T[i + 1], k = clamp((t - a) / (b - a), 0, 1), q = k * k * (3 - 2 * k); return { p: A.p.clone().lerp(B.p, q), q: A.q.clone().slerp(B.q, q) };
  },
  frame(e, s, ph) {
    const V = Game.vmIn.userData.knife, t = Game.t, P = this.P[V.claw ? 'claw' : 'blade'], L = this.P.L, vm = Game.vm; vm.scale.setScalar(1); vm.rotation.set(0, 0, 0);
    if (e.swing !== this.last) { this.last = e.swing; this.turn ^= 1; Inspect.stop(); }
    const sw = t - (e.swing === undefined ? -9 : e.swing), lk = t - Inspect.t0, dr = t - this.start; let r, l = this.track([[0, L.idle], [1, L.idle]], 0), open = 0, lay = 0;
    if (sw < .42 && !e.swingB) { r = this.track(this.turn ? [[0, P.idle], [.05, P.wind], [.17, P.cut], [.24, P.cut], [.42, P.idle]] : [[0, P.idle], [.1, P.cut], [.21, P.wind], [.26, P.wind], [.42, P.idle]], sw); l = this.track([[0, L.idle], [.05, L.away], [.24, L.away], [.42, L.idle]], sw); }
    else if (sw < .8 && e.swingB) { r = this.track([[0, P.idle], [.07, P.pull], [.17, P.stab], [.34, P.stab], [.8, P.idle]], sw); l = this.track([[0, L.idle], [.15, L.away], [.4, L.away], [.8, L.idle]], sw); }
    else if (lk < 3.4) { r = this.track([[0, P.idle], [.5, P.show], [2.8, P.show], [3.4, P.idle]], lk); l = this.track([[0, L.idle], [.4, L.low], [2.9, L.low], [3.4, L.idle]], lk); const E = (a, b) => { const k = clamp((lk - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; open = E(.4, .66) * (1 - E(2.6, 2.86)); lay = E(.62, .96) * (1 - E(2.28, 2.6)); r.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(lk * 2.1) * .12 * open, 0, Math.sin(lk * 1.7) * .3 * open))); }
    else if (dr < .45) { r = this.track([[0, P.low], [.45, P.idle]], dr); l = this.track([[.08, L.low], [.45, L.idle]], dr); } else r = this.track([[0, P.idle], [1, P.idle]], 0);
    const w = clamp(Game.vc.aspect / 1.78, .36, 1.12), bx = Math.cos(ph) * .008 * s, by = Math.abs(Math.sin(ph)) * .009 * s, br = Math.sin(t * 1.5) * .0022, ju = (e.vel.y || 0) * -.003;
    vm.position.set(bx - Game.swx, by + Game.swy + ju, 0);
    for (const [n, h, o, k] of [['R', V.R, r, 1], ['L', V.L, l, -1]]) {
      if (!h) continue; const see = k > 0 || w > .55; h.root.visible = see; if (V.arm[n]) V.arm[n].visible = see; /* no room for the free hand on a tall screen */ if (!see) continue; o.p.x *= w; o.p.y += br * k; if (w < .7) { o.p.z -= (.7 - w) * .75; o.p.y -= (.7 - w) * .22; } else if (TOUCH && k > 0) o.p.x -= .05; /* clear of the buttons */ h.root.position.copy(o.p); h.root.quaternion.copy(o.q);
      if (h.F.length) n === 'R' ? this.shape(h, 'fist', 'palm', open) : this.shape(h, 'open', 'palm', .16 + Math.sin(t * 1.1) * .16);
      const g = V.arm[n]; if (g) { const A = new THREE.Vector3(0, 0, .03).applyQuaternion(o.q).add(o.p), D = new THREE.Vector3(k * (.36 * w + .02) + o.p.x * .2, -.46, .06).sub(A).normalize(); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); g.position.copy(A); }
    }
    V.gun.position.copy(V.hold.p).lerp(V.rest.p, lay); V.gun.quaternion.copy(V.hold.q).slerp(V.rest.q, lay);
  },
};
