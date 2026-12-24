/* Things that hang loose bounce: charms and ribbons on the guns, and hair, ears, hats, capes, tails and round bellies on the characters.
   Each is a small spring that lags behind when its owner starts, stops, turns, jumps or shoots. Only for show: hit boxes never move. */
const Charms = {
  /* which pieces of each skin hang loose: [first piece, last piece, hangs from x, y, z, 1 = keep its own resting angle, new place].
     The big charms are moved to the left side of the gun, where the player holding it can see them */
  SETS: { mark: [[68, 75, 0, .036, -.54, 0, [-.036, .05, -.09]], [76, 81, 0, .036, -.65], [82, 86, 0, .036, -.79], [53, 53, .029, -.002, -.2465], [54, 54, -.029, -.002, -.2295], [55, 55, -.029, .01, -.4165], [56, 56, .029, .008, -.3965]], wasp: [[50, 59, -.031, .002, -.247, 0, [-.04, .078, .0]], [36, 36, .029, 0, -.2595], [37, 37, -.029, 0, -.2595], [38, 38, -.03, 0, -.2015], [44, 44, .022, .045, .1985], [45, 45, -.022, .045, .2465]],
    breeze: [[45, 54, 0, .027, -.468, 0, [-.037, .078, .012]]], velvet: [[104, 108, 0, .011, -.452, 0, [-.037, .076, .02]]], tide: [[58, 64, .029, -.003, -.15, 0, [-.034, .066, -.01]]], flutter: [[65, 69, 0, -.0125, .107, 1]] },
  setup() {
    for (const id in this.SETS) { const F = FX[id], all = F.parts, out = new Set(); F.loose = this.SETS[id].map(([a, b, x, y, z, own, to]) => { for (let i = a; i <= b; i++) out.add(i); return { at: [x, y, z], to: to || [x, y, z], parts: all.slice(a, b + 1), own }; }); F.parts = all.filter((_, i) => !out.has(i)); const was = F.rig; F.rig = g => { was && was(g); this.rig(g, F); }; }
  },
  rig(g, F) {
    g.userData.charms = F.loose.map((L, i) => { const geo = L.geo ||= mergeGeo(L.parts.map(p => tint(partGeo(p), toned(F.C, p.c)))).translate(...L.at.map(v => -v)), h = new THREE.Group(), m = new THREE.Mesh(geo, F.plain ? GUNMAT : Fx.mat(F)); m.castShadow = true; m.userData.shared = true; h.position.set(...L.to); h.add(m); g.add(h); return this.one(h, i, L.own); });
  },
  one(g, i = 0, own = 0) { const x = g.position.x; return { g, own, s: [0, 0, 0, 0], k: 105 + (i * 37) % 50, lo: x > .01 ? -.12 : -1.2, hi: x < -.01 ? .12 : 1.2 }; }, // pieces on the side of a gun swing outwards, not into it
  of(g) { const u = g.userData; if (u.charms) return u.charms; const f = u.fx; if (!f) return null; const L = u.softie || u.swing || u.spirit && u.spirit.hang; return L ? u.charms = [this.one(L)] : null; },
  step(L, q, kx, kz, dt) { // q: how the gun is turned in the world. kx, kz: pushes along and across it
    const d = _j1.set(0, -1, 0).applyQuaternion(_jq.copy(q).invert()), tx = clamp(Math.atan2(-d.z, -d.y), -1.3, 1.3), tz = clamp(Math.atan2(d.x, -d.y), -1.2, 1.2), n = Math.min(5, Math.ceil(dt / .01)), h = Math.min(dt, .05) / n;
    for (const c of L) { const s = c.s, X = c.own ? 0 : tx, Z = clamp(c.own ? 0 : tz, c.lo, c.hi); s[1] = clamp(s[1] + kx, -16, 16); s[3] = clamp(s[3] + kz, -16, 16);
      for (let i = 0; i < n; i++) { s[1] += (-(s[0] - X) * c.k - s[1] * 3.4) * h; s[0] = clamp(s[0] + s[1] * h, -1.5, 1.5); s[3] += (-(s[2] - Z) * c.k - s[3] * 3.4) * h; s[2] += s[3] * h; if (s[2] < c.lo) { s[2] = c.lo; s[3] *= -.4; } if (s[2] > c.hi) { s[2] = c.hi; s[3] *= -.4; } } c.g.rotation.set(s[0], 0, s[2]); }
  },
  push(m, A, q, dt) { // how hard the hanging point was just moved, seen from the gun. m remembers the last frame
    const v = _j2.copy(A); if (!m.p) { m.p = A.clone(); m.v = new THREE.Vector3(); return _j2.set(0, 0, 0); } v.sub(m.p).divideScalar(dt); m.p.copy(A); if (v.lengthSq() > 400) v.copy(m.v); const o = _j3.copy(v).sub(m.v); m.v.copy(v); return v.copy(o).applyQuaternion(_jq.copy(q).invert());
  },
  view(dt) { // the gun in your own hands
    const g = Game.vmGun; if (!g || !dt || Game.state !== 'play') return; const f = g.userData.fx; if (!f) return; const own = f === FX.silent || f === FX.spirit, L = own ? null : this.of(g); if (!own && !L) return; if (this.g !== g) { this.g = g; this.m = {}; }
    const vm = Game.vm, cq = Game.cam.quaternion, q = _jp.copy(cq).multiply(vm.quaternion), A = _j1.set(0, 0, -.4).applyQuaternion(vm.quaternion).add(vm.position).applyQuaternion(cq).add(Game.cam.position), P = this.push(this.m, A, q, dt), k = Game.kick || 0, kx = clamp(P.z * 1.9 + P.y * 1.1, -7, 7) + k * dt * 95, kz = clamp(-P.x * 1.9, -7, 7) + k * dt * 60 * Math.sin(Game.t * 31);
    if (f === FX.silent) { Carol.bell[1] = clamp(Carol.bell[1] + kx, -16, 16); return; } if (f === FX.spirit) { Spirit.sw[1] = clamp(Spirit.sw[1] + kx * .8, -14, 14); Spirit.sw[3] = clamp(Spirit.sw[3] + kz * .8, -14, 14); return; } this.step(L, q, kx, kz, dt);
  },
  held(a, dt) { // guns that other people, and you in the lobby, are holding
    for (const g of a.hand.children) { const L = g.userData.fx && this.of(g); if (!L) continue; g.updateWorldMatrix(true, false); const q = g.getWorldQuaternion(_jp), A = _j1.set(0, 0, -.4).applyMatrix4(g.matrixWorld), P = this.push(g.userData.jm ||= {}, A, q, dt); this.step(L, _jr.copy(q), clamp(P.z * 1.9 + P.y * 1.1, -7, 7), clamp(-P.x * 1.9, -7, 7), dt); }
  },
};
const _j1 = new THREE.Vector3(), _j2 = new THREE.Vector3(), _j3 = new THREE.Vector3(), _jq = new THREE.Quaternion(), _jp = new THREE.Quaternion(), _jr = new THREE.Quaternion();
Charms.setup();

