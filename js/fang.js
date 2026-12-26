/* Siren's Fang: Nerezza's ritual dagger, a Mythic for the knife slot. A waved blade with glowing water down its middle, a guard of living tentacles,
   and an eye in the pommel. Inspect it and it wakes: tentacles climb your arm and drag you at a heart while women laugh on the other side. Its kills open the same heart in the ground as Abyss Heart. */
finish('fang', 'shiv', 'Siren\'s Fang', '#160c2a', 95, { k: '#17142a', s: '#c79a55', r: '#ff4fa8', n: '#0c0a16' }, () => '', `
if (two) { float b = vn(vec3(vP.x * 40., vP.y * 60., vP.z * 44. + uT * .9) + vn(vP * 70. + uT * .3) * 1.6), l = pow(1. - abs(2. * b - 1.), 5.); c = mix(#1c0a4a, #d0288c, smoothstep(.25, .8, b)); c = mix(c, #7df0ff, l * .6); fGlow = #ff3fa0 * (.3 + .35 * b) + #6fe8ff * l * .55; }
else { float r = vn(vec3(p.x * 60., p.y * 90., p.z * 70.) + vn(p * 60.) * 3.); c = mix(#1a1432, #5a3f96, smoothstep(.25, .85, r)); float k = smoothstep(.93, .99, 1. - abs(2. * vn(p * 60. + vn(p * 90.) * .7) - 1.)) * smoothstep(.45, .65, vn(p * 30.)); c = mix(c, #ff5fb4, k * .7); fGlow = #ff3fa0 * k * (.4 + .3 * sin(uT * 2.2 + vP.z * 30.)); }`);
/* Women laughing, made here instead of loaded: a buzz from the throat and some breath, shaped by the hollows of the mouth, one "ha" after another.
   0: one low chuckle as it wakes. 1: a whole group behind the heart. 2: a last giggle */
