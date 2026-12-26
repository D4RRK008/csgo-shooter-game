/* Christmas in the lobby: snow, a decorated tree, lights and a dusk sky. Matches keep their normal look.
   To put it away after the holidays, remove class="xmas" from <body> in index.html. The loading screen goes back to plain red with it. */
const Season = {
  on: document.body.classList.contains('xmas'), t: 0, LIT: ['#ff4b3e', '#ffd257', '#4fd07a', '#5aa8ff'],
  look: { fog: new THREE.Color('#46568a'), near: 22, far: 120, sky: new THREE.Color('#a9bdf5'), gnd: new THREE.Color('#7d8cba'), hi: 1.75, sun: new THREE.Color('#ffdcb4'), si: 1.9 },
  init() {
    if (!this.on) return; const s = Game.scene, g = this.g = new THREE.Group(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; g.visible = false; this.still = still;
    const solid = new THREE.Mesh(mergeGeo([...this.snow(), ...this.tree(48.3, 35.7), ...this.gifts(), ...this.snowman(43, 1.2, 37.1)]), VC); solid.castShadow = solid.receiveShadow = true; g.add(solid);
    this.bulbs = this.lights().map(L => { const m = new THREE.Mesh(mergeGeo(L), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); g.add(m); return m; });
    const glow = canvasTex(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }, false);
    const halo = (x, y, z, k, c, o) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, opacity: o, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.position.set(x, y, z); p.scale.setScalar(k); g.add(p); return p; }; this.star = halo(48.3, 4.3, 35.9, 2.2, '#ffd98a', .8); halo(48.3, 2, 36.6, 6, '#ffb765', .22);
    const n = 620, P = new Float32Array(n * 3); this.fall = []; for (let i = 0; i < n; i++) { P[i * 3] = rand(36, 54); P[i * 3 + 1] = rand(8); P[i * 3 + 2] = rand(31, 46.6); this.fall.push([rand(.5, 1.1), rand(TAU), rand(.1, .4)]); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.flakes = new THREE.Points(G, new THREE.PointsMaterial({ map: glow, size: .11, color: '#ffffff', transparent: true, opacity: .95, depthWrite: false, fog: false })); this.flakes.frustumCulled = false; g.add(this.flakes);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(210, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: canvasTex(1024, 512, (x, w, h) => {
      const q = x.createLinearGradient(0, 0, 0, h * .52); q.addColorStop(0, '#0d1638'); q.addColorStop(.5, '#263a72'); q.addColorStop(.85, '#6a74ad'); q.addColorStop(1, '#c98f9d'); x.fillStyle = q; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${rand(.25, .9)})`; const k = rand(.6, 1.7); x.fillRect(rand(w), rand(h * .44), k, k); }
      x.fillStyle = '#55618f'; for (let i = 0; i < w;) { const b = rand(12, 34), t = rand(12, 38); x.fillRect(i, h * .515 - t, b + 1, t + 9); i += b; } x.fillStyle = '#dfe6f6'; x.fillRect(0, h * .52, w, h);
    }, false) })); sky.position.set(45, 0, 40); sky.renderOrder = 1; g.add(sky);
    // the evening light is only in place while the lobby itself is being drawn, so matches and custom maps never see it
    const L = this.look, F = s.fog, S = Game.sun, k = {}; s.onBeforeRender = () => { if (!(this.lit = Game.state === 'menu')) return; Object.assign(k, { f: F.color.getHex(), n: F.near, r: F.far, s: SKYL.color.getHex(), g: SKYL.groundColor.getHex(), i: SKYL.intensity, u: S.color.getHex(), v: S.intensity }); F.color.copy(L.fog); F.near = L.near; F.far = L.far; SKYL.color.copy(L.sky); SKYL.groundColor.copy(L.gnd); SKYL.intensity = L.hi; S.color.copy(L.sun); S.intensity = L.si; };
    s.onAfterRender = () => { if (!this.lit) return; F.color.setHex(k.f); F.near = k.n; F.far = k.r; SKYL.color.setHex(k.s); SKYL.groundColor.setHex(k.g); SKYL.intensity = k.i; S.color.setHex(k.u); S.intensity = k.v; };
    s.add(g); const tick = Game.tick; Game.tick = function (dt) { Season.tick(dt); return tick.call(this, dt); };
  },
  tick(dt) {
    const on = this.g.visible = Game.state === 'menu'; if (!on || this.still) return; this.t += dt; const t = this.t, p = this.flakes.geometry.attributes.position, a = p.array;
    this.fall.forEach(([v, f, w], i) => { const j = i * 3; a[j] += Math.sin(t * .9 + f) * w * dt; if ((a[j + 1] -= v * dt) < 0) { a[j + 1] = 8; a[j] = rand(36, 54); } }); p.needsUpdate = true;
    this.bulbs.forEach((b, i) => b.material.color.setScalar(.55 + .45 * Math.sin(t * 2.2 + i * TAU / 3))); this.star.material.opacity = .7 + .15 * Math.sin(t * 1.7);
  },
  snow() { // a layer on top of everything flat around the lobby
    const L = [], top = i => HT[i], W = '#eef3fb'; for (let z = 20; z < 50; z++) for (let x = 24; x < 68;) { const h = top(x + z * MW); let n = 1; while (x + n < 68 && top(x + n + z * MW) === h) n++; if (h < .4) L.push(Bx(n, .04, 1, x + n / 2, h, z + .5, W, 0, 0, 0, .002)); else { const o = h >= 5 ? .16 : .04, y = h >= 5 ? h + .3 : h + .05; L.push(Bx(n + o * 2, h >= 5 ? .2 : .13, 1 + o * 2, x + n / 2, y, z + .5, '#f6f9ff', 0, 0, 0, .03)); } x += n; }
    L.push(Bx(8, .18, 2.1, 44, 5.36, 27, '#f6f9ff', 0, 0, 0, .04)); for (const [x, z, r] of [[41.2, 38.6, .7], [48.9, 38.4, .9], [40.6, 35.6, .9], [51.4, 38.6, 1.1], [47.2, 33.5, .8]]) L.push(Cy(r * .35, r, r * .3, x, r * .12, z, '#f6f9ff', 0, 0, 0, 9)); return L;
  },
  tree(x, z) {
    const L = [Cy(.16, .2, .7, x, .35, z, '#5a3a24', 0, 0, 0, 8)], T = [[1.45, 1.5, 1.15], [1.18, 1.35, 1.95], [.88, 1.2, 2.7], [.56, 1.05, 3.45]]; T.forEach(([r, h, y], i) => { L.push(Cy(.03, r, h, x, y, z, i % 2 ? '#1f6b45' : '#1a5c3b', 0, i * .4, 0, 9)); L.push(Cy(.02, r * .42, h * .42, x, y + h * .32, z, '#f6f9ff', 0, i * .4, 0, 9)); });
    const C = ['#d8232f', '#f0b93a', '#e9eef8', '#3f8fd6']; T.forEach(([r, h, y], i) => { const n = 9 - i * 2; for (let j = 0; j < n; j++) { const a = j / n * TAU + i, q = .18 + (j % 2) * .22, R = r * (1 - q) + .03; L.push(Sp(.085, x + Math.sin(a) * R, y - h / 2 + h * q, z + Math.cos(a) * R, C[(j + i) % 4])); } });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push(Bx(.09, .34, .07, x + Math.sin(a) * .13, 4.2 + Math.cos(a) * .13, z, '#ffd257', 0, 0, -a, .01)); } return L;
  },
  gifts() {
    const L = [], gift = (x, y, z, w, h, d, c, r, ry) => { const b = [Bx(w, h, d, 0, h / 2, 0, c, 0, 0, 0, .012), Bx(w * 1.05, .06, d * 1.05, 0, h - .02, 0, shade(c, .85), 0, 0, 0, .01), Bx(w * .16, h + .02, d * 1.07, 0, h / 2 + .005, 0, r, 0, 0, 0, .005), Bx(w * 1.07, h + .02, d * .16, 0, h / 2 + .005, 0, r, 0, 0, 0, .005), Bx(w * .3, .1, .07, -w * .15, h + .06, 0, r, 0, 0, .5, .02), Bx(w * .3, .1, .07, w * .15, h + .06, 0, r, 0, 0, -.5, .02)]; for (const q of b) { q.rotateY(ry); q.translate(x, y, z); L.push(q); } };
    gift(47.3, 0, 37.1, .62, .5, .62, '#c5202c', '#f3e6c6', .3); gift(48.2, 0, 37.5, .5, .38, .5, '#2b7f80', '#f0b93a', -.35); gift(49, 0, 37.1, .7, .62, .6, '#f3e6c6', '#c5202c', .15); gift(46.75, 0, 36.3, .45, .7, .45, '#1f6b45', '#f0b93a', .6); gift(42.3, 1.22, 37.3, .48, .4, .48, '#1f6b45', '#c5202c', .4); gift(44.2, 1.22, 37.4, .5, .42, .5, '#c5202c', '#f3e6c6', -.3); return L;
  },
  snowman(x, y, z) {
    const W = '#f7faff', K = '#1d1a1c', L = [Sp(.42, x, y + .34, z, W), Sp(.31, x, y + .92, z, W), Sp(.22, x, y + 1.36, z, W), Cy(.25, .25, .1, x, y + 1.15, z, '#c5202c', 0, 0, 0, 12), Bx(.1, .36, .06, x + .14, y + 1, z + .27, '#c5202c', .1, 0, .12, .01), Cy(.27, .27, .03, x, y + 1.53, z, K, 0, 0, 0, 14), Cy(.17, .18, .27, x, y + 1.67, z, K, 0, 0, 0, 14), Cy(.185, .185, .06, x, y + 1.58, z, '#c5202c', 0, 0, 0, 14), Cy(.004, .035, .24, x, y + 1.35, z + .31, '#f07f2a', Math.PI / 2, 0, 0, 8)];
    for (const [a, b, c] of [[-.08, 1.42, .2], [.08, 1.42, .2], [0, 1.02, .3], [0, .87, .31]]) L.push(Sp(.03, x + a, y + b, z + c, K)); for (const s of [-1, 1]) L.push(Cy(.015, .022, .5, x + s * .48, y + 1.08, z, '#4a3020', 0, 0, -s * 1.05, 6)); return L;
  },
  lights() { // three sets that brighten in turn
    const S = [[], [], []]; let n = 0; const put = (x, y, z, r = .055) => { S[n % 3].push(Sp(r, x, y, z, this.LIT[n % 4])); n++; }, wire = (a, b, sag, k) => { for (let i = 0; i <= k; i++) { const t = i / k; put(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)); } };
    wire([40.1, 4.9, 28.25], [47.9, 4.9, 28.25], .25, 24); wire([40, 4.8, 34], [48.3, 4.35, 35.5], .8, 26); wire([48.4, 4.35, 35.5], [52, 4.9, 35], .5, 12); wire([36, 4.9, 36], [40, 4.8, 34], .5, 14); wire([42, 1.16, 38.08], [45, 1.16, 38.08], .13, 14);
    for (const [r, h, y, k] of [[1.45, 1.5, 1.15, 12], [1.18, 1.35, 1.95, 10], [.88, 1.2, 2.7, 8], [.56, 1.05, 3.45, 5]]) for (let i = 0; i < k; i++) { const a = i / k * TAU + y, q = .08 + .3 * (i / k); put(48.3 + Math.sin(a) * (r * (1 - q) + .03), y - h / 2 + h * q, 35.7 + Math.cos(a) * (r * (1 - q) + .03), .05); } return S;
  },
};
