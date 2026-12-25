/* The Mosaic bundle: Calypso (a reef diver in a tiled swimsuit), the Reef Mosaic SMG, the Tidebreaker dive knife, a banner and a moving calling card.
   Everything is laid in the same tiles: turquoise, deep blue, coral, yellow and foam. */
const TILES = ['#1fb3bd', '#5fd6cf', '#1c49b8', '#ff7a5e', '#f8d056', '#1fb3bd', '#2f7fd0', '#5fd6cf'];
const Mosaic = {
  sd: i => { const s = Math.sin(i * 91.7 + 3) * 43758.5; return s - Math.floor(s); },
  tile(i, j) { return near(TILES[Math.floor(Mosaic.sd(i * 13.1 + j * 7.7) * TILES.length)], i * 5 + j * 3, .05); },
  /* a picture laid in uneven tiles. colour(x, y) decides each one; live tiles twinkle */
  art(w, h, n, m, colour, over = '', live = 0) {
    const sd = this.sd, P = (i, j) => [i * w / n + (i && i < n ? (sd(i * 17 + j * 5) - .5) * w / n * .55 : 0), j * h / m + (j && j < m ? (sd(i * 7 + j * 31 + 9) - .5) * h / m * .55 : 0)]; let s = `<path fill="#f3ead6" d="M0 0h${w}v${h}H0z"/>`;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const Q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], cx = Q.reduce((a, q) => a + q[0], 0) / 4, cy = Q.reduce((a, q) => a + q[1], 0) / 4, k = i * 3 + j * 57; s += `<path fill="${near(colour(cx, cy, sd(k)), k, .07)}" d="M${Q.map(q => `${(cx + (q[0] - cx) * .9).toFixed(1)} ${(cy + (q[1] - cy) * .9).toFixed(1)}`).join('L')}z">${live && sd(k + 5) < live ? `<animate attributeName="opacity" values="1;.45;1" dur="${(2 + sd(k + 8) * 3).toFixed(1)}s" begin="-${(sd(k + 2) * 4).toFixed(1)}s" repeatCount="indefinite"/>` : ''}</path>`; }
    return s + over;
  },
};
outfit('reef', 'Reef diver', { female: 1, bare: 1,
  torso(x, c, side) { wipe(x, c.skin); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const y = j * 8, on = y > 102 || (side === 'front' ? y > 34 && y < 66 : y > 56 && y < 62); if (on) { x.fillStyle = Mosaic.tile(i, j); x.fillRect(i * 8, y, 7.4, 7.4); } } },
  arm(x, c) { wipe(x, c.skin); },
  leg(x, c) { wipe(x, c.skin); for (let i = 0; i < 16; i++) { x.fillStyle = Mosaic.tile(i, 3); x.fillRect(i * 8, 0, 7.4, 12); } x.fillStyle = c.shoesC; x.fillRect(0, 118, 128, 10); } });
