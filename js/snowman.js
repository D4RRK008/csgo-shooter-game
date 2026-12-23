/* Silent Night Rook 74: its kill effect. Whoever it kills freezes into a snowman, stands for a moment and melts into a puddle.
   Only for show: snowmen block neither shots nor movement, and are the same for everyone in an online match. */
const Frosty = {
  list: [], HOLD: 1.75, MELT: 2.5, DRY: 1.6,
  on(by, wid, e) { // was this kill made with that rifle?
    if (wid !== 'ak' || by === e) return false; const w = by.w[1], k = w && w.id === 'ak' && w.sk || { s: (by.cfg.guns || {}).ak }; return fxOf('ak', k.s) === FX.silent;
  },
  make() { // shapes shared by every snowman; each has its own melted form to slump into
    if (this.G) return this.G; const V = (x, y, z) => new THREE.Vector3(x, y, z);
    this.snow = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#23303f' });
    this.wet = new THREE.MeshPhongMaterial({ color: '#a9d3e6', specular: '#ffffff', shininess: 120, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    const ball = (r, n) => { // sits on y = 0
      const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, m = new Float32Array(p.count * 3), c = new Float32Array(p.count * 3), v = V(), q = new THREE.Color(), a0 = new THREE.Color('#ffffff'), a1 = new THREE.Color('#b9d3ea');
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); const b = Math.sin(v.x * 23 + n) * Math.sin(v.y * 19 + n * 2) * Math.sin(v.z * 21 - n); v.multiplyScalar(1 + b * .06); const h = clamp((v.y / r + 1) / 2, 0, 1), y = v.y * .94 + r * .92, a = Math.atan2(v.z, v.x); p.setXYZ(i, v.x, y, v.z);
        const w = 1 + (1 - h) ** 2 * (.25 + .4 * (.5 + .5 * Math.sin(a * 5 + n * 2))) - h * .14, d = 1 - h * .2 * (.5 + .5 * Math.sin(a * 6 - n)); m.set([v.x * w, y * d, v.z * w], i * 3); q.lerpColors(a1, a0, clamp(h * 1.5, 0, 1)); c.set([q.r, q.g, q.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.morphAttributes.position = [new THREE.BufferAttribute(m, 3)]; return g;
    };
    const K = '#1d1a1c', scarf = c => mergeGeo([Cy(.205, .235, .085, 0, .02, 0, c, 0, 0, 0, 11), Bx(.1, .24, .045, .11, -.1, -.2, c, -.16, 0, .14, .012), Bx(.1, .035, .05, .125, -.17, -.212, '#f6efe0', -.16, 0, .14, .008)]);
    const twig = s => mergeGeo([Cy(.011, .019, .4, s * .19, .07, 0, '#5a3a24', 0, 0, -s * 1.2, 5), Cy(.007, .01, .13, s * .33, .17, 0, '#5a3a24', 0, 0, -s * .5, 5), Cy(.007, .01, .12, s * .37, .1, -.04, '#5a3a24', .6, 0, -s * 1.5, 5)]);
    const coal = n => mergeGeo(n.map(([x, y, z, r]) => tint(place(new THREE.IcosahedronGeometry(r, 0), x, y, z), K)));
    return this.G = {
      balls: [ball(.36, 1), ball(.275, 2.3), ball(.205, 4.1)], scarf: { atk: scarf(SIDE.atk.c), def: scarf(SIDE.def.c) },
      hat: mergeGeo([Cy(.235, .235, .028, 0, .014, 0, K, 0, 0, 0, 12), Cy(.15, .16, .23, 0, .14, 0, K, 0, 0, 0, 12), Cy(.166, .168, .05, 0, .055, 0, '#c5202c', 0, 0, 0, 12), Bx(.075, .035, .02, .05, .06, -.16, '#2f7d3c', 0, .3, .4, .008), Bx(.075, .035, .02, -.03, .06, -.166, '#2f7d3c', 0, -.2, -.4, .008), tint(place(new THREE.IcosahedronGeometry(.02, 0), .01, .058, -.175), '#ff4a50')]),
      nose: mergeGeo([Cy(.004, .032, .2, 0, 0, -.09, '#f07f2a', -Math.PI / 2, 0, 0, 7)]), armL: twig(-1), armR: twig(1), eyes: coal([[-.072, 0, 0, .026], [.072, 0, 0, .026], ...[-2, -1, 0, 1, 2].map(i => [i * .034, -.125 + i * i * .009, .004 + i * i * .003, .013])]), pips: coal([[0, .09, .012, .026], [0, 0, 0, .026], [0, -.09, .012, .026]]),
    };
  },
  start(e) {
    const G = this.make(), g = new THREE.Group(), M = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    g.position.copy(e.pos); g.rotation.y = e.yaw; g.scale.setScalar(1.1); const balls = G.balls.map(b => M(b, this.snow));
    // the loose bits: [shape, ball it is stuck to, height on that ball, distance forward, how far into the melt it lets go, resting height, resting tilt]
    const bits = [[G.hat, 2, .345, .03, .9, .01, .16], [G.nose, 2, .2, -.185, .42, .035, .2], [G.eyes, 2, .235, -.183, .62, .02, 1.35], [G.pips, 1, .27, -.272, .5, .02, 1.4], [G.armL, 1, .3, 0, .33, .03, 0], [G.armR, 1, .3, 0, .46, .03, 0], [G.scarf[e.team] || G.scarf.def, 1, .475, 0, .97, .03, 0]].map(([geo, on, y, z, let_, low, tilt], i) => ({ m: M(geo, VC), i, on, y, z, let: let_, low, tilt, v: 0, off: 0 }));
    const s = { g, balls, bits, t: 0, e, drip: 0, pool: null }; this.list.push(s); if (this.list.length > 10) this.end(this.list.shift()); Game.scene.add(g); this.pose(s, 0);
    const p = e.pos; for (let i = 0; i < 46; i++) { const a = rand(TAU), r = rand(.2, .5), k = rand(.4, 2.2); Game.cube(p.x + Math.cos(a) * r, p.y + rand(.1, 1.7), p.z + Math.sin(a) * r, Math.cos(a) * k, rand(.6, 3), Math.sin(a) * k, rand(.02, .06), pick(['#ffffff', '#e4f1ff', '#bfe2ff']), rand(.5, 1.2)); }
    for (let i = 0; i < 5; i++) Game.sprite(Game.smT, p.x + rand(-.3, .3), p.y + rand(.3, 1.5), p.z + rand(-.3, .3), .7, rand(.35, .6), { grow: 1.5, a: .5 });
    Snd.noise(p, .7, .3, 4200, 1.2, 'highpass'); Snd.noise(p, .5, .16, 900, 2, 'bandpass', 300); [1568, 2093, 2637].forEach((f, i) => Snd.tone(p, .16, .4, f, f, 'triangle', .05 + i * .07));
  },
  puddle(s) { // follows the floor: it stops at walls and at the edge of whatever they stood on
    const P = s.g.position, n = 22, g = new THREE.BufferGeometry(), v = [0, 0, 0], ix = [], q = rand(9); for (let i = 0; i < n; i++) { const a = i / n * TAU, far = .62 + .13 * Math.sin(a * 3 + q) + .07 * Math.sin(a * 5 - q * 2); let r = .08; while (r < far && Math.abs(groundAt(P.x + Math.cos(a) * (r + .08), P.z + Math.sin(a) * (r + .08), P.y + .1) - P.y) < .05) r += .06; v.push(Math.cos(a) * Math.min(r, far), 0, Math.sin(a) * Math.min(r, far)); ix.push(0, 1 + (i + 1) % n, 1 + i); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); s.pool = new THREE.Mesh(g, this.wet.clone()); s.pool.position.set(P.x, P.y + .02, P.z); s.pool.receiveShadow = true; Game.scene.add(s.pool);
  },
  pose(s, dt) {
    const t = s.t, S = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, pop = a => { const x = clamp((t - a) / .24, 0, 1) - 1; return Math.max(.001, 1 + 2.7 * x * x * x + 1.7 * x * x); }, u = clamp((t - this.HOLD) / this.MELT, 0, 1), dry = S((t - this.HOLD - this.MELT) / this.DRY), P = s.g.position;
    let y = 0; const top = [], wide = []; [[.02, .98, 1.3], [.12, .95, .95], [.22, .8, .75]].forEach(([a, low, w], i) => { const b = s.balls[i], k = pop(a), m = S(u * 1.08 - i * .03), h = k * (1 - low * m) * (1 - dry * .99), x = k * lerp(1, w, m) * (1 - dry); b.position.y = y; b.scale.set(Math.max(x, .001), Math.max(h, .001), Math.max(x, .001)); b.morphTargetInfluences[0] = S(u * 2.2); b.visible = dry < 1; top.push(y); wide.push([x, h]); y += h * [.55, .43, .37][i]; });
    const wob = Math.sin(t * 13) * .05 * Math.exp(-t * 3); s.balls[1].rotation.z = wob; s.balls[2].rotation.z = wob * 1.6 + u * .22;
    for (const b of s.bits) {
      const [x, h] = wide[b.on], a = .3 + b.i * .03, k = b.i ? pop(a) : Math.max(.001, S((t - .38) / .08)), m = b.m, drop = b.i ? 0 : (1 - S((t - .38) / .2)) * .5; m.scale.setScalar(Math.max(.001, k * (1 - dry)));
      if (u < b.let) { m.position.set(0, top[b.on] + b.y * h + drop, b.z * lerp(1, x, .9)); m.rotation.set(0, 0, wob * 1.5); if (b.i === 4 || b.i === 5) { m.position.x = (b.i === 4 ? -1 : 1) * .06 * x; m.rotation.z = (b.i === 4 ? 1 : -1) * S(u / b.let) * .9; } if (!b.i) m.rotation.z += u * .25; if (b.i === 6) m.scale.multiplyScalar(lerp(1, .95, u)); }
      else if (b.off < 1) { // comes loose, falls and lies in the wet
        b.v += dt * 9; const f = b.low; m.position.y = Math.max(f, m.position.y - b.v * dt); b.off = Math.min(1, b.off + dt * 3.2); if (b.i < 6) m.position.z -= dt * .5; m.rotation.x = -b.tilt * b.off; if (b.i === 4 || b.i === 5) m.rotation.z = (b.i === 4 ? 1 : -1) * lerp(.9, .35, b.off); if (m.position.y > f) b.off = Math.min(b.off, .98);
      }
    }
    if (u > .06 && !s.pool) this.puddle(s); if (s.pool) { const r = S(u * 1.15) * (1 - dry * .35); s.pool.scale.set(Math.max(r, .001), 1, Math.max(r, .001)); s.pool.position.y = P.y + .02; s.pool.material.opacity = .62 * (1 - dry); }
  },
  tick(dt) {
    if (!this.list.length || !(dt > 0)) return; this.list = this.list.filter(s => {
      const P = s.g.position, f = groundAt(P.x, P.z, P.y + .1), near = s.t > .8 && Game.ents.some(e => e.alive && Math.abs(e.pos.y - P.y) < 1 && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < .6); if (f < P.y) P.y = Math.max(f, P.y - dt * 6);
      s.t += dt * (near ? 3 : 1); const u = (s.t - this.HOLD) / this.MELT; if (u > 1 + this.DRY / this.MELT) { this.end(s); return false; } this.pose(s, dt);
      if (u > 0 && u < .9 && (s.drip -= dt) < 0) { s.drip = rand(.09, .2); const a = rand(TAU), r = rand(.15, .38); Game.cube(P.x + Math.cos(a) * r, P.y + rand(.3, 1.1) * (1 - u), P.z + Math.sin(a) * r, 0, 0, 0, rand(.018, .034), pick(['#d8eefb', '#a9d3e6']), .5); if (Math.random() < .5) { const n = rand(900, 1500); Snd.tone(P, .07, .06, n, n * 1.5); } } return true;
    });
  },
  end(s) { Game.scene.remove(s.g); if (s.pool) { Game.scene.remove(s.pool); s.pool.geometry.dispose(); s.pool.material.dispose(); } },
  clear() { for (const s of this.list) this.end(s); this.list = []; },
};
