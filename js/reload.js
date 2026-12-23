/* Reloading you can see. The magazine is a separate piece of each gun, and the left hand carries it.
   Everything is worked out from how far through the reload you are (0 to 1), so it always matches the real timing. */
const MAGCUT = { p9: [1, -.105], wasp: [-.1, -.02], kite: [-.1, -.02], ak: [-.1, .006], hog: [-.06, -.02], long: [-.08, .005] };
const magPart = (id, p) => { // which model pieces come off with the magazine
  if (id === 'mag44') return p.t === 'z' && (p.r0 === .037 || p.z0 === -.068); if (id === 'breach') return p.t === 'p' && (p.w === .058 || p.w === .0605); /* the pump */ if (id === 'hog' && p.t === 'z' && p.r0 === .008) return true;
  const m = MAGCUT[id]; if (!m || p.t !== 'p') return false; const z = p.pts.map(q => q[0]), y = p.pts.map(q => q[1]); return Math.max(...z) <= m[0] && Math.max(...y) <= m[1] && Math.min(...z) > -.3;
};
const BRASS = '#d0a040', magExtra = id => { // the part of a magazine normally hidden inside the gun, with the top rounds showing
  const P = (w, pts, c) => ({ t: 'p', w, pts, c, x: 0, b: .002 }), Z = (r, z0, z1, y, c, x = 0) => ({ t: 'z', r0: r, r1: r, z0, z1, y, c, x }), rounds = (y, z0, z1, n = 2) => row(n, i => [Z(.0055, z1 - .03, z1, y - i * .009, 'b', i % 2 ? .004 : -.004), Z(.004, z0, z1 - .03, y - i * .009, 'k:1.6', i % 2 ? .004 : -.004)]).flat();
  return { p9: [P(.026, [[.034, -.004], [-.006, -.004], [.01, -.111], [.056, -.111]], 'k:1.5'), ...rounds(.001, -.002, .03, 1)], wasp: [P(.026, [[-.104, .012], [-.156, .012], [-.158, -.032], [-.104, -.032]], 'k:1.35'), ...rounds(.016, -.154, -.108, 1)], kite: [P(.027, [[-.102, .012], [-.174, .012], [-.176, -.03], [-.102, -.032]], 'k:1.4'), ...rounds(.017, -.172, -.104, 1)], ak: [P(.028, [[-.11, .018], [-.188, .018], [-.19, .002], [-.11, .0]], 'k:1.25'), ...rounds(.022, -.186, -.112, 1)], long: [P(.028, [[-.09, .014], [-.176, .014], [-.178, .0], [-.09, .0]], 'k:1.3'), ...rounds(.019, -.174, -.092, 1)] }[id] || [];
};
const Reload = {
  // where the hand takes hold: bottom of the magazine, as [y, z]
  at: { p9: [-.118, .034], wasp: [-.216, -.148], kite: [-.189, -.168], ak: [-.2, -.236], hog: [-.155, -.15], long: [-.074, -.136], mag44: [.01, -.03], breach: [-.012, -.12] },
  props: {},
  prop(k) { // loose shells and the revolver's quick loader
    if (this.props[k]) return this.props[k]; const L = k === 'shell' ? [tint(place(new THREE.CylinderGeometry(.0095, .0095, .042, 12), 0, 0, 0).rotateX(Math.PI / 2), '#b3201c'), tint(new THREE.CylinderGeometry(.0102, .0102, .014, 12).rotateX(Math.PI / 2).translate(0, 0, .026), BRASS)] : row(6, i => { const a = i * Math.PI / 3 + .5; return tint(new THREE.CylinderGeometry(.0078, .0078, .04, 10).rotateX(Math.PI / 2).translate(Math.sin(a) * .023, Math.cos(a) * .023, 0), BRASS); });
    if (k === 'loader') L.push(tint(new THREE.CylinderGeometry(.034, .034, .012, 16).rotateX(Math.PI / 2).translate(0, 0, .024), '#26282c'), tint(new THREE.CylinderGeometry(.009, .009, .03, 10).rotateX(Math.PI / 2).translate(0, 0, .04), '#9a9ea3')); return this.props[k] = mergeGeo(L);
  },
  p(e, t) { return e.reload ? clamp((t - e.rl0) / G[e.cur].rel, 0, 1) : -1; },
  pose(id, p, n = 1) { // m: magazine shift, h: hand shift from the magazine's own place (or null when back on the gun), k: how far the hand has left the gun
    const s = (a, b) => { const q = clamp((p - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); }, o = { m: [0, 0, 0], h: [0, 0, 0], k: s(.02, .13) * (1 - s(.86, .98)), up: s(0, .12) * (1 - s(.88, 1)), show: true, bump: 0, roll: 0, prop: null };
    if (id === 'mag44') { const out = s(.08, .18) * (1 - s(.8, .88)), fall = s(.24, .42), ld = s(.42, .62), off = s(.7, .8); o.m = [-.075 * out, -.02 * out, 0]; o.spin = out * 1.2 + p * 2; o.shells = p > .2 && p < .5 ? [-.075, -.02 - fall * .5, .03 + s(.2, .27) * .06, fall * 2.5] : null; o.h = [-.075 * out, (1 - ld) * -.3 - off * .04, .11 + (1 - ld) * .08 + off * .05]; o.prop = p > .4 && p < .7 ? 'loader' : null; o.bump = _b(p - .62, .03) * .012 + _b(p - .85, .025) * .02; return o; }
    if (id === 'breach') { const q = clamp((p - .1) / .68, 0, .9999) * n, i = Math.floor(q), f = q - i, live = p > .1 && p < .78, r = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }; o.h = live ? [0, -.2 * (1 - r(f / .55)) * (f < .75 ? 1 : 0) - r((f - .72) / .28) * .2, .07 * (1 - r(f / .55)) - .05 * r((f - .5) / .22)] : [0, -.2 * (1 - s(.78, .82)), 0]; o.prop = live && f < .74 ? 'shell' : null; o.k = s(.02, .1) * (1 - s(.78, .84)); const pump = s(.86, .9) * (1 - s(.92, .96)); o.m = [0, 0, pump * .085]; o.pump = pump; o.bump = live ? _b(f - .7, .09) * .008 : 0; o.shell = i; return o; }
    const down = s(.15, .3), up = s(.42, .6), home = s(.63, .67), y = p < .36 ? -.42 * down : -.42 * (1 - up) - .035 * up * (1 - home), z = id === 'ak' ? -.1 : id === 'p9' ? .05 : -.04, a = p < .36 ? down : 1 - up;
    o.m = [-.05 * a, y, z * a]; o.tilt = a * (id === 'ak' ? .5 : .15); o.h = p < .72 ? o.m : [0, 0, 0]; o.bump = _b(p - .665, .022) * .022 + _b(p - .15, .025) * .008; const bolt = s(.74, .8) * (1 - s(.82, .86)); o.rack = bolt; if (p > .68) o.h = [-.03 * s(.68, .74), (id === 'p9' ? .17 : .1) * s(.68, .74), (id === 'p9' ? 0 : .06) + bolt * .05]; return o;
  },
  beats: { mag44: [[.12, 1500], [.24, 900], [.62, 1200], [.85, 1900]], breach: [[.88, 900], [.94, 1300]], '': [[.15, 1100], [.36, 500], [.66, 800], [.78, 1500], [.85, 2000]] },
  view(e, g, inner, dt) { // your own gun, hand and magazine
    const id = e.cur, p = this.p(e, Game.t), on = p >= 0 && e.held === id && G[id].mag, L = inner.userData.left, M = g.userData.mag; let o = null;
    if (on) {
      const w = Game.gun(e), G1 = G[id]; if (this.rl !== e.rl0) { this.rl = e.rl0; this.last = 0; this.n = w ? clamp(Math.min(G1.mag - w.mag, w.res), 1, 7) : 1; this.sh = -1; } o = this.pose(id, p, this.n);
      for (const [at, f] of this.beats[id] || this.beats['']) if (this.last < at && p >= at) { Snd.click(f, .2); Snd.noise(null, .1, .05, f * 1.6, 2, 'bandpass'); } if (o.shell !== undefined && o.prop === null && this.sh !== o.shell && p < .78 && p > .1) { this.sh = o.shell; Snd.click(1300, .2); } this.last = p;
      if (w && L) L.userData.hidden = false;
    } else if (id === 'breach' && e.next > Game.t && e.spray > 0) { const q = 1 - (e.next - Game.t) / G.breach.rate, s = clamp(q < .6 ? (q - .3) / .22 : 1 - (q - .62) / .22, 0, 1); o = { m: [0, 0, .085 * s], pump: s, k: 0, up: 0, bump: 0, h: [0, 0, 0] }; }
    if (M) { M.position.set(...(o ? o.m : [0, 0, 0])); M.rotation.set(o && o.tilt ? -o.tilt * .6 : 0, 0, 0); if (id === 'mag44') { M.rotation.set(0, 0, 0); } }
    if (L) { L.position.set(0, 0, 0); if (o && L.userData.c) { const c = L.userData.c, a = this.at[id], k = o.k, T = [o.h[0] - c[0], a[0] + o.h[1] - c[1], a[1] + o.h[2] - c[2]]; L.position.set(T[0] * k, T[1] * k, T[2] * k + (o.pump || 0) * .085 * (1 - k)); } }
    for (const k of ['loader', 'shell']) { const P = inner.userData[k]; const need = o && o.prop === k; if (need && !P) { const m = inner.userData[k] = new THREE.Mesh(this.prop(k), VC); inner.add(m); } const m = inner.userData[k]; if (m) { m.visible = !!need; if (need) { const a = this.at[id]; k === 'loader' ? m.position.set(o.h[0], .046 + o.h[1], a[1] + o.h[2] - .04) : m.position.set(0, a[0] + o.h[1] + .02, a[1] + o.h[2]); } } }
    if (id === 'mag44') { let m = inner.userData.cases; const s = o && o.shells; if (s && !m) { m = inner.userData.cases = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5, c = new THREE.Mesh(this.case ||= mergeGeo([tint(new THREE.CylinderGeometry(.0078, .0078, .034, 10).rotateX(Math.PI / 2), BRASS)]), VC); c.position.set(Math.sin(a) * .023, Math.cos(a) * .023, 0); c.userData = { x: Math.sin(a), y: Math.cos(a), r: (i * 7 % 5 - 2) }; m.add(c); } inner.add(m); } if (m) { m.visible = !!s; if (s) { m.position.set(s[0], .046 + s[1], s[2]); for (const c of m.children) { c.position.x = c.userData.x * (.023 + s[3] * .012); c.position.y = c.userData.y * (.023 + s[3] * .016); c.rotation.x = s[3] * c.userData.r; } } } }
    return o;
  },
  third(e) { // everyone else: the magazine comes out and the left arm goes with it
    const g = e.av.hand.children[0], M = g && g.userData.mag, p = this.p(e, Game.t), A = e.av.parts.armL; if (!M) return; if (p < 0) { if (M.position.y || M.position.x) { M.position.set(0, 0, 0); M.rotation.x = 0; M.visible = true; } return; } const o = this.pose(e.cur, p, 5); M.position.set(...o.m); M.visible = o.m[1] > -.34; const J = e.av.joints, U = e.av.upper, at = this.at[e.cur]; if (!at || !o.k) return; U.updateWorldMatrix(true, true); // the left hand travels to the magazine and back
    const wrist = U.worldToLocal(J.palmL.getWorldPosition(new THREE.Vector3())), mag = U.worldToLocal(g.localToWorld(new THREE.Vector3(o.h[0], at[0] + o.h[1], at[1] + o.h[2]))); mag.x -= .05; mag.y -= .05; mag.z += .05;
    const f = reachTo(A, J.foreL, wrist.lerp(mag, o.k), new THREE.Vector3(-.7, -1, .2)).clone().invert(); J.palmL.quaternion.slerp(f.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(2.2 + clamp(e.pitch, -1, 1), 0, -.35))), o.k);
  },
};