Sculpted.looks.reef = (c, W, M) => {
  const k = Kit(c, W, M), { V, X } = k, { at, pt, loft, skin, shell, tube, curve, bx, stick, buckle, paint, done, RAD } = Clay, T = W.t, Y = '#f8d056', CO = '#ff7a5e', BL = '#1c49b8', sd = Mosaic.sd;
  const sp = (R, y, a, o) => { const r = at(R, y); r[0] = y; return pt(r, a, o); }, S = (y, a, o) => lobes(sp(T, y, a, o)), ball = (r, col, n = 1) => paint(new THREE.IcosahedronGeometry(r, n), col), t = Mosaic.tile;
  const bow = (v, out, z, col) => { const side = V(-out.z, 0, out.x), q = (x, y, o) => v.clone().addScaledVector(side, x * z).add(V(0, y * z, 0)).addScaledVector(out, o * z), L = [ball(.0085 * z, col).translate(...q(0, 0, .008).toArray())]; for (const s of [-1, 1]) L.push(tube(curve([q(0, 0, .006), q(s * .02, .016, .012), q(s * .04, .012, .01), q(s * .035, -.008, .01), q(0, 0, .006)], 9), .0042 * z, i => t(i, 2), { n: 5, wide: 1.6, up: out }), tube(curve([q(0, 0, .006), q(s * .014, -.03, .012), q(s * .022, -.068, .008)], 6), .0036 * z, i => t(i, 5), { n: 4, wide: 1.5, up: out }), ball(.006 * z, s > 0 ? CO : Y).translate(...q(s * .022, -.071, .008).toArray())); return L; };
  k.top(c.skin, { off: 0, amp: 0, soft: .75, n: 26, rows: 24 });
  // the top: a wide tiled halter with a square neck and a band round the back
  { const lo = .318, G = (d => Array.from({ length: 10 }, (_, i) => Array.from({ length: 31 }, (_, j) => { const u = i / 9, q = j / 30 * 2 - 1, w = lerp(74, 46, u * u), dip = .02 * (1 - Math.min(1, Math.abs(q) * 2.2)) ** 2; return S(lerp(lo, .492 - dip, u), q * w, .0095 + d - (Math.abs(q) === 1 || !i ? .003 : 0)); })))(0); X.push(skin(G, (i, j) => t(i, j >> 1))); const E = [...G.map(r => r[0]), ...G[9].slice(1, -1), ...G.slice().reverse().map(r => r[30])]; X.push(tube(E, .0034, BL, { n: 5 }));
    for (const s of [-1, 1]) X.push(tube(curve([S(.488, s * 40, .01), S(.54, s * 42, .011), V(s * .07, .606, -.012), V(s * .052, .632, .045), V(0, .632, .072)], 16), .0056, i => t(i, 1), { n: 5, wide: 2 }));
    X.push(...shell(T, lo - .001, lo + .024, .009, .005, (i, j) => t(i + 4, j), { n: 40, rows: 1 }), ...bow(S(lo + .012, 180, .014), V(0, 0, 1), .9, BL)); }
  // the bottoms: a full brief with a coral waistband, tied at both sides
  const suit = (R, lo, hi, off, n, m) => skin(Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const a = j / n * 360; return sp(R, lerp(lo(a), hi(a), i / m), a, off - (i === m ? .006 : 0)); })), (i, j) => t(i, j), { wrap: 1, cap: 0 });
  k.hips((i, j) => t(i, j), .007); X.push(suit(T, () => -.005, () => .083, .0085, 34, 5), ...shell(T, .076, .09, .011, .005, CO, { n: 34 }));
  for (const s of [-1, 1]) X.push(...bow(sp(T, .083, s * 88, .016), V(s, 0, 0), 1.1, BL));
  // weight belt slung low over it with a dive pouch, and a shell necklace
  X.push(...shell(T, .032, .05, .0135, .006, '#23303f', { n: 34, dy: a => Math.sin(a * RAD) * -.012 }), ...buckle(.045, .036, '#d9dee2', .008).map(g => stick(g, T, .041, 0, .023)));
  X.push(...[bx(.052, .062, .032, 0, 0, -.014, '#23303f', 0, 0, 0, .007), bx(.056, .024, .036, 0, .024, -.015, CO, 0, 0, 0, .005), bx(.01, .012, .004, 0, .01, -.035, Y, 0, 0, 0, 0)].map(g => stick(g, T, .028, 142, .022)));
  { const L = Array.from({ length: 19 }, (_, i) => { const q = i / 9 - 1, a = q * 74; return S(.578 - .05 * (1 - q * q), a, .012); }); L.forEach((v, i) => { if (i !== 9) X.push(ball(.0068 + (i % 2) * .0012, i % 3 ? '#fff3df' : TILES[(i * 3) % 8]).translate(v.x, v.y, v.z)); }); const v = L[9], F = Array.from({ length: 11 }, (_, i) => { const a = (-75 + i * 15) * RAD, r = .021 + (i % 2 ? -.0022 : .0012); return [Math.sin(a) * r, .006 - Math.cos(a) * r]; }); X.push(Clay.poly([...F, [.005, .008], [-.005, .008]].map(([x, y]) => [x, v.y + y]), () => v.z - .004, '#ffb59a', 0)); for (const a of [-40, 0, 40]) X.push(tube([V(0, v.y + .004, v.z - .006), V(Math.sin(a * RAD) * .018, v.y + .006 - Math.cos(a * RAD) * .018, v.z - .006)], .0011, CO, { n: 4 })); }
  // a short tiled surfboard across her back on two straps
  { const w = q => .118 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, lerp(.02, .985, q)))), .55), n = 14, m = 8, G = d => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => { const q = i / n, u = j / m * 2 - 1; return V(u * w(q), lerp(-.33, .37, q), d * (1 - u * u * .55) * (.5 + .5 * Math.sin(Math.PI * q)) + .05 * (q - .5) ** 2 * 1.6); })), L = [skin(G(.018), (i, j) => Math.abs(j - 3.5) < 1 ? '#fff3df' : t(i, j + 9)), skin(G(-.014), (i, j) => t(i + 3, j), { flip: 1 }), tube([...G(.002).map(r => r[0]), ...G(.002).slice().reverse().map(r => r[m])], .0075, CO, { n: 6 })];
    for (const [x, z] of [[-.05, -.24], [.05, -.24], [0, -.285]]) L.push(skin([[V(x, z - .028, .012), V(x, z + .028, .012)], [V(x, z - .03, .05), V(x, z, .055)]], BL), skin([[V(x + .004, z - .028, .012), V(x + .004, z + .028, .012)], [V(x + .004, z - .03, .05), V(x + .004, z, .055)]], BL, { flip: 1 })); for (const q of L) q.rotateZ(-.5).translate(.01, .27, .178); M.torso.push(done(L, .3, .03));
    for (const s of [-1, 1]) X.push(tube(curve([V(.07, .41, .15), S(.5, s * 158, .012), S(.555, s * 128, .012), V(s * .098, .588, .0), S(.548, s * 56, .012), S(.46, s * 63, .013), S(.36, s * 88, .012), S(.27, s * 128, .012), S(.245, s * 162, .014), V(-.02, .23, .15)], 24), .0068, '#23303f', { n: 5, wide: 2.1 }));  }
  k.sides((s, n) => {
    k.arm(s, null, null, { off: 0, amp: 0, soft: .75 }); k.hand(s, c.skin, null, s > 0 ? CO : TILES[0]);
    if (s < 0) { for (let i = 0; i < 12; i++) { const v = sp(W.f, -.222, i * 30, .007); M['fore' + n].push(done([ball(.0088, TILES[(i * 5) % 8]).translate(v.x, v.y, v.z)], .5, 0)); } } else M['fore' + n].push(done([...shell(W.f, -.24, -.212, .002, .006, '#23303f', { n: 16 }), ...[bx(.034, .034, .012, 0, 0, -.005, '#23303f', 0, 0, 0, .005), bx(.024, .024, .003, 0, 0, -.0118, '#8ff0e6', 0, 0, 0, 0)].map(g => stick(g, W.f, -.226, 95, .006))], 0, .04)); // beads, and a dive watch
    k.leg(s, (i, j) => i > 17 ? t(i, j) : c.skin, c.skin, { off: 0, amp: 0, soft: .75, n: 20 }); const cut = a => { const o = Math.cos((a - s * 90) * RAD), b = Math.max(0, -Math.cos(a * RAD)); return -.058 + o * .05 - b * .024; }; M['leg' + n].push(done([suit(W.l, cut, () => .045, .0075, 30, 5), tube(Array.from({ length: 41 }, (_, i) => sp(W.l, cut(i * 9), i * 9, .008)), .0034, BL, { n: 5 })], .3, .02));
    if (s > 0) M['leg' + n].push(done([-.2, -.255].flatMap(y => shell(W.l, y - .008, y + .008, .003, .005, '#23303f', { n: 18 })), 0, .04), done([bx(.03, .13, .016, 0, 0, -.006, '#23303f', 0, 0, 0, .006), bx(.022, .05, .02, 0, .085, -.007, CO, 0, 0, 0, .006), bx(.032, .008, .022, 0, .062, -.007, Y, 0, 0, 0, .002)].map(g => stick(g, W.l, -.23, 88, .01)), 0, .04)); // dive knife on her thigh
    const b = sculptBoot(W, c.shoesC, { h: -.352, lace: Y, sole: '#fff3df', side: s, bulk: .004 }); M['shin' + n].push(done([...b.shaft, ...shell(W.s, -.35, -.33, .003, .005, CO, { n: 18 })], .1, .04)); M['foot' + n].push(b.foot);
    if (s < 0) M['shin' + n].push(done(Array.from({ length: 14 }, (_, i) => { const v = sp(W.s, -.29, i * 360 / 14, .006); return ball(.0062, i % 2 ? '#fff3df' : TILES[(i * 3) % 8]).translate(v.x, v.y, v.z); }), .4, 0)); // anklet
  });
  const H = k.face({ lip: '#a8483f', lid: '#1f8f9a' }); k.head(H, { hair: 'buns' });
  { const L = [], HB = W.h.map(r => [HY(r[0]), r[1], r[2], r[3]]), hs = (y, a, o) => sp(HB, y, a, o); // dive mask pushed up on her forehead
    L.push(...shell(HB, HY(.79), HY(.83), .024, .006, '#23303f', { n: 28, dy: a => -.02 * (1 - Math.cos(a * RAD)) * .5 }));
    const ring = (o, g) => { const P = [[-.066, .012], [-.05, .031], [0, .033], [.05, .031], [.066, .012], [.058, -.022], [.026, -.03], [.008, -.014], [-.008, -.014], [-.026, -.03], [-.058, -.022]].map(([x, y]) => { const a = x / .066 * 40; return hs(HY(.85) + y * g, a * g, o); }); return P; };
    const R = ring(.042, 1), I = ring(.043, .84), mid = hs(HY(.855), 0, .053); L.push(tube([...R, R[0]], .0072, CO, { n: 6 })); const m = I.length; for (let i = 0; i < m; i++) { const a = I[i], b = I[(i + 1) % m]; L.push(skin([[mid.clone(), mid.clone()], [b, a]], i % 3 ? '#1b7f96' : '#4fc9d4'), skin([[mid.clone(), mid.clone()], [a, b]], '#1b7f96')); }
    const v = hs(HY(.72), 70, .034); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = V(0, Math.cos(a) * .017, Math.sin(a) * .017); L.push(ball(.0135, i % 2 ? CO : '#ff947c', 1).scale(.42, 1, 1).translate(v.x + .004, v.y + q.y, v.z + q.z)); } L.push(ball(.0075, Y).translate(v.x + .008, v.y, v.z)); // hibiscus
    M.head.push(done(L, .3, .03)); }
  k.finish();
};
CHARS.calypso = { bg: '#0e4450', make: () => Object.assign(cloneCfg(DEFAULTS.female), { height: 1.03, skin: '#7d4a30', face: 'smirk', eyes: '#2a1a12', hair: 'buns', hairC: '#1d1a24', shirt: 'reef', shirtC: '#1fb3bd', shirtC2: '#ff7a5e', pants: 'reef', pantsC: '#1fb3bd', shoesC: '#1fb3bd', gloves: 'none', hat: 'none', hatC: '#ff7a5e', back: 'none', gun: '#1fb3bd' }) };