const Jiggle = {
  pool: [], MAX: .13,
  mat() { // the usual skin with a bend added. Each character needs a copy of its own; copies are kept and used again
    const o = this.pool.pop(); if (o) { o.A.set(0, 0, 0); o.B.set(0, 0, 0); return o; } const m = new THREE.MeshLambertMaterial({ vertexColors: true }), u = { m, A: new THREE.Vector3(), B: new THREE.Vector3() };
    m.onBeforeCompile = s => { s.uniforms.jA = { value: u.A }; s.uniforms.jB = { value: u.B }; s.vertexShader = 'attribute float jg; uniform vec3 jA, jB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += mix( jA, jB, min( jg, 1. ) ) * jg;'); }; m.customProgramCacheKey = () => 'jiggle'; Style.paintLight(m); return u;
  },
  /* how loose each point is, 0 to about 1.4. Hats, crowns, horns and antlers that should stay stiff are capped by height */
  STIFF: { goth: .3, deer: .3, kage: 0, frost: .3, beast: .3, nut: 0, glitch: 0 },
  head(id, x, y, z) {
    const S = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    if (id === 'taffy') return Math.max(S(.35, .52, y) * (Math.abs(x) > .05 ? 1 : .55), S(.15, .21, Math.abs(x)) * .4 * S(.3, .2, y)); // her ears and the fluff on her cheeks, never her muzzle
    const top = this.STIFF[id]; if (top !== undefined && y > top) return 0;
    const r = Math.hypot(x, z - .012); let d; if (y > .185) d = Math.hypot(r / .118, (y - .185) / .155); else if (y > .05) d = r / .118; else d = Math.hypot(Math.max(0, r - .02) / .098, Math.max(0, .05 - y) / .5);
    d = (d - 1) * .12; if (z < -.06 && y > .02 && y < .3 && Math.abs(x) < .1) return 0; // the face itself
    return S(.025, .165, d) + S(.16, .4, d) * .35 + (y < 0 && r > .1 ? S(0, .3, -y) * .5 : 0);
  },
  torso(id, x, y, z) {
    const S = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, belly = k => k * Math.exp(-(((y - .19) / .13) ** 2) - (x / .17) ** 2) * S(.02, -.1, z);
    if (id === 'claus') return Math.max(belly(.34), .5 * S(.19, .32, z)); if (id === 'snow') return belly(.5);
    if (id === 'beast' || id === 'frost') return S(.52, -.5, y) * 1.4 * Math.max(S(.15, .21, z), S(-.06, -.16, y)); return 0; // capes
  },
  loose(mesh, id, f) { const g = mesh && mesh.geometry; if (!g || !g.attributes.position) return false; if (g.userData.jg === undefined) { const p = g.attributes.position, w = new Float32Array(p.count); let any = false; for (let i = 0; i < p.count; i++) if ((w[i] = f.call(this, id, p.getX(i), p.getY(i), p.getZ(i))) > .02) any = true; if (any) g.setAttribute('jg', new THREE.BufferAttribute(w, 1)); g.userData.jg = any; } return g.userData.jg; },
  rig(a) {
    const id = a.cfg.shirt, J = a.jig = { L: [] }, add = (part, f, o) => { const m = part.children.find(m => m.isMesh && m.material === SKINMAT), ok = this.loose(m, id, f); if (!ok && !o.always) return; const u = ok ? this.mat() : { A: new THREE.Vector3(), B: new THREE.Vector3() }; if (ok) m.material = u.m; J.L.push({ part, u, o: new THREE.Vector3(), d: new THREE.Vector3(), l: new THREE.Vector3(), m: {}, ...o }); };
    if (!a.fox) add(a.parts.head, this.head, { y: .19, k: 150, c: 3.8, sc: 1 / .89 }); add(a.parts.torso, this.torso, { y: .2, k: 115, c: 3.6, sc: 1, cape: id === 'beast' || id === 'frost', always: !!(a.tails || a.wings || a.wag) });
    const old = a.dispose; a.dispose = () => { for (const l of J.L) if (l.u.m) this.pool.push(l.u); J.L = []; old.call(a); }; return a;
  },
  pose(a, dt) {
    for (const J of a.jig.L) {
      const { u, o, d, l, m } = J; if (!dt) { o.set(0, 0, 0); d.set(0, 0, 0); m.p = null; u.A.copy(o); u.B.copy(o); continue; }
      J.part.updateWorldMatrix(true, false); const A = _j1.set(0, J.y, .16).applyMatrix4(J.part.matrixWorld); if (!m.p) { m.p = A.clone(); m.v = new THREE.Vector3(); }
      const v = _j2.copy(A).sub(m.p).divideScalar(dt); m.p.copy(A); if (v.lengthSq() > 400) v.copy(m.v); const w = _j3.copy(v).sub(m.v); m.v.copy(v); d.x -= w.x * .32; d.z -= w.z * .32; d.y -= w.y * .45; const n = Math.min(4, Math.ceil(dt / .012)), h = Math.min(dt, .05) / n;
      for (let i = 0; i < n; i++) { d.x += (-o.x * J.k - v.x * 1.3 - d.x * J.c) * h; d.z += (-o.z * J.k - v.z * 1.3 - d.z * J.c) * h; d.y += (-o.y * J.k - v.y * .8 - d.y * J.c) * h; o.addScaledVector(d, h); } const q = o.length(); if (q > this.MAX * 1.3) { o.multiplyScalar(this.MAX * 1.3 / q); d.multiplyScalar(.6); }
      l.copy(o).multiplyScalar(this.MAX / Math.hypot(this.MAX, o.length())).applyQuaternion(J.part.getWorldQuaternion(_jq).invert()).multiplyScalar(J.sc); if (l.z < 0) l.z *= J.cape ? .12 : .5; /* never far forward, into the body */ u.A.copy(l); u.B.lerp(l, 1 - Math.exp(-dt * 15));
      if (J.part === a.parts.torso) { if (a.tails) for (const t of a.tails) { t.rotation.x -= Math.max(-.03, u.B.z) * 4; t.rotation.z += u.B.x * 5; } if (a.wings) a.wings.forEach((t, i) => { t.rotation.x += u.B.z * 2; t.rotation.z = (i ? 1 : -1) * u.B.y * 3; }); if (a.wag) a.wag.T.forEach((t, i) => { t.rotation.z -= u.B.x * (1.5 + i * .5); t.rotation.x -= u.B.y * (1.2 + i * .5); }); }
    }
  },
  rest(a, q) { for (const J of a.jig.L) { J.u.A.multiplyScalar(.9); J.u.B.multiplyScalar(.9); J.m.p = null; J.o.set(0, 0, 0); J.d.set(0, 0, 0); } },
};
{ const build = buildAvatar; buildAvatar = function (c, e) { const a = build(c, e); return a.sculpted ? Jiggle.rig(a) : a; };
  const pose = poseAvatar; poseAvatar = function (a, dt, o) { pose(a, dt, o); if (a.jig) Jiggle.pose(a, dt); if (dt && a.hand.visible && a.hand.children.length) Charms.held(a, dt); };
  const loose = limp; limp = function (a, q) { loose(a, q); if (a.jig) Jiggle.rest(a, q); };
  const tick = Fx.tick; Fx.tick = function (dt) { tick.call(this, dt); Charms.view(dt); }; }
