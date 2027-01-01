/* What you see of yourself: hands on the weapon, and your body when you look down.
   Hands are thin pieces placed around the grip, never through it. Each arm runs from the wrist to a point off screen. */
const FP = {
  ghost: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), // unseen, but still casts a shadow
  // where the left hand holds each long gun: [z, half width, underside height, gap from hand centre to wrist, sideways reach of the arm]
  fore: { ak: [-.36, .029, 0, .003, -.4], stg: [-.4, .025, .024, .003, -.4], kite: [-.36, .03, .012, .003, -.4], long: [-.32, .027, -.001, .003, -.4], breach: [-.35, .031, -.02, .003, -.4], hog: [-.43, .027, -.001, .003, -.4], wasp: [-.226, .031, -.003, .003, -.55], ppsh: [-.36, .023, .012, .003, -.4] },
  wrist: { p9: [.003, .004], mag44: [.003, .016], shiv: [.023], frag: [.004], flash: [.011], smoke: [.013], bomb: [.008, .01] }, // gap from hand centre to wrist, right and left
  join(p, d, t) { const D = new THREE.Vector3(...d).normalize(); return { at: [p[0] + D.x * t, p[1] + D.y * t, p[2] + D.z * t], to: [p[0] + D.x * 2, p[1] + D.y * 2, p[2] + D.z * 2] }; },
  box(L, x0, x1, y0, y1, z0, z1, c) { L.push(Bx(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c, 0, 0, 0, .0045)); },
  hands(id, c) { // returns right and left hand pieces in weapon space, with the wrist point of each arm and where it heads
    const R = [], L = [], b = (...a) => this.box(R, ...a, c), l = (...a) => this.box(L, ...a, c), out = { R, L }, d = shade(c, .82), gun = this.fore[id], W = this.wrist[id], pist = id === 'p9' || id === 'mag44';
    if (gun || pist) {
      const F = id === 'p9' ? [-.022, .2] : id === 'breach' ? [-.006, .3] : [-.004, .27], B = id === 'p9' ? .05 : id === 'breach' ? .092 : .062, w = .023;
      for (let i = 0; i < 3; i++) { const y = -.048 - i * .0235, f = F[0] + (-.03 - y) * F[1] - .004, k = Math.min(B + (-y) * .24, .1); this.box(R, -w - .017, w + .017, y - .0105, y + .0105, f - .017, f, i % 2 ? d : c); this.box(R, -w - .017, -w, y - .0105, y + .0105, f - .002, f + .036, i % 2 ? d : c); b(w, w + .017, y - .0105, y + .0105, f - .002, k + .004); }
      const k = B + .03; b(-.014, w + .017, -.107, -.038, k + .002, k + .022); b(w + .002, w + .016, -.036, -.0205, -.05, .05); // palm heel, trigger finger
      out.r = pist ? this.join([.012, -.075, k + .014], [.42, -.5, .5], W[0]) : { at: [.026, -.108, k + .058], to: [.22, -.56, .52] };
      if (pist) { for (let i = 0; i < 3; i++) { const y = -.05 - i * .0235, f = F[0] + (-.03 - y) * F[1] - .023; this.box(L, -w - .036, w + .012, y - .0105, y + .0105, f - .017, f, i % 2 ? d : c); l(-w - .036, -w - .019, y - .0105, y + .0105, f - .002, f + .07); } out.l = this.join([-w - .028, -.078, .036], [-.6, -.5, .4], W[1]); }
    } else if (id === 'shiv') { for (let i = 0; i < 4; i++) { const z = -.018 + i * .0225, q = i % 2 ? d : c; this.box(R, .0185, .035, -.024, .027, z - .01, z + .01, q); this.box(R, -.035, .035, -.041, -.0245, z - .01, z + .01, q); this.box(R, -.035, -.0185, -.026, .02, z - .01, z + .01, q); } b(-.012, .035, .0275, .043, -.02, .062); out.r = this.join([.02, -.02, .03], [.42, -.55, .5], W[0]); }
    else if (id !== 'bomb') { for (let i = 0; i < 3; i++) { const y = -.03 + i * .026, q = i % 2 ? d : c; this.box(R, .0505, .067, y - .0115, y + .0115, -.03, .06, q); this.box(R, -.02, .067, y - .0115, y + .0115, -.069, -.052, q); } b(-.03, .067, -.045, .035, .056, .074); out.r = this.join([.03, -.01, .045], [.42, -.5, .5], W[0]); }
    else for (const s of [-1, 1]) { const T = s > 0 ? R : L, X = (a, e) => s > 0 ? [a, e] : [-e, -a]; for (let i = 0; i < 4; i++) this.box(T, ...X(.174, .192), .012, .09, -.05 + i * .026, -.028 + i * .026, i % 2 ? d : c); this.box(T, ...X(.1, .192), -.02, -.003, -.05, .05, c); out[s > 0 ? 'r' : 'l'] = this.join([s * .183, .02, .02], [s * .4, -.5, .5], W[s > 0 ? 0 : 1]); }
    if (gun) { const [z, w, u, t, sx] = gun; for (let i = 0; i < 4; i++) { const a = z - .042 + i * .0215, q = i % 2 ? d : c; this.box(L, w + .002, w + .018, u - .014, u + .043, a - .01, a + .01, q); this.box(L, -w - .018, w + .018, u - .0195, u - .003, a - .01, a + .01, q); } l(-w - .034, -w - .002, u - .03, u + .022, z - .044, z + .046); l(-w - .03, w + .004, u - .04, u - .0205, z - .04, z + .044); l(-w - .021, -w - .002, u + .023, u + .041, z - .06, z + .03); /* palm, heel, thumb */ out.l = this.join([-w - .02, u - .016, z + .002], [sx, -.5, .34], t); }
    return out;
  },
  build(e, inner) {
    const left = new THREE.Group(), right = new THREE.Group(); inner.add(left, right); inner.userData.left = left; inner.userData.right = right; // the left hand and arm move as one when reloading
    const id = e.held, cfg = e.cfg; Hands.nail = cfg.shirt === 'beach' ? cfg.shirtC : null; const H = this.hands(id, cfg.gloves === 'none' ? cfg.skin : cfg.gloves, cfg.gloves !== 'none');
    for (const [s, P] of [['r', e.av.parts.armR], ['l', e.av.parts.armL]]) {
      const w = H[s], L = H[s.toUpperCase()]; if (!w || !P.children[0].visible) { for (const q of L) q.dispose(); continue; }
      const m = new THREE.Mesh(L[0].name === 'done' ? L[0] : crisp(mergeGeo(L)), VC); m.userData.fp = 'hand' + s; (s === 'l' ? left : right).add(m); if (s === 'l') { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; left.userData.c = [(b.min.x + b.max.x) / 2, b.min.y + .02, (b.min.z + b.max.z) / 2]; if (H.cl) left.userData.c = H.cl; }
      const g = new THREE.Group(), A = new THREE.Vector3(...w.at), D = new THREE.Vector3(...w.to).sub(A).normalize(), SL = e.av.sleeve('arm' + s.toUpperCase()), real = SL[0].userData.real, k = real || .4 * .235 / e.av.D.aw * (e.av.D.aw < .2 ? .92 : 1), len = real ? real * (s === 'l' ? 1.2 : 1) : s === 'l' ? .95 : .62; // arm: hand end at A, running along D
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); if (real) A.addScaledVector(D, .045); /* cuffs clear the grip */ g.scale.set(k, len, k); g.position.copy(A).addScaledVector(D, .63 * len); for (const q of SL) { const n = q.clone(); n.castShadow = false; if (q === SL[0]) n.userData = { fp: 'arm' + s }; n.material = q.material; g.add(n); } (s === 'l' ? left : right).add(g); (inner.userData.arms ||= []).push({ g, A, D, len, s });
    }
  },
  /* own body: arms and head are drawn as ghosts, the rest steps back so the eyes sit in front of the chest */
  body(e, on) {
    const a = e.av, seen = new Set(); if (on) { seen.add(a.parts.torso); seen.add(a.parts.legR); seen.add(a.parts.legL); }
    a.root.traverse(o => { if (!o.isMesh) return; if (!o.userData.mat0 && o.material !== this.ghost) o.userData.mat0 = o.material; let own = false; for (let p = o.parent; p && p !== a.root; p = p.parent) if (seen.has(p)) own = true; if (on && own && o.parent === a.parts.torso && !a.flesh.has(o)) own = this.clear(o); if (o.userData.neck) own = false; /* it would stand right in front of your eyes */ o.material = on && !own ? this.ghost : o.userData.mat0 || o.material; });
    const c = e.cfg; if (on) a.root.scale.set(Math.min(1, c.build), Math.min(1, c.height), Math.min(1, c.build)); else a.root.scale.set(c.build, c.height, c.build);
  },
  clear(o) { if (o.userData.clear === undefined) { const g = o.geometry; g.computeBoundingBox(); const b = g.boundingBox; o.userData.clear = b.max.y < .72 && !(b.min.z < -.42 && b.max.y > .3); } return o.userData.clear; }, // built shapes near the eyes stay out of view
  gap: .25,
  back(e, dt) { // how far the body sits behind the eyes: far enough to see your legs, less when a wall is right behind you
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw); let room = .7; for (const y of [.5, 1.1]) for (const o of [-.26, 0, .26]) room = Math.min(room, rayWorld(e.pos.x + c * o, e.pos.y + y, e.pos.z - s * o, s, 0, c, .7)); const k = clamp(room - .27, .06, .25 + .3 * (e.cr || 0));
    return this.gap = k < this.gap ? k : lerp(this.gap, k, Math.min(1, dt * 6)); },
};
