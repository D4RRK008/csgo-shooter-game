/* Big Softie: the Hog LMG skin that goes with Taffy. Shaggy pink and purple fur, an ammo bag in her bikini fabric tied with a bow,
   paw prints, a paw charm that swings with the gun and a paw-shaped sight. */
finish('softie', 'hog', 'Big Softie', '#3a1c3c', 26, { k: '#3b2a4a', s: '#f3e6ee', p: '#7a5bd6', y: '#ffd23c', w: '#fff1e2', h: '#ff9dc4', n: '#2a1d2c' }, p => {
  const c = p.c; if (isC(p, 'd') || p.w === .044 || p.t === 'z' && p.r0 === .026) return 'c'; if (p.w === .1 || p.w === .104) return 'v'; if (isC(p, 'a')) return 'y'; if (p.w === .047) return 'w';
  return p.t === 'x' && c === 'k:.4' || p.t === 'y' && c === 'k:.4' ? 'h' : c === 'k:1.7' && p.t === 'z' ? 'y' : p.w === .042 || p.w === .103 || p.w === .058 || p.w === .02 ? 'p' : ''; }, `
if (two) { float w = .5 + .5 * sin((vP.y + vP.z) * 900.), v = .5 + .5 * sin((vP.y - vP.z) * 900.); c = #ffd23c * (.9 + .1 * w * v); float hem = abs(vP.y + .137); c = mix(c, #e0a81c, smoothstep(.0016, .0008, hem)); c = mix(c, #fff1e2, smoothstep(.0011, .0006, abs(hem - .004)) * step(.45, fract(vP.z * 130.))); }
else { float j = (vn(vec3(vP.z * 26., vP.y * 150., vP.x * 150.)) - .5) * .03; vec3 pk = #f48fb8, pu = #7a5bd6, cr = #fff1e2;
float z = vP.z + j, belly = smoothstep(.014, .006, vP.y + j * .5 - smoothstep(.1, .3, vP.z) * -.07); c = mix(pk, cr, belly); c = mix(c, pu, max(smoothstep(.112, .12, z), smoothstep(-.342, -.35, z)));
float st = vn(vec3(vP.z * 70. - vP.y * 40., vP.y * 520., vP.x * 520.)), cl = vn(vec3(vP.z * 34., vP.y * 120., vP.x * 120.)); c *= .74 + .3 * st + .2 * cl; }`);
const Softie = {
  sw: [0, 0, 0, 0],
  geo() { // the fur that stands off the gun. Locks lie towards the stock, or over the edge of the next piece
    if (this.G) return this.G; const { V, lock, done, tube, paint } = Clay, L = [], P = '#f48fb8', U = '#7a5bd6', C = '#fff1e2'; let n = 0; const sd = i => { const s = Math.sin(i * 57.3 + 4) * 43758.5; return s - Math.floor(s); };
    const tuft = (x, y, z, ox, oy, l, w, c) => { const o = V(ox, oy, 0).normalize(), k = Math.abs(l) * (.85 + sd(n) * .35), d = Math.sign(l), dr = (sd(n + 9) - .62) * .016; L.push(lock([V(x, y, z).addScaledVector(o, -.003), V(x, y + dr * .4, z + d * k * .5).addScaledVector(o, .0065), V(x, y + dr, z + d * k).addScaledVector(o, .0035)], w, near(c, n++, .1), { seg: 3, thick: .42, up: o })); };
    for (const s of [-1, 1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 17; i++) { const y = [.074, .061, .047, .034, .02, .005][r] + (sd(i * 7 + r) - .5) * .006, z = -.322 + i * .0225 + sd(r * 5 + i) * .014; if (z > .058 || s > 0 && z > -.19 && z < -.04 && r > 0 && r < 4 || z > -.045 && z < .012 && (r === 2 || r === 1) && s > 0) continue; tuft(s * .034, y, z, s, 0, .05, .0085, r === 5 ? C : P); }
    const ring = (z, w, h, y, m, l, t, c) => { for (let i = 0; i < m; i++) { const a = i / m * TAU, cx = Math.cos(a), sy = Math.sin(a), q = Math.pow(Math.pow(Math.abs(cx), 4) + Math.pow(Math.abs(sy), 4), -.25); tuft(cx * q * w, y + sy * q * h, z, cx, sy, l * (1.1 + (i % 2) * .25), t * .8, c); } };
    ring(-.322, .031, .034, .043, 22, -.036, .0125, P); ring(-.505, .024, .024, .055, 18, -.03, .0105, U); ring(.072, .03, .036, .036, 22, .045, .013, P); // cuffs
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) if (i < 1 || r < 1) tuft(s * .022, [.05, .025, .004][r] , .118 + i * .06, s, 0, .045, .0125, U); ring(.283, .021, .05, .004, 20, .036, .012, U);
    this.G = done(L, .35, .04);
    const heart = (r, z, c) => Clay.poly(Array.from({ length: 20 }, (_, i) => { const t = i / 20 * TAU; return [16 * Math.sin(t) ** 3 * r, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * r]; }), () => z, c, 0);
    const ball = (r, c) => paint(new THREE.IcosahedronGeometry(r, 2), c), I = [tube([V(0, .004, 0), V(0, -.026, 0)], .0013, '#f0bf3a', { n: 5 }), ball(.018, U).scale(.72, .95, 1).translate(0, -.044, 0)]; // a little stuffed paw; its pads face out
    for (const s of [-1, 1]) { I.push(ball(.0088, C).scale(.4, .8, 1).translate(s * .0118, -.0485, 0)); for (let i = 0; i < 4; i++) { const u = i - 1.5; I.push(ball(.0037, C).scale(.6, 1.1, 1).translate(s * .0105, -.0365 + Math.abs(u) * -.0022, u * .0068)); } }
    this.C = done(I, .8, .01); return this.G;
  },
  rig(g) { const f = new THREE.Mesh(this.geo(), SKINMAT), h = new THREE.Group(), c = new THREE.Mesh(this.C, SKINMAT); for (const m of [f, c]) { m.castShadow = true; m.userData.shared = true; } h.position.set(-.046, .004, -.3); h.scale.setScalar(1.4); h.add(c); g.add(f, h); g.userData.softie = h; },
  tick(dt) { const g = Game.vmGun, H = g && g.userData.softie; if (!H || Game.state !== 'play') return; // your own charm swings as you move and shoot
    const d = new THREE.Vector3(0, -1, 0).applyQuaternion(Game.vm.quaternion.clone().invert()), tx = clamp(Math.atan2(-d.z, -d.y), -1.2, 1.2), tz = clamp(Math.atan2(d.x, -d.y), -1.2, .12) - (Game.swx || 0) * 9, s = this.sw, n = Math.min(4, Math.ceil(dt / .012)), h = Math.min(dt, .05) / n;
    for (let i = 0; i < n; i++) { s[1] += (-(s[0] - tx) * 110 - s[1] * 5 + (Game.kick || 0) * 12) * h; s[0] = clamp(s[0] + s[1] * h, -1.4, 1.4); s[3] += (-(s[2] - tz) * 110 - s[3] * 6) * h; s[2] = clamp(s[2] + s[3] * h, -1.4, .15); } H.rotation.set(s[0], 0, s[2]); },
};
{ const ring = (z, y, r, w, c, x = 0, sy = 1, b = .001) => oP(w, Array.from({ length: 12 }, (_, i) => [z + Math.cos(i / 12 * TAU) * r, y + Math.sin(i / 12 * TAU) * r * sy]), c, x, b);
  const paw = (z, y, k, w, c, x = 0) => [oP(w, [[0, .011], [.007, .008], [.013, -.001], [.0135, -.008], [.008, -.0115], [0, -.0095], [-.008, -.0115], [-.0135, -.008], [-.013, -.001], [-.007, .008]].map(([a, b]) => [z + a * k, y + b * k]), c, x, .001), ...[[-.0165, .009], [-.0062, .0185], [.0062, .0185], [.0165, .009]].map(([a, b]) => ring(z + a * k, y + b * k, .0046 * k, w, c, x, 1.35))];
  for (const q of FX.softie.parts) { if (q.w === .047) q.c = 'w'; if (q.w === .0705) q.x = .0035; /* the opening only shows on the side it is on */ }
  const m = (P, w, c) => oP(w, P.map(([a, b]) => [-.152 + a, -.088 + b]), c, -.035, .0015), flip = P => P.map(([a, b]) => [-a, b]), loop = [[0, .003], [.012, .016], [.03, .021], [.037, .011], [.035, -.006], [.026, -.013], [.011, -.007], [0, -.003]], hole = [[.012, .003], [.021, .011], [.029, .012], [.03, .001], [.024, -.005]], end = [[0, 0], [.007, -.004], [.021, -.031], [.015, -.0325], [.0095, -.038]];
  extra('softie', { trace: ['#fff1e2', '#ff6fae', .04, .24], embers: ['#ff9dc4', '#ffd23c', '#a98cf0'] }, [
    ...paw(-.262, .036, 1.2, .097, 'w'), ...[1, -1].flatMap(s => { const F = s > 0 ? P => P : flip; return [m(F(end), .1075, 'w:.86'), m(F(loop), .1095, 'w'), m(F(hole), .111, 'w:.7')]; }), m([[-.007, .006], [.007, .006], [.008, -.006], [-.008, -.006]], .1125, 'h'), // bow on the bag
    ...paw(.247, .003, .95, .0495, 'h') ]);
  const ex = (P, d, c) => tint(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: d, bevelEnabled: true, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 1 }).translate(0, 0, -d / 2), c), Y = .1195, el = (x, y, a, b, t = 0) => row(10, i => { const q = i / 10 * TAU, c = Math.cos(q) * a, s = Math.sin(q) * b; return [x + c * Math.cos(t) - s * Math.sin(t), y + c * Math.sin(t) + s * Math.cos(t)]; });
  /* sight: look through the pad of a paw at a small bone */
  Irons.S.softie = { y: Y, z: .056, c: '#ff5fa8', dot: [[-.0011, .0004], [-.0017, .0011], [-.0024, .0008], [-.0022, 0], [-.0024, -.0008], [-.0017, -.0011], [-.0011, -.0004], [.0011, -.0004], [.0017, -.0011], [.0024, -.0008], [.0022, 0], [.0024, .0008], [.0017, .0011], [.0011, .0004]], make: () => [ex([[-.006, .08], [.006, .08], [.004, Y - .0125], [-.004, Y - .0125]], .008, '#7a5bd6'), tint(new THREE.TorusGeometry(.0138, .0023, 6, 20).scale(1.08, .95, 1).translate(0, Y, 0), '#7a5bd6'), ...[[-.0172, .0128, .5], [-.0062, .0203, .14], [.0062, .0203, -.14], [.0172, .0128, -.5]].map(([x, y, t]) => ex(el(x, Y + y, .0035, .0048, t), .004, '#ffb3d1'))] };
  FX.softie.rig = g => { Softie.rig(g); Irons.rig(g, 'softie'); }; const tick = Fx.tick; Fx.tick = function (dt) { tick.call(this, dt); Softie.tick(dt); };
}
PRIZES.splice(PRIZES.findIndex(p => p.id === 'taffy') + 1, 0, { id: 'softie', n: 'Big Softie', r: 'Legendary', o: 1.5, k: 'gun', d: 'Shaggy pink and purple Hog LMG with a bikini-fabric ammo bag, a swinging paw charm and a paw sight' });
for (const id of ['volt', 'wcard', 'erupt']) PRIZES.find(p => p.id === id).o -= .5; // odds still add up to 100