const Laugh = {
  RATE: 24000, B: null, now: [],
  voice(L, R, o) { // o: start, pitch, how many, pace, size of the mouth, vowel, loudness, left to right, seed
    const sr = this.RATE, V = { a: [860, 1380, 2850, 4000], e: [620, 1900, 2750, 4050], i: [400, 2350, 3050, 4200] }[o.v], W = [110, 130, 190, 280], N = [1, .62, .34, .16]; let sd = o.s * 7919 + 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, F = V.map((f, i) => { const r = Math.exp(-Math.PI * W[i] / sr); return { r, f: f * o.m, a: 0, b: 0, g: N[i] }; });
    let at = o.t, ph = 0, jit = 0, lp = 0; const pl = Math.cos((o.p + 1) * Math.PI / 4), pr = Math.sin((o.p + 1) * Math.PI / 4);
    for (let n = 0; n < o.n; n++) {
      const q = n / Math.max(1, o.n - 1), len = o.d * (n ? .95 + rnd() * .16 : 1.5) * (1 + q * .22), h = len * .36, vo = len * .6, top = o.f * (1.16 - q * .34 + Math.sin(q * Math.PI) * .1) * (.97 + rnd() * .06), amp = o.g * (n ? 1 - q * .62 : .9) * (.88 + rnd() * .2), open = .9 + rnd() * .16, i0 = Math.floor(at * sr), i1 = Math.min(L.length, Math.floor((at + len) * sr));
      for (let i = i0; i < i1; i++) {
        const x = (i - i0) / sr, u = clamp((x - h * .72) / vo, 0, 1), on = u > 0 && u < 1 ? Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .8) : 0, br = Math.sin(Math.PI * clamp(x / (h * 1.5), 0, 1)) * .5 + on * .1; if (!(i % 90)) jit = (rnd() - .5) * .022;
        const f = top * (.9 + .2 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - .1 * u) * (1 + jit + Math.sin(x * 38) * .008); ph += f / sr; ph -= Math.floor(ph); const gl = ph < .58 ? Math.sin(Math.PI * ph / .58) ** 2 * (ph < .4 ? 1 : 1.1) : 0, d = gl - lp; lp = gl; const src = d * 7 * on * (1700 / f / 5) + (rnd() - .5) * br * .34 * (.6 + .4 * gl);
        let y = 0; for (const k of F) { const c = 2 * k.r * Math.cos(TAU * k.f * (k === F[0] ? open : 1) / sr), z = src * (1 - k.r) * 2 + c * k.a - k.r * k.r * k.b; k.b = k.a; k.a = z; y += z * k.g; } y *= amp * Math.min(1, x * 200, (len - x) * 200); L[i] += y * pl; R[i] += y * pr;
      } at += len * (.98 + q * .12);
    }
  },
  room(C, wet) { const sr = this.RATE; C.forEach((X, c) => { const dry = X.slice(), O = new Float32Array(X.length); for (const [d, g] of [[.0297, .8], [.0371, .78], [.0411, .76], [.0437, .74]]) { const n = Math.floor((d + c * .0011) * sr), b = new Float32Array(n); let j = 0, l = 0; for (let i = 0; i < X.length; i++) { const v = b[j]; l += (v - l) * .5; b[j] = dry[i] + l * g; O[i] += v * .25; j = (j + 1) % n; } } for (let i = 0; i < X.length; i++) X[i] = dry[i] * (1 - wet * .4) + O[i] * wet; }); },
  mix(k) { // two channels of samples
    const S = [[2, .34, [[.05, 268, 4, .2, 1, 'a', 1, 0, 3]]], [4.6, .5, [[0, 330, 9, .176, 1.03, 'a', 1, -.55, 5], [.32, 262, 8, .21, .98, 'a', .95, .5, 11], [.75, 452, 11, .142, 1.1, 'e', .62, .15, 17], [1.95, 352, 8, .168, 1.02, 'a', .9, .75, 23], [2.2, 505, 9, .132, 1.13, 'i', .5, -.8, 31], [2.45, 285, 5, .23, .99, 'a', .85, -.1, 37]]], [2.2, .7, [[0, 470, 6, .13, 1.1, 'i', .8, .45, 41], [.35, 330, 4, .18, 1.02, 'a', .5, -.5, 43]]]][k], n = Math.floor(S[0] * this.RATE), C = [new Float32Array(n), new Float32Array(n)];
    for (const [t, f, c, d, m, v, g, p, s] of S[2]) this.voice(C[0], C[1], { t, f, n: c, d, m, v, g, p, s }); this.room(C, S[1]); let top = 0; for (const X of C) for (const v of X) top = Math.max(top, Math.abs(v)); for (const X of C) for (let i = 0; i < n; i++) X[i] *= .9 / top * Math.min(1, (n - i) / (this.RATE * .3)); return C;
  },
  one(k) { const a = Snd.ac, B = this.B ||= []; if (a && !B[k]) { const C = this.mix(k), b = a.createBuffer(2, C[0].length, this.RATE); C.forEach((X, i) => b.copyToChannel(X, i)); B[k] = b; } return B[k]; },
  make() { if (!Snd.ac || this.busy) return; this.busy = true; [0, 2, 1].forEach((k, i) => setTimeout(() => this.one(k), 60 + i * 260)); }, // one at a time, so the picture never stops
  play(k, v) { const a = Snd.ac; if (!a || !this.one(k)) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = this.B[k]; g.gain.value = v; s.connect(g); g.connect(Snd.out); s.start(); const it = { s, g }; this.now.push(it); s.onended = () => { this.now = this.now.filter(q => q !== it); g.disconnect(); }; },
  stop() { const a = Snd.ac; for (const { s, g } of this.now) { g.gain.setTargetAtTime(0, a.currentTime, .05); s.stop(a.currentTime + .3); } }, // cut short when you attack or put it away
};
const Fang = {
  make() { // flesh of the guard, the grip and the tail, all one piece
    if (this.G) return this.G; const A = Abyss, u = A.unit(26, 7, 12), w = A.unit(44, 6, 24), L = [];
    for (const s of [-1, 1]) L.push(A.bent([[0, s * .006, -.036], [.002, s * .028, -.035], [.001, s * .05, -.045], [-.002, s * .062, -.07], [0, s * .054, -.094], [.002, s * .038, -.094], [.003, s * .034, -.078], [.001, s * .043, -.07]], () => [0, -s * .3, -1], .0098, .0025, u)); // guard
    for (const s of [-1, 1]) L.push(A.bent([[s * .006, 0, -.034], [s * .022, .004, -.04], [s * .026, .003, -.062], [s * .016, -.001, -.084], [s * .0085, -.006, -.104], [s * .008, .001, -.122]], () => [-s, 0, 0], .0068, .001, u)); // and two that lie along the blade
    L.push(A.bent([...row(30, i => { const q = i / 29, a = 1.2 + q * TAU * 3.4; return [Math.cos(a) * .0145, Math.sin(a) * .018, lerp(-.026, .092, q)]; })], (s, p) => [p.x, p.y, 0], .0058, 0, w)); // round the grip
    L.push(A.bent([[0, -.012, .112], [.002, -.034, .118], [-.004, -.056, .108], [-.002, -.078, .114], [.006, -.096, .13], [.004, -.094, .144], [0, -.082, .14]], () => [0, 0, -1], .0072, .02, u));
    return this.G = A.join(L);
  },
  rig(g) { const O = Abyss.own(), add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.shared = true; o.castShadow = m === O.flesh; g.add(o); return o; }; add(this.make(), O.flesh); const e = add(O.ball, O.lids); e.rotation.y = -Math.PI / 2; e.position.set(0, .001, .113); e.scale.setScalar(.8); },
  /* the look: it shudders, wakes, winds itself round the arm that holds it and hauls towards a heart. The free hand pulls back until it lets go */
  LOOK: { T: 7.5, alive: 1, k: [[0, 'idle', 'fist', 'hold'], [.45, 'side1', 'fist', 'hold'], [1.35, 'side1', 'fist', 'hold'], [1.9, 'reach', 'fist', 'hold'], [5.35, 'reach', 'fist', 'hold'], [5.75, 'side2', 'fist', 'hold'], [6.9, 'side2', 'fist', 'hold'], [7.5, 'idle', 'fist', 'hold']], snd: [] },
  TUGS: [2.75, 3.45, 4.1, 4.65], E(t, a, b) { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); },
  pull(t) { let v = .05 * this.E(t, 2.3, 2.8); this.TUGS.forEach((a, i) => { v += (.085 + i * .016) * this.E(t, a, a + .13) * (1 - this.E(t, a + .2, a + .62) * .82); }); return v * (1 - this.E(t, 5.2, 5.38)); },
  scene() { // the heart and five tentacles: three from the knife, two from the other side
    if (this.p) return this.p; const m = Abyss.portalMat(`for (int i = 0; i < 4; i++) { float k = float(i), z = i == 0 ? 1. : .62 + .1 * k; vec2 e = p - vec2(0., .5) - (i == 0 ? vec2(0., .14) : i == 1 ? vec2(-.25, .02) : i == 2 ? vec2(.24, .0) : vec2(.02, -.17)); float sd = sign(e.x), x = abs(e.x) - .062 * z, op = clamp(uEye * 4. - k * .55, 0., 1.) * (1. - smoothstep(.93, .96, fract(uT * .37 + k * .29))), h = .028 * z * op * max(0., 1. - pow(x / (.045 * z), 2.)) - abs(e.y - x * .3); // eyes that watch from inside
float on = smoothstep(0., .006, h); vec3 ec = mix(vec3(1., .25, .65), vec3(1., .9, .6), smoothstep(.03, .0, length(vec2(x, e.y)))); ec *= 1. - smoothstep(.007, .003, abs(x + sd * .004 * sin(uT * 2.))) ; c = mix(c * (1. - .55 * op * smoothstep(.2 * z, .02, length(e))), ec * 1.25, on); }`); m.userData.u.uUp.value = 1;
    const p = this.p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); p.frustumCulled = false; p.renderOrder = -2; this.arms = row(5, () => Abyss.live()); for (const o of [p, ...this.arms]) { o.userData.shared = true; o.visible = false; o.castShadow = false; } return p;
  },
  hide() { if (this.p) for (const o of [this.p, ...this.arms]) o.visible = false; }, at: -1,
  on(V) { return !!V && V.kind === 'fang'; },
};
{
  Knife.R.blade.reach = { p: [.075, -.135, -.43], b: [-.2, .3, -.93], u: [.2, .93, .3] }; Knife.P = null; Knife.LOOK.fang = [Fang.LOOK];
  Knife.DRAW.fang = [{ T: 1, k: [[0, 'low', 'fist', 'hold'], [.26, 'side1', 'fist', 'hold'], [.36, 'side1', 'open', 'hold'], [.66, 'side1', 'open', 'hold'], [.75, 'side1', 'fist', 'hold'], [1, 'idle', 'fist', 'hold']], toss: [.32, .73], snd: [.74] }];
  const { build, move, frame } = Knife;
  Knife.build = function (e, inner, gun) { const r = build.apply(this, arguments), V = inner.userData.knife; if (gun.userData.fx === FX.fang) { V.kind = 'fang'; V.drawn = this.pick(this.DRAW.fang); inner.add(Fang.scene(), ...Fang.arms); Fang.hide(); Laugh.make(); } return r; };
  Knife.move = function (V, m, t, P) {
    const o = move.apply(this, arguments); if (!m.alive) return o; const E = Fang.E, wake = E(t, .75, 1.2) * (1 - E(t, 5.2, 5.5)), a = Math.sin(t * 41) * .5 + Math.sin(t * 67) * .5, T = Fang.pull(t), back = E(t, 5.2, 5.32) * (1 - E(t, 5.4, 5.8));
    o.r.p.add(new THREE.Vector3(-T * .22 + a * .0035 * wake, T * .12 + Math.sin(t * 53) * .003 * wake + back * .03, -T + back * .07)); o.r.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 7.3) * .09 * wake + a * .018 * wake - T * .5, Math.sin(t * 5.1) * .1 * wake, Math.sin(t * 6.1) * .12 * wake))); return o; // it squirms in the fist
  };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), sv = new THREE.Vector3();
  Knife.frame = function (e) {
    frame.apply(this, arguments); const inner = Game.vmIn, V = inner.userData.knife; if (!Fang.on(V)) return; const t = Game.t - Inspect.t0, busy = t >= 0 && t < Fang.LOOK.T && Game.t - (e.swing === undefined ? -9 : e.swing) > .8, was = Fang.at; Fang.at = busy ? t : -1;
    if (!busy) { if (was >= 0) { Fang.hide(); if (was < Fang.LOOK.T - .1) Laugh.stop(); } return; }
    const E = Fang.E, p = Fang.p, u = p.material.userData.u, T = Fang.pull(t), w = clamp(Game.vc.aspect / 1.78, .36, 1.12), open = E(t, 1.95, 2.5) * (1 - E(t, 5.3, 5.62)), near = E(t, 2.5, 4.9); if (was < 0) Laugh.make();
    p.visible = open > .01; u.uO.value = open * (1 + Math.sin(t * 9) * .012 + T * .25); u.uF.value = Math.exp(-Math.abs(t - 2.15) * 5) + Math.exp(-Math.abs(t - 5.36) * 7) * 1.3 + T * 1.2; u.uEye.value = E(t, 2.7, 3.7); p.position.set(-.04 * w, .05, -1.45 + near * .22 + T * .5); p.scale.setScalar(1.75 + near * .3);
    // the arm that holds it: from the wrist (A) towards the elbow
    const arm = V.arm.R, A = v1, D = v2; if (arm) { D.copy(up).applyQuaternion(arm.quaternion); A.copy(arm.position); V.gun.updateWorldMatrix(true, false); inner.updateWorldMatrix(true, false); const at = (x, y, z) => inner.worldToLocal(V.gun.localToWorld(B.set(x, y, z))), R = .043 * Math.max(arm.scale.x, .9), sq = T * .02;
      Fang.arms.forEach((o, i) => { const U = o.userData.u, own = i < 3, L = own ? E(t, 1.2 + i * .22, 2.35 + i * .25) * (1 - E(t, 5.2, 5.5 + i * .04)) : E(t, 2.45 + i * .1, 3.1 + i * .1) * (1 - E(t, 5.2, 5.42)); U.uL.value = L; U.uW.value = own ? [.0115, .0105, .0095][i] : .02; o.visible = L > .01; if (!o.visible) return;
        const from = own ? at(0, [.02, -.02, -.012][i], [-.035, -.035, .112][i]).clone() : sv.set((i === 3 ? -.34 : .3) * w, i === 3 ? -.14 : -.2, 0).add(p.position), a0 = own ? [.03, .075, .13][i] : i === 3 ? .02 : .1, a1 = own ? [.21, .27, .31][i] : a0 + .075; Abyss.coil(o, from, A.clone().addScaledVector(D, a0), v3.copy(A).addScaledVector(D, a1).clone(), R + (own ? .004 : .012) - sq * .2, own ? 2.6 : 1.6, i % 2 ? -1 : 1, t, i * 2, own ? .035 : .12); }); }
    // the other hand takes hold of the forearm and hauls back
    const l = V.L, la = V.arm.L; if (l && l.root.visible && arm) { const g = E(t, 2.85, 3.3) * (1 - E(t, 5.45, 5.85)); if (g > 0) { const to = sv.copy(A).addScaledVector(D, .12).add(v3.set(-.075, -.012, .015)), q = Fang.lq ||= Knife.face({ f: [.72, .3, -.62], u: [-.62, .66, -.3] }); l.root.position.lerp(to, g); l.root.quaternion.slerp(q, g); this.shape(l, 'open', 'fist', g * .72); if (la) { const a = v3.set(0, 0, .03).applyQuaternion(l.root.quaternion).add(l.root.position); la.position.copy(a); la.quaternion.setFromUnitVectors(up, sv.set(-(.36 * w + .02) + a.x * .2, -.46, .06).sub(a).normalize()); } } }
    const hit = a => was < a && t >= a; if (hit(.75)) { Snd.tone(null, .16, .8, 48, 66, 'sawtooth'); Snd.noise(null, .1, .4, 380, 2, 'bandpass', 760); } if (hit(1.2)) { Snd.noise(null, .16, .4, 520, 2.4, 'bandpass', 260); Laugh.play(0, .5); } if (hit(1.75)) Snd.noise(null, .15, .3, 640, 2.4, 'bandpass', 300); if (hit(2)) { Snd.tone(null, .2, 1, 58, 118); [146.8, 220, 277.2].forEach((f, i) => Snd.tone(null, .05, 1.6, f, f * 1.004, 'triangle', i * .06)); } if (hit(2.5)) Laugh.play(1, .8);
    Fang.TUGS.forEach((a, i) => { if (hit(a)) { Snd.tone(null, .2 + i * .03, .3, 120, 48); Snd.noise(null, .15, .25, 700, 1.8, 'bandpass', 240); } }); if (hit(5.2)) { Snd.noise(null, .28, .16, 900, 1.4, 'bandpass', 200); Snd.tone(null, .26, .4, 160, 40); } if (hit(5.4)) { [659, 494, 370].forEach((f, i) => Snd.tone(null, .07, .7, f, f * .98, 'triangle', i * .06)); } if (hit(6.05)) Laugh.play(2, .38);
  };
  FX.fang.rig = g => Fang.rig(g); { const has = Abyss.has; Abyss.has = function (by, wid) { return wid === 'shiv' ? !!(by && by.cfg && by.cfg.guns && by.cfg.guns.shiv && by.cfg.guns.shiv.fx === 'fang') : has.call(this, by, wid); }; }
  // the blade: waves that shrink towards the point. The channel follows the same line
  const N = 26, mid = q => Math.sin(q * 15.5) * .0072 * (1 - q * .55), wid = q => .0235 * Math.pow(1 - q, .62) * (1 - .12 * Math.sin(q * 9)), side = (s, k, a, b) => row(N, i => { const q = lerp(a, b, i / (N - 1)); return [-.046 - q * .262, mid(q) + s * wid(q) * (typeof k === 'function' ? k(q) : k)]; }), leaf = (k, a, b) => [...side(1, k, a, b), ...side(-1, k, a, b).reverse()];
  const hrt = (z, y, r, w, c, x = 0) => oP(w, row(22, i => { const t = i / 22 * TAU; return [z + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 * r, y + 16 * Math.sin(t) ** 3 / 16 * r]; }), c, x, .0008);
  const disc = (z, y, r, w, c, n = 16, b = .0015) => oP(w, row(n, i => [z + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]), c, 0, b);
  FX.fang.parts = [oP(.0105, leaf(1, 0, .995), 'c', 0, .0036), oP(.0118, leaf(q => .44 * Math.sqrt(clamp(Math.min((q - .13) / .1, (.9 - q) / .25), .02, 1)), .131, .899), 'v', 0, .0006),
    oP(.036, [[-.052, -.012], [-.058, 0], [-.052, .012], [-.034, .017], [-.028, .012], [-.028, -.012], [-.034, -.017]], 's', 0, .004), hrt(-.066, 0, .0145, .0145, 's'), hrt(-.066, 0, .0102, .0172, 'v'),
    oP(.025, [[.096, -.014], [.096, .014], [.05, .0165], [-.03, .013], [-.03, -.013], [.05, -.0165]], 'k', 0, .006), disc(.096, .0, .0175, .024, 's'), ...[-1, 1].flatMap(s => [oP(.007, [[.092, s * .012], [.108, s * .0235], [.126, s * .0195], [.131, s * .0085], [.122, s * .0155], [.108, s * .0175], [.096, s * .008]], 's', 0, .0015)])];
  extra('fang', { embers: ['#ff4fae', '#8a4be0', '#7df0ff'], C: { ...FX.fang.C } });
}
PRIZES.splice(PRIZES.findIndex(p => p.id === 'abyss') + 1, 0, { id: 'fang', n: 'Siren\'s Fang', r: 'Mythic', o: 1, k: 'gun', wait: 1, d: 'Nerezza\'s waved dagger for your knife slot, with a living tentacle guard and an eye in the pommel. Inspect it and it comes alive: it winds round your arm and tries to pull you through a heart while women laugh. Its kills drag your enemy through a heart to another world' });