/* ----- the painted tiles: cracked cells with pale grout, and a slow wave of light that runs through them ----- */
const TILESHADER = (k, dir) => `
vec2 q = u * ${k}, g = floor(q), f = fract(q), id = g; float d1 = 9., d2 = 9.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 o = vec2(float(i), float(j)), n = g + o, r = o + .5 + (vec2(h2(n + 3.1), h2(n + 17.7)) - .5) * .72 - f; float d = max(abs(r.x), abs(r.y)) * .55 + length(r) * .5; if (d < d1) { d2 = d1; d1 = d; id = n; } else if (d < d2) d2 = d; }
float h = h2(id + 5.3), e = d2 - d1; vec3 w = h < .22 ? #1fb3bd : h < .4 ? #5fd6cf : h < .56 ? #1c49b8 : h < .72 ? #ff7a5e : h < .87 ? #f8d056 : #2f7fd0; c = w * (.9 + .2 * h2(id + 9.)); c = mix(#f3ead6, c, smoothstep(.05, .1, e)); c *= .9 + .16 * smoothstep(.08, .4, e);
float s = fract(${dir} * .9 - uT * .22 + h2(id) * .08), l = smoothstep(.9, .97, s) * smoothstep(1., .97, s) * smoothstep(.05, .1, e); fGlow = w * l * .85;`;
finish('reef', 'wasp', 'Reef Mosaic', '#0e4450', 80, { k: '#23303f', s: '#e6c26a', a: '#ff7a5e', d: '#1fb3bd' }, p => isC(p, 'd') ? 'c' : p.c === 'k:1.35' || p.c === 'k:1.3' && p.w === .058 ? 'v' : '', TILESHADER('46.', 'vP.z'));
finish('breaker', 'shiv', 'Tidebreaker', '#0e4450', 110, { k: '#23303f', s: '#dfe9ec', a: '#ff7a5e', d: '#1fb3bd' }, () => '', TILESHADER('78.', 'vP.z * 2.'));
{
  const disc = (z, y, r, w, c, x = 0, n = 10, b = .001) => oP(w, row(n, i => [z + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]), c, x, b);
  const star = (z, y, r, w, c, x = 0) => oP(w, row(10, i => { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r * .45 : r; return [z + Math.cos(a) * q, y + Math.sin(a) * q]; }), c, x, .0012);
  const wave = (z0, z1, y, h, n) => row(n * 4 + 1, i => [lerp(z0, z1, i / (n * 4)), y + Math.sin(i / 4 * TAU) * h]);
  /* SMG: gold wave along both sides, a starfish, a coral wrap on the grip */
  const W1 = wave(-.225, .06, .032, .0052, 6), band = (P, t, w, c) => oP(w, [...P.map(([a, b]) => [a, b + t]), ...P.slice().reverse().map(([a, b]) => [a, b - t])], c, 0, .0006);
  extra('reef', { trace: ['#e8fffb', '#1fb3bd', .036, .22], embers: ['#1fb3bd', '#ff7a5e', '#f8d056', '#5fd6cf'], C: { ...FX.reef.C, r: '#ff7a5e', y: '#f8d056', w: '#fff3df', b: '#1c49b8' } }, [
    band(W1, .0016, .0555, 's'), star(.083, .052, .017, .0575, 'r'), disc(.083, .052, .0035, .0595, 'y'), ...row(3, i => disc(-.235 + i * .02, .066, .004, .056, ['y', 'r', 'w'][i])), ...row(3, i => oP(.0465, [[.006 + i * .008, -.026 - i * .026], [.062 + i * .004, -.03 - i * .026], [.0625 + i * .004, -.038 - i * .026], [.008 + i * .008, -.034 - i * .026]], ['r', 'y', 'w'][i], 0, .001)) ]);
  FX.reef.parts = FX.reef.parts.filter(p => { const h = Math.max(...(p.pts || [[0, p.y || 0]]).map(q => q[1])); return h < .1135 && !(p.t === 'p' && p.w === .034 && h === .104); });
  /* sight: a round porthole of tiles with a small star */
  const Y = .1295; Irons.S.reef = { y: Y, z: -.06, c: '#ffe27a', dot: row(10, i => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .0009 : .0021; return [Math.cos(a) * r, Math.sin(a) * r]; }), make: () => [...row(12, i => tint(new THREE.TorusGeometry(.0172, .0029, 6, 3, TAU / 12 * .86).rotateZ(i * TAU / 12).translate(0, Y, 0), TILES[(i * 5) % 8])), tint(new THREE.TorusGeometry(.0172, .0021, 5, 24).translate(0, Y, 0), '#f3ead6'), tint(new THREE.BoxGeometry(.012, .02, .012).translate(0, .1035, 0), '#23303f')] };
  /* the charm: a pearl shell and beads on a cord */
  const charm = () => Mosaic.C ||= (() => { const { V, tube, done, paint } = Clay, b = (r, c, y) => paint(new THREE.IcosahedronGeometry(r, 1), c).translate(0, y, 0), L = [tube([V(0, .004, 0), V(0, -.034, 0)], .0011, '#f3ead6', { n: 5 }), b(.0046, '#1c49b8', -.008), b(.0052, '#f8d056', -.0165), b(.0046, '#1fb3bd', -.025)]; for (const s of [-1, 1]) L.push(...row(7, i => { const a = (i - 3) * .32; return tube([V(s * .0015, -.034, 0), V(s * .0062, -.034 - Math.cos(a) * .015, Math.sin(a) * .013), V(s * .002, -.034 - Math.cos(a) * .026, Math.sin(a) * .022)], [.0022, .0036, .0028], i % 2 ? '#ff947c' : '#ffb59a', { n: 5 }); })); return done(L, .4, .01); })();
  FX.reef.rig = g => { const h = new THREE.Group(), m = new THREE.Mesh(charm(), SKINMAT); m.castShadow = true; m.userData.shared = true; h.position.set(-.04, .078, .0); h.scale.setScalar(1.1); h.add(m); g.add(h); g.userData.swing = h; Irons.rig(g, 'reef'); };
  /* knife: a wave-backed dive blade with a tiled fuller, a gold guard, a tiled handle and a ring */
  FX.breaker.parts = [
    oP(.0115, [[-.04, -.017], [-.04, .026], [-.07, .031], [-.085, .024], [-.102, .034], [-.118, .026], [-.136, .036], [-.153, .027], [-.172, .036], [-.19, .028], [-.225, .027], [-.262, .012], [-.29, -.006], [-.25, -.016], [-.2, -.0205], [-.12, -.02]], 's', 0, .004),
    oP(.0128, [[-.05, -.003], [-.05, .013], [-.2, .0155], [-.238, .006], [-.2, -.003]], 'c', 0, .001), oP(.05, [[-.034, -.03], [-.03, .0], [-.034, .036], [-.05, .044], [-.055, .036], [-.048, .0], [-.055, -.03], [-.05, -.038]], 'k', 0, .003), star(-.042, .002, .0125, .0535, 'y'),
    oP(.031, [[.088, -.019], [.088, .017], [.06, .021], [.03, .018], [0, .021], [-.034, .018], [-.034, -.014], [-.005, -.017], [.02, -.013], [.05, -.018]], 'c', 0, .007), ...[-.022, .03, .08].map(z => oP(.0335, [[z - .004, -.0185], [z - .004, .0215], [z + .004, .0215], [z + .004, -.0185]], 'a', 0, .002)),
    disc(.095, -.001, .0145, .014, 's', 0, 16, .002), disc(.097, -.001, .0085, .0155, 'k', 0, 14, .001), disc(.097, -.001, .0045, .0168, 'y', 0, 10, .001) ];
  extra('breaker', { embers: ['#1fb3bd', '#ff7a5e', '#f8d056'], C: { ...FX.breaker.C, y: '#f8d056' } });
}

