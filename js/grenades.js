/* Grenades: detailed models, a grip that shows them, and a real throw. Pin out, arm back, throw, follow through.
   Hold the button to keep it ready and let go to throw. The grenade leaves the hand at the release, so range and fuse are as before. */
const Nades = {
  READY: .4, PULL: .19, AFTER: .42, cache: {}, mats: {},
  is: id => id === 'frag' || id === 'flash' || id === 'smoke',
  RAD: { frag: .046, flash: .042, smoke: .046 }, TOP: { frag: .083, flash: .093, smoke: .096 },

  /* ----- models ----- */
  chunk(a0, a1, u0, u1) { // one bevelled block of the frag's casing: a around, u up
    const at = (a, u, k) => [Math.sin(a) * Math.cos(u) * .046 * k, .008 + Math.sin(u) * .054 * k, Math.cos(a) * Math.cos(u) * .046 * k], m = .16, A = [[a0, u0], [a1, u0], [a1, u1], [a0, u1]], mid = [(a0 + a1) / 2, (u0 + u1) / 2], lo = A.map(q => at(...q, .9)), hi = A.map(q => at(lerp(q[0], mid[0], m * 1.5), lerp(q[1], mid[1], m * 1.5), 1)), P = [], f = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    const g = p => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); return o; }; f(...hi); const top = g(P.splice(0)); for (let i = 0; i < 4; i++) f(lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]); return [top, g(P)];
  },
  build(id) { // body, spoon and pin are separate, so the pin can come out
    if (this.cache[id]) return this.cache[id]; const r = this.RAD[id], B = [], S = [], cyl = (r0, r1, h, y, c, n = 28, L = B) => L.push(tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(0, y, 0), c)), ringY = (R, t, y, c, n = 28) => B.push(tint(new THREE.TorusGeometry(R, t, 8, n).rotateX(Math.PI / 2).translate(0, y, 0), c)), lathe = (P, c) => B.push(tint(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 30), c)), top = this.TOP[id];
    if (id === 'frag') {
      B.push(tint(new THREE.SphereGeometry(1, 24, 16).scale(.0415, .049, .0415).translate(0, .008, 0), '#1f2717')); const n = 9, V = [-1.12, -.68, -.23, .23, .68, 1.12]; for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const w = TAU / n, [t, e] = this.chunk(i * w + .055, (i + 1) * w - .055, V[j] + .035, V[j + 1] - .035), k = 1 + ((i * 7 + j * 5) % 4 - 1.5) * .05; B.push(tint(t, tone('#5f6e40', k)), tint(e, tone('#7d8c58', k))); }
      cyl(.0235, .021, .01, .058, '#d8b13a'); cyl(.0165, .0165, .012, .066, '#3f4348');
    } else if (id === 'flash') {
      cyl(.0395, .0395, .116, .008, '#9aa1a7'); for (const y of [-.05, .064]) { B.push(tint(new THREE.CylinderGeometry(.0425, .0425, .017, 6).translate(0, y, 0), '#3d434a')); cyl(.0405, .0405, .021, y, '#565d65'); } ringY(.0398, .0018, -.036, '#c9ced2'); ringY(.0398, .0018, .05, '#c9ced2'); cyl(.0402, .0402, .026, .007, '#2c63a8');
      for (const y of [-.02, .034]) for (let i = 0; i < 8; i++) { const a = (i + (y > 0 ? .5 : 0)) / 8 * TAU, put = (g, k, c) => B.push(tint(g.translate(0, 0, k).rotateY(a).translate(0, y, 0), c)); put(new THREE.TorusGeometry(.0078, .0014, 6, 14), .0396, '#d5dadd'); put(new THREE.CircleGeometry(.0078, 14), .0399, '#0f1114'); } cyl(.03, .026, .008, .076, '#3d434a'); cyl(.016, .016, .014, .083, '#7c838a');
    } else {
      lathe([[0, -.06], [.038, -.06], [.0445, -.055], [.0445, .062], [.04, .07], [.022, .0735], [0, .0735]], '#66704f'); for (const y of [-.05, .056]) ringY(.0442, .0021, y, '#4a5238'); cyl(.0452, .0452, .04, .004, '#b9bdb6'); for (const y of [-.0175, .0255]) cyl(.0456, .0456, .005, y, '#e0672b');
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; B.push(tint(new THREE.CircleGeometry(.0052, 10).rotateX(-Math.PI / 2 + .42).translate(0, .0722, .031).rotateY(a), '#14170f')); } cyl(.0175, .0165, .014, .0805, '#565d52');
    }
    // fuse head, the same family on all three
    B.push(tint(new THREE.CylinderGeometry(.0145, .0145, .009, 6).translate(0, top - .003, 0), '#8b9197'), tint(Bx(.02, .013, .03, 0, top + .0065, .001, '#fff', 0, 0, 0, .003), '#6d747b'), tint(new THREE.CylinderGeometry(.0032, .0032, .026, 10).rotateZ(Math.PI / 2).translate(0, top + .007, .009), '#c9ced2'));
    const y0 = top + .014, e = r + .0055, dn = id === 'frag' ? -.026 : -.035, P = (w, pts, c) => partGeo({ t: 'p', w, pts, x: 0, b: .0006 }), spoon = [[-.012, y0], [.018, y0], [e - .006, y0 - .014], [e, y0 - .034], [e, dn], [e - .003, dn], [e - .003, y0 - .035], [e - .009, y0 - .0165], [.017, y0 - .0035], [-.012, y0 - .0035]];
    S.push(tint(P(.0165, spoon), '#aab0b5'), tint(P(.006, spoon.map(([z, y], i) => i < 5 ? [z + (i > 1 ? .0008 : 0), y + (i < 2 ? .0008 : 0)] : [z, y])), '#d3d8db')); for (const g of S) g.rotateY(-1.35); // it runs down under the thumb
    const ry = top + .003, pin = [tint(new THREE.CylinderGeometry(.0017, .0017, .046, 8).rotateX(Math.PI / 2).translate(0, top + .005, -.004), '#d5dadd'), tint(new THREE.TorusGeometry(.0165, .0021, 8, 26).rotateY(1.05).translate(-.004, ry - .012, -.0335), '#e2c25a'), tint(new THREE.SphereGeometry(.0034, 10, 8).translate(0, top + .005, -.028), '#d5dadd')];
    const mark = id === 'flash' ? ['FLASH', .0408, .022, .007] : id === 'smoke' ? ['SMOKE', .0459, .034, .004] : null; return this.cache[id] = { body: mergeGeo(B), lever: mergeGeo(S), pin: mergeGeo(pin), ring: [-.004, ry - .012, -.0335], mark: mark && { g: new THREE.CylinderGeometry(mark[1], mark[1], mark[2], 30, 1, true).translate(0, mark[3], 0), m: this.label(mark[0], id === 'flash' ? '#fff' : '#23271c') } };
  },
  label(t, c) { return new THREE.MeshPhongMaterial({ transparent: true, depthWrite: false, specular: '#222', map: canvasTex(1024, 96, (x, w, h) => { x.fillStyle = c; x.font = '900 62px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 4; i++) x.fillText(t, (i + .5) * w / 4, h * .54, w / 4 - 40); }) }); },
  mesh(id) { const K = this.build(id), m = new THREE.Mesh(K.body, GUNMAT), add = (g, mt) => { const q = new THREE.Mesh(g, mt); m.add(q); return q; }; m.castShadow = true; m.userData.lever = add(K.lever, GUNMAT); m.userData.pin = add(K.pin, GUNMAT); if (K.mark) add(K.mark.g, K.mark.m); m.userData.muzzle = -.05; m.userData.ring = K.ring; return m; },
  fly(m) { m.userData.pin.visible = m.userData.lever.visible = false; return m; }, // in the air: no pin, no spoon

  /* ----- hands: the grip, the open hand after the release, and the left hand that pulls the pin ----- */
  view(id, c, glove) {
    const { pad, wrist } = Hands, S = Hands.R, r = this.RAD[id], d = tone(c, .8), tp = glove ? tone(c, .86) : Hands.blush(c, .13), R = [], L = [], O = [], F = (T, P, n, q = S, root) => T.push(...Hands.finger(P, q, c, tp, glove ? null : n, root)), out = {}, x = r + .0062 + S, f = r + .0175;
    for (let i = 0; i < 4; i++) { const y = -.036 + i * .0225, s = [.98, 1.02, 1, .92][i]; F(R, [[x - .006, y, .06], [x, y, .03], [x, y, -.03], [x - .005, y, -f + .006], [x - .026, y, -f], [-.008, y, -f], [-.028, y, -f + .003]], [0, 0, -1]); F(O, [[x - .006, y, .06], [x + .003, y * 1.06, .036], [x + .012, y * 1.16, .036 - .036 * s], [x + .014, y * 1.24, .036 - .076 * s]], [1, 0, 0]); if (glove) for (const T of [R, O]) T.push(pad(x + .003, x + .0125, y - .0085, y + .0085, .028, .05, d)); }
    const t = r + .018; F(R, [[-.014, .003, .071], [-.044, .008, .064], [-t, .02, .03], [-t + .001, .03, -.002]], [-1, 0, 0], .0112, .5); F(O, [[-.014, .003, .071], [-.044, .014, .06], [-.068, .034, .04], [-.084, .05, .022]], [-1, 0, 0], .0112, .5);
    out.r = FP.join([.016, -.03, .071], [-.16, -.62, .77], .004); for (const T of [R, O]) { T.push(pad(-.034, .068, -.054, .044, r + .0125, r + .043, c), Hands.flesh([[.044, .022, r + .024], [.03, -.004, r + .031], [.018, -.032, r + .034], [.012, -.056, r + .042]], [.016, .0235, .0285, .029], c), Hands.flesh([[.012, -.03, r + .03], [-.008, -.012, r + .0265], [-.026, .004, r + .0175]], [.024, .021, .013], c)); if (glove) T.push(pad(-.012, .05, -.03, .024, r + .034, r + .0415, d)); T.push(...wrist([.016, -.012, .068], out.r, c, d, glove)); } Hands.box(out, 'r', R);
    F(L, [[-.07, .004, .036], [-.05, .022, .014], [-.02, .015, .001], [-.004, .0055, 0]], [0, 1, 0], .0095); F(L, [[-.064, -.034, .046], [-.04, -.028, .03], [-.016, -.013, .01], [-.003, -.0085, .002]], [0, 0, 1], .0108, .5); for (let i = 0; i < 3; i++) { const y = -.018 - i * .02; F(L, [[-.08, y, .02], [-.066, y, -.006], [-.044, y, -.008], [-.036, y, .012], [-.05, y, .026]], [0, 0, -1]); } // finger and thumb meet at 0, 0, 0
    L.push(pad(-.106, -.062, -.074, .012, .012, .06, c)); out.l = FP.join([-.088, -.062, .044], [-.5, -.62, .5], .004); Hands.box(out, 'l', L); L.push(...wrist([-.084, -.036, .038], out.l, c, d, glove));
    for (const [n, T] of [['R', R], ['L', L], ['O', O]]) out[n] = [Object.assign(Clay.done(T, .78, .035), { name: 'done' })]; return out;
  },

  /* ----- the throw ----- */
  start(e, lob) { if (e.nt || !e.w[4][e.cur]) return; e.nt = { id: e.cur, t0: Game.t, lob: !!lob, rel: 0, yaw: e.bot ? e.yaw : null, pitch: e.pitch }; e.next = Game.t + 9; if (e === Game.me) Inspect.stop(); },
  held(n) { return UI.screen && Net.on || (n.lob ? M.r : M.l); },
  release(e) {
    const n = e.nt, y = e.yaw, p = e.pitch; if (n.yaw !== null) { e.yaw = n.yaw; e.pitch = n.pitch; } n.rel = Game.t; Game.throwNade(e, n.lob); e.yaw = y; e.pitch = p; if (e === Game.me) { Game.kick = 0; Snd.noise(null, .07, .09, 5200, 9, 'bandpass'); }
  },
  thrown(e, id) { if (e.alive && e.cur === id) e.nt = { id, t0: Game.t - this.READY, rel: Game.t, far: true }; }, // someone else's throw, seen from here
  end(e, redraw) { const n = e.nt; e.nt = null; e.next = Math.min(e.next, Game.t + .05); if (e.av) e.av.toss = null; if (redraw && e.alive && e.cur === n.id) { e.held = null; Game.hold(e); if (e === Game.me) Game.draw = 1; } },
  step(e) {
    const n = e.nt, t = Game.t; if (!n) return; if (!e.alive || e.cur !== n.id || e.use > 0 || Game.phase === 'freeze' || Game.phase === 'over') return this.end(e, n.rel); if (e === Game.me && !n.click && t - n.t0 > this.PULL) { n.click = 1; Snd.click(2900, .2); Snd.noise(null, .08, .05, 4200, 5, 'bandpass'); }
    if (!n.rel) { if (t - n.t0 >= this.READY && !(e === Game.me && this.held(n))) this.release(e); return; }
    if (t - n.rel < this.AFTER) return; if (n.far || e.w[4][n.id]) return this.end(e, true); this.end(e); Game.select(e, Game.best(e)); e.next = Math.min(e.next, t + .3);
  },
  s: (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); },

  /* your own view: [x, y, z, pitch, turn, roll], measured from the eye */
  HOLD: [.12, -.128, -.47, .2, .95, .06], BACK: [.2, -.055, -.39, .62, .8, -.3], OUT: [.03, -.075, -.63, -.3, .72, .12], DOWN: [0, -.6, -.5, -.65, .75, .2], LOW: [.16, -.185, -.42, -.42, .95, .1], SWING: [.07, -.08, -.66, .55, .85, 0],
  first(e) {
    const vm = Game.vm, I = Game.vmIn, g = Game.vmGun; if (!g || !g.userData.pin) return; const n = e.nt, t = n ? Game.t - n.t0 : 0, r = n && n.rel ? Game.t - n.rel : -1, s = this.s, w = clamp(Game.vc.aspect / 1.5, .45, 1), mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), lob = n && n.lob; let P = this.HOLD, back = n ? s(t, this.PULL, this.READY) : 0;
    if (n) { P = mix(P, lob ? this.LOW : this.BACK, back); P = P.slice(); P[0] -= .035 * s(t, 0, .14) * (1 - back); if (r < 0 && back === 1) P[1] += Math.sin(Game.t * 5) * .0016; if (r >= 0) { P = mix(P, lob ? this.SWING : this.OUT, 1 - Math.pow(1 - clamp(r / .13, 0, 1), 2)); P = mix(P, this.DOWN, s(r, .14, .36)); } }
    vm.position.set(vm.position.x + P[0] * w - .15 * clamp(Game.vc.aspect / 1.25, .4, 1), vm.position.y + P[1] + .13, vm.position.z + P[2] + .62); vm.rotation.x += P[3]; vm.rotation.y += P[4]; vm.rotation.z += P[5];
    const out = !!n && t >= this.PULL, U = g.userData, L = I.userData.left, H = I.userData.nade; g.visible = r < 0; if (H) { H.grip.visible = r < 0; H.open.visible = r >= 0; }
    if (!L) return; const pull = n && r < 0 ? t : 9; L.visible = pull < .36; U.pin.visible = pull < .36 || !out; U.pin.position.set(0, 0, 0); if (!L.visible) return;
    const q = vm.quaternion.clone().invert(), k = 1 - s(pull, .02, this.PULL - .03), o = s(pull, this.PULL, .36), off = new THREE.Vector3(-.2 * k - .3 * o, -.3 * k - .26 * o, .06 * k + .1 * o).applyQuaternion(q).multiplyScalar(1 / .82), ring = new THREE.Vector3(...U.ring); L.quaternion.copy(q); L.position.copy(ring).add(off); if (out) U.pin.position.copy(off);
  },
  /* everyone else's view, and yours in third person: where the hand goes, from its usual place */
  third(e) {
    const a = e.av, m = a.hand.children[0], n = e.nt; if (!m || !m.userData.pin || !n) { a.toss = null; return; } const t = Game.t - n.t0, r = n.rel ? Game.t - n.rel : -1, s = this.s, b = s(t, this.PULL, this.READY), T = a.toss = { p: [0, 0, 0], turn: 0, l: s(t, 0, this.PULL) * (1 - b), aim: b * (r < 0 ? 1 : 1 - s(r, .1, this.AFTER)) }, B = n.lob ? [.06, -.34, .2] : [.13, .27, .27], F = n.lob ? [-.08, .02, -.17] : [-.12, .1, -.2];
    if (r < 0) { T.p = B.map(v => v * b); T.turn = -.45 * b; } else { const k = s(r, 0, .12), z = s(r, .16, this.AFTER); T.p = B.map((v, i) => lerp(lerp(v, F[i], k), 0, z)); T.turn = lerp(lerp(-.45, .35, k), 0, z); } m.visible = r < 0; m.userData.pin.visible = t < this.PULL;
  },
  hook() {
    const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, was, ...a); }; }, N = this, mesh = gunMesh; gunMesh = function (id, ...a) { return N.is(id) ? N.mesh(id) : mesh(id, ...a); };
    wrap(FP, 'hands', function (was, id, c, glove) { return N.is(id) ? N.view(id, c, glove) : was.call(this, id, c, glove); });
    wrap(FP, 'build', function (was, e, inner) { was.call(this, e, inner); if (!N.is(e.held)) return; const grip = inner.children.find(o => o.userData.fp === 'handr'); inner.userData.left.visible = false; if (!grip) return; const c = e.cfg, open = new THREE.Mesh(N.view(e.held, c.gloves === 'none' ? c.skin : c.gloves, c.gloves !== 'none').O[0], VC); open.userData.fp = 'open'; open.visible = false; inner.add(open); inner.userData.nade = { grip, open }; });
    wrap(Ads, 'view', function (was, e, k) { was.call(this, e, k); if (N.is(e.held)) N.first(e); });
    wrap(Reload, 'third', function (was, e) { was.call(this, e); N.third(e); });
    wrap(Game, 'sim', function (was, dt) { was.call(this, dt); for (const e of this.ents) if (e.nt) N.step(e); });
    wrap(Net, 'nade', function (was, e, id, v) { was.call(this, e, id, v); N.thrown(e, id); });
    wrap(Inspect, 'start', function (was, e) { if (!e.nt) was.call(this, e); });
  },
};
if (window.THREE) Nades.hook();