/* ----- a kill with either weapon breaks them into tiles: they burst out, hang in the air, and rain down ----- */
const Shatter = {
  list: [], N: 150, geo: null, DUR: 2.1,
  start(e) {
    if (!this.geo) { this.geo = new THREE.BoxGeometry(1, 1, .32); this.mat = new THREE.MeshPhongMaterial({ shininess: 90, specular: '#8a8f92', emissive: '#0d2226' }); } const p = e.pos, m = new THREE.InstancedMesh(this.geo, this.mat, this.N), C = new THREE.Color(), B = [], y0 = p.y;
    for (let i = 0; i < this.N; i++) { const h = Math.random(), a = rand(TAU), r = (h > .82 ? .13 : h > .42 ? .24 : .15) * Math.sqrt(Math.random()), k = rand(.5, 2.1); m.setColorAt(i, C.set(pick(TILES))); B.push({ x: p.x + Math.cos(a) * r, y: p.y + .08 + h * 1.65, z: p.z + Math.sin(a) * r, vx: Math.cos(a) * k, vy: rand(.4, 2.6), vz: Math.sin(a) * k, a: rand(TAU), b: rand(TAU), s: rand(.06, .12), w: rand(3, 9) }); }
    m.frustumCulled = false; m.castShadow = true; const s = { m, B, t: 0, y0 }; this.list.push(s); if (this.list.length > 6) this.end(this.list.shift()); Game.scene.add(m); this.pose(s, 0); [1319, 1760, 2217, 2794].forEach((f, i) => Snd.tone(p, .13, .3, f, f * .98, 'triangle', i * .045)); Snd.noise(p, .4, .2, 5200, 1.6, 'highpass');
  },
  pose(s, dt) {
    const q = this.q ||= new THREE.Object3D(), hang = s.t > .28 && s.t < .8, out = clamp((this.DUR - s.t) / .5, 0, 1);
    s.B.forEach((b, i) => { if (dt) { const g = hang ? .8 : 9; b.vy -= g * dt; if (hang) { const d = Math.exp(-6 * dt); b.vx *= d; b.vy *= d; b.vz *= d; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const f = s.y0 + b.s * .2; if (b.y < f && b.vy < 0) { b.y = f; b.vy *= -.3; b.vx *= .45; b.vz *= .45; b.w *= .4; } b.a += b.w * dt; b.b += b.w * .7 * dt; } q.position.set(b.x, b.y, b.z); q.rotation.set(b.a, b.b, 0); q.scale.setScalar(Math.max(.0001, b.s * out * Math.min(1, s.t * 14 + .2))); q.updateMatrix(); s.m.setMatrixAt(i, q.matrix); }); s.m.instanceMatrix.needsUpdate = true;
  },
  tick(dt) { if (!this.list.length || !(dt > 0)) return; this.list = this.list.filter(s => { s.t += dt; if (s.t > this.DUR) { this.end(s); return false; } this.pose(s, Math.min(dt, .05)); return true; }); },
  end(s) { Game.scene.remove(s.m); s.m.dispose(); }, clear() { this.list.forEach(s => this.end(s)); this.list = []; },
  has(by, wid) { const g = by.cfg && by.cfg.guns && by.cfg.guns[wid]; return !!g && (g.fx === 'reef' || g.fx === 'breaker'); },
};
{ const { cleanRound, animate } = Game, { on, start } = Frosty; Frosty.on = function (by, wid, e) { return on.call(this, by, wid, e) || (by && by !== e && Shatter.has(by, wid) ? 'tiles' : false); }; Frosty.start = function (e) { return e.snow === 'tiles' ? Shatter.start(e) : start.call(this, e); }; Game.cleanRound = function () { Shatter.clear(); return cleanRound.apply(this, arguments); }; Game.animate = function (dt) { const r = animate.call(this, dt); Shatter.tick(dt); return r; }; }

/* ----- banner and calling card ----- */
{
  const pick2 = (L, h) => L[Math.floor(h * L.length)], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  BANNERS.reeftile = wideArt(Mosaic.art(480, 120, 40, 10, (x, y, h) => { const w = 58 + 9 * Math.sin(x / 34) + 4 * Math.sin(x / 13), d = Math.hypot(x - 372, y - 40); return y > w + 34 ? pick2(['#143a96', '#1c49b8', '#1b3f8f'], h) : y > w + 12 ? pick2(['#1c49b8', '#2f7fd0', '#1fb3bd'], h) : y > w ? pick2(['#1fb3bd', '#5fd6cf', '#fff3df'], h) : d < 25 ? pick2(['#f8d056', '#ffe08a'], h) : d < 40 ? pick2(['#ff7a5e', '#ff947c'], h) : pick2(['#ffb59a', '#ffc9ac', '#ff9d82'], h); }));
  const fish = (x, y, k, c, d) => `<g transform="translate(${x} ${y}) scale(${k})"><g fill="${c}" stroke="#f3ead6" stroke-width="1.200"><path d="M-22 0L-8-11 4-13 2 0z"/><path d="M4-13L18-8 26 0H2z" fill="${d}"/><path d="M-22 0L-8 11 4 13 2 0z" fill="${d}"/><path d="M4 13L18 8 26 0H2z"/><path d="M-22 0L-38-12-34 0-38 12z" fill="#f8d056"/></g><circle cx="15" cy="-3" r="2.600" fill="#12283a"/>${still ? '' : '<animateTransform attributeName="transform" additive="sum" type="translate" values="0 0;5 -4;10 0;5 4;0 0" dur="5s" repeatCount="indefinite"/>'}</g>`;
  CARDS.reefcard = wideArt(Mosaic.art(480, 120, 36, 9, (x, y, h) => { const ray = Math.sin(x / 22 - y / 40) > .55 && y < 80; return y > 98 + 7 * Math.sin(x / 25) ? pick2(['#f8d056', '#ffe08a', '#ffb59a'], h) : ray ? pick2(['#5fd6cf', '#8fe8df'], h) : y < 44 ? pick2(['#1fb3bd', '#2f9fd0'], h) : pick2(['#1c49b8', '#2f7fd0', '#1b6fb0'], h); }, `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#ff7a5e" stroke-width="7" d="M440 118V84M440 100l-15-18M440 94l15-20M425 82l-3-13M455 74l2-12"/><path stroke="#ff947c" stroke-width="5" d="M232 118V98M232 108l-9-11M232 105l9-12"/></g>` + fish(322, 52, 1.25, '#ff7a5e', '#ff947c') + fish(396, 34, .7, '#f8d056', '#ffe08a') + fish(264, 82, .6, '#5fd6cf', '#8fe8df'), still ? 0 : .3));
}

PRIZES.splice(PRIZES.findIndex(p => p.id === 'softie') + 1, 0, { id: 'calypso', n: 'Calypso', r: 'Legendary', o: 1.5, k: 'char', d: 'Reef diver in a mosaic-tiled swimsuit with side ties, a dive mask, a shell necklace and a tiled surfboard on her back' },
  { id: 'reef', n: 'Reef Mosaic', r: 'Legendary', o: 1.5, k: 'gun', d: 'Wasp SMG laid in glinting tiles with a shell charm, a porthole sight and turquoise traces. Kills shatter into mosaic' },
  { id: 'breaker', n: 'Tidebreaker', r: 'Legendary', o: 1.5, k: 'gun', d: 'Wave-backed dive knife for your knife slot, tiled along the blade and handle. Kills shatter into mosaic' });
PRIZES.splice(PRIZES.findIndex(p => p.id === 'erupt') + 1, 0, { id: 'reefcard', n: 'Coral Garden', r: 'Epic', o: 3, k: 'card', d: 'Animated calling card' });
PRIZES.splice(PRIZES.findIndex(p => p.id === 'vcross'), 0, { id: 'reeftile', n: 'Mosaic Bay', r: 'Rare', o: 2.5, k: 'banner', d: 'Profile banner' });
for (const id of ['koi', 'hazard', 'frost', 'vcross', 'vrose', 'tagrose', 'sheart', 'ssun', 'tagheart', 'hban', 'redmoon', 'wban', 'wpfp', 'skull', 'rose', 'bat', 'gum', 'sand', 'wcard', 'erupt']) PRIZES.find(p => p.id === id).o -= .5; // odds still add up to 100
