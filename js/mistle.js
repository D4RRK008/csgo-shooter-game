/* Mistletoxic: a goth in a red reindeer sweater that has slipped off her shoulders, over a black bikini. Long black layered hair, dark lips,
   a nose ring, a choker with a silver cross, and black stockings with bows. */
outfit('fairisle', 'Reindeer sweater', { female: 1, bare: 1,
  torso(x, c, side) { wipe(x, c.skin); x.fillStyle = c.shirtC; if (side === 'front') for (const q of [40, 88]) { x.beginPath(); x.moveTo(q, 20); x.lineTo(q - 22, 60); x.lineTo(q + 22, 60); x.fill(); } x.fillRect(0, 58, 128, 5); x.fillRect(0, 106, 128, 22); if (side === 'back') { x.fillStyle = c.shirtC2; x.fillRect(0, 34, 128, 74); x.fillStyle = '#e9dcd8'; for (const y of [52, 88]) for (let i = 0; i < 16; i++) x.fillRect(i * 8, y + (i % 2) * 4, 5, 4); } },
  arm(x, c) { wipe(x, c.shirtC2); x.fillStyle = c.skin; x.fillRect(0, 0, 128, 30); x.fillStyle = '#e9dcd8'; for (const y of [44, 70, 96]) for (let i = 0; i < 16; i++) x.fillRect(i * 8, y + (i % 2) * 4, 5, 4); },
  leg(x, c) { wipe(x, c.skin); x.fillStyle = c.pantsC; x.fillRect(0, 0, 128, 12); x.fillStyle = '#231c24'; x.fillRect(0, 50, 128, 78); x.fillStyle = c.pantsC; x.fillRect(0, 46, 128, 8); } });
/* the knitting pattern, one letter a stitch: every row here goes round a sleeve or across the back */
const Knit = {
  deer: ['.....#.#..', '....#.#.#.', '.....###..', '......###.', '#....##...', '.########.', '.#######..', '.#######..', '.#.#..#.#.', '#..#..#..#', '#.#...#...'],
  flake: ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....'], star: ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'],
  at(P, i, j) { return i >= 0 && i < P.length && P[i][j] === '#'; },
  /* row i from the top, stitch j of n round. Bands: snowflakes, a zigzag, reindeer, a zigzag, small stars */
  on(i, j, n) {
    const r = ((i % 36) + 36) % 36, half = n / 2, m = j % half, zig = q => (q === 0 && j % 4 !== 1) || (q === 1 && j % 2 === 0) || (q === 2 && j % 4 !== 3); if (r < 9) return this.at(this.flake, r, Math.round(m - half / 2 + 4)); if (r >= 10 && r < 13) return zig(r - 10); if (r >= 14 && r < 25) return this.at(this.deer, r - 14, Math.round(m - half / 2 + 5)); if (r >= 26 && r < 29) return zig(r - 26); if (r >= 30 && r < 35) return this.at(this.star, r - 30, j % 8 - 1); return false;
  },
};
Sculpted.looks.fairisle = (c, W, M) => {
  const k = Kit(c, W, M), { V, X } = k, { at, pt, skin, shell, tube, curve, lock, bx, paint, poly, done, RAD } = Clay, T = W.t, B = c.shirtC, R = c.shirtC2, WH = '#e6d8d6', S = '#b9bcc6', DK = '#0e0c11', NY = '#292129';
  const sd = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }, sp = (F, y, a, o) => { const r = at(F, y); r[0] = y; return pt(r, a, o); }, Q = (y, a, o) => lobes(sp(T, y, a, o)), ball = (r, col, n = 1) => paint(new THREE.IcosahedronGeometry(r, n), col);
  const bow = (v, out, z, col) => { const side = V(-out.z, 0, out.x), q = (x, y, o) => v.clone().addScaledVector(side, x * z).add(V(0, y * z, 0)).addScaledVector(out, o * z), L = [bx(.013 * z, .017 * z, .012 * z, 0, 0, 0, tone(col, 1.3), 0, 0, 0, .003).translate(...q(0, 0, .009).toArray())]; for (const s of [-1, 1]) L.push(lock([q(0, 0, .006), q(s * .02, .006, .015), q(s * .038, .008, .013), q(s * .05, .005, .008)], .021 * z, tone(col, 1.15), { seg: 6, pw: 6, thick: .5, up: out }), lock([q(0, -.004, .006), q(s * .015, -.034, .013), q(s * .03, -.078, .009)], .0115 * z, col, { seg: 5, pw: 6, thick: .4, up: out })); return L; };
  const knit = (i, j, n, o = 0) => tone(Knit.on(i + o, j, n) ? WH : R, .84 + sd(i * 37 + j * 5) * .16 + (j % 2) * .05), rib = (i, j) => tone(R, j % 2 ? .95 : .62);
  k.top(c.skin, { off: 0, amp: 0, soft: .75, n: 26, rows: 24 });

  // bikini: lined triangle cups, thin ties to the neck and round the back
  for (const s of [-1, 1]) {
    const E = row(10, i => { const u = i / 9; return row(13, j => { const q = j / 12 * 2 - 1, a = s * lerp(33, 30, u) + q * lerp(29, 4.5, Math.pow(u, .85)); return Q(lerp(.316, .508, u) + (1 - u) * q * q * .012, a, .0095 - (Math.abs(q) === 1 || !i ? .003 : 0)); }); });
    X.push(skin(E, B), tube([...E.map(r => r[0]), ...E[9].slice(1, -1), ...E.slice().reverse().map(r => r[12])], .003, DK, { n: 5 }), tube(curve([Q(.505, s * 30, .01), Q(.548, s * 33, .01), V(s * .066, .608, -.018), V(s * .052, .632, .045), V(0, .632, .072)], 16), .0032, DK, { n: 5 }));
  }
  X.push(tube(row(37, i => Q(.319, i * 10, .008)), .0036, DK, { n: 5 }));
  const suit = (F, lo, hi, off, n, m) => skin(row(m + 1, i => row(n, j => { const a = j / n * 360; return sp(F, lerp(lo(a), hi(a), i / m), a, off - (i === m ? .006 : 0)); })), B, { wrap: 1, cap: 0 });
  k.hips(B, .007); X.push(suit(T, () => -.005, () => .066, .0085, 34, 5)); for (const s of [-1, 1]) { X.push(tube(row(13, i => { const u = i / 12; return sp(T, lerp(.062, .112, Math.sin(u * Math.PI / 2)), s * lerp(22, 90, u), .006); }), .003, DK, { n: 5 }), tube(row(13, i => { const u = i / 12; return sp(T, lerp(.112, .062, 1 - Math.cos(u * Math.PI / 2)), s * lerp(90, 158, u), .006); }), .003, DK, { n: 5 })); }
  { const v = sp(T, .165, 0, .002); X.push(ball(.0036, tone(c.skin, .6), 2).scale(.7, 1.5, .5).translate(v.x, v.y, v.z)); }
  // choker with a buckle plate and a silver cross
  X.push(...shell(T, .6, .63, .0045, .006, DK, { n: 24 })); { const v = sp(T, .612, 0, .013), y = v.y - .062; X.push(bx(.02, .019, .005, v.x, v.y, v.z, '#2b2830', 0, 0, 0, .002), ...[-1, 1].map(s => ball(.0022, S).translate(v.x + s * .0065, v.y, v.z - .0035)), paint(new THREE.TorusGeometry(.0062, .0015, 6, 14), S).translate(v.x, v.y - .016, v.z - .004), paint(new THREE.TorusGeometry(.0045, .0013, 6, 12), S).rotateY(Math.PI / 2).translate(v.x, v.y - .026, v.z - .005)); const w = lobes(V(0, y, v.z)), z = Math.min(v.z, sp(T, y, 0, .012).z) - .003; X.push(bx(.0062, .054, .0055, 0, y + .004, z, S, 0, 0, 0, .0015), bx(.03, .0062, .0055, 0, y + .012, z, S, 0, 0, 0, .0015), ...[[0, -.024], [-.016, .012], [.016, .012]].map(([a, b]) => ball(.0044, S).scale(1, 1, .7).translate(a, y + b, z))); }

  // the sweater, slipped off her shoulders: a loose panel across her back with a ribbed collar and hem
  { const a0 = 96, a1 = 264, N = 60, H = 50, lo = a => .075 - .012 * Math.sin((a - 180) * RAD * 2), hi = a => .425 - .06 * Math.cos((a - 180) * RAD * .95), P = (o, y0, y1, m) => row(m + 1, i => row(N + 1, j => { const a = lerp(a0, a1, j / N), u = i / m, y = lerp(y0(a), y1(a), u), e = 1 - Math.pow(Math.abs(a - 180) / 84, 6), v = sp(T, y, a, .006 + o + (.026 + .007 * Math.sin(y * 34 + a * .05) + .005 * Math.sin(a * .16)) * e); return v; }));
    const G = P(0, lo, hi, H); M.torso.push(done([skin(G, (i, j) => knit(H - i, j, N, 2)), skin(P(-.005, lo, hi, 10), tone(R, .5), { flip: 1 }), skin(P(.0075, a => lo(a) - .034, a => lo(a) + .006, 3), rib), skin(P(.0105, a => hi(a) - .008, a => hi(a) + .036, 3), rib), skin(P(.003, a => hi(a) - .008, a => hi(a) + .035, 2), tone(R, .5), { flip: 1 })], .75, .03)); }

  k.sides((s, n) => {
    k.arm(s, null, null, { off: 0, amp: 0, soft: .75 }); k.hand(s, c.skin);
    // big slouchy sleeves, one stitch to a square
    const sleeve = (F, y0, y1, m, off, o) => { const N = 48; return skin(row(m + 1, i => row(N, j => { const u = i / m, y = lerp(y0, y1, u), a = j / N * 360; return sp(F, y, a, off(u) + .0065 * Math.sin(y * 56 + s * 1.3 + Math.cos(a * RAD) * 1.2)); })), (i, j) => knit(m - i, j, N, o), { wrap: 1, cap: 0 }); };
    const ring = (F, y0, y1, o0, o1, m = 4) => [skin(row(m + 1, i => row(36, j => { const u = i / m; return sp(F, lerp(y0, y1, u), j / 36 * 360, lerp(o0, o1, u) + Math.sin(u * Math.PI) * .004 + (j % 2) * .0018); })), rib, { wrap: 1, cap: 0 })];
    M['arm' + n].push(done([sleeve(W.a, -.305, -.115, 27, u => .03 + .01 * Math.sin(u * Math.PI), 13), ...ring(W.a, -.128, -.086, .037, .029), ...ring(W.a, -.09, -.086, .029, .004, 1)], .7, .03));
    M['fore' + n].push(done([sleeve(W.f, -.236, .03, 38, u => .028 + .014 * Math.sin(u * Math.PI), s > 0 ? 13 : 9), ...ring(W.f, -.3, -.228, .0235, .031), ...ring(W.f, -.3, -.298, .003, .0235, 1)], .7, .03));
    // sheer black stockings with a wide band and a satin bow
    k.leg(s, (i, j) => i < 9 || i > 16 ? (i > 16 ? B : near(NY, i * 3 + j, .05)) : c.skin, (i, j) => near(NY, i * 5 + j, .05), { off: 0, amp: 0, soft: .75, n: 20, rows: 20 });
    const cut = a => { const o = Math.cos((a - s * 90) * RAD), b = Math.max(0, -Math.cos(a * RAD)); return -.058 + o * .062 - b * .024; };
    M['leg' + n].push(done([suit(W.l, cut, () => .045, .0075, 30, 5), tube(row(41, i => sp(W.l, cut(i * 9), i * 9, .008)), .0026, DK, { n: 4 })], .5, .02));
    const a = s * 6 * RAD; M['leg' + n].push(done([...shell(W.l, -.27, -.226, .004, .006, B, { n: 24, rows: 2 }), ...[-.27, -.226].map(y => tube(row(25, i => sp(W.l, y, i * 15, .0095)), .0026, DK, { n: 4 })), ...bow(sp(W.l, -.246, s * 6, .013), V(Math.sin(a), 0, -Math.cos(a)), 1.15, '#1d1920')], .4, .02));
    const b = sculptBoot(W, c.shoesC, { h: -.25, lace: '#3a343f', sole: DK, side: s, bulk: .007, plat: .032, straps: [-.31, -.27], metal: S }); M['shin' + n].push(done(b.shaft, .2, .04)); M['foot' + n].push(b.foot);
  });

  // face: heavy smoky lids, near-black lips, a ring through the nose
  const H = animeHead(c, W, { lip: '#2e1019', sly: '#4a2a3a' }), HL = [], K = c.hairC, out = a => V(Math.sin(a * RAD), .15, -Math.cos(a * RAD)), mk = (P, col, o) => poly(P.map(([x, t]) => [x, HY(t)]), H.zAt, col, o || .0022), marks = [];
  for (const s of [-1, 1]) marks.push(mk([[s * .064, .49], [s * .081, .555], [s * .069, .468]], DK, .0042), mk([[s * .02, .618], [s * .048, .662], [s * .074, .642], [s * .048, .676], [s * .02, .642]], '#241e28', .0032));
  { const y = HY(.3), z = H.zAt(0, HY(.335)); marks.push(paint(new THREE.TorusGeometry(.0052, .0011, 6, 18, Math.PI * 1.5), S).rotateZ(-Math.PI * 1.25).translate(0, y, z - .0035), ...[-1, 1].map(s => ball(.0017, S).translate(s * .0037, y + .0037, z - .0035))); }
  // hair: long black layers with a messy fringe
  const line = a => { const q = Math.abs(a); return q < 46 ? .82 : q < 74 ? lerp(.82, .5, (q - 46) / 28) : q < 100 ? lerp(.5, .3, (q - 74) / 26) : .06; }, A = row(25, i => -180 + i * 15);
  HL.push(skin(row(6, r => A.map(a => H.hp(a, lerp(line(a), 1, Math.pow(r / 5, .8)), r ? .013 : .002))), (i, j) => tone(K, .8 + sd(i * 31 + j) * .2), { wrap: 0 }));
  const strand = (P, w, i, o = {}) => HL.push(lock(P, w, tone(K, .82 + sd(i) * .5), { up: out(o.a || 0), seg: 8, pw: 2.4, thick: .42, ...o })), wisp = (P, am, ph) => { const q = curve(P, 14); return q.map((v, i) => { const u = i / (q.length - 1), g = am * u; return v.clone().add(V(Math.sin(ph + u * 7) * g, 0, Math.cos(ph + u * 6) * g * .7)); }); }, part = 8;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = part + s * (5 + i * 11), t = .5 + sd(i + s * 9) * .06 - i * .035; strand([H.hp(part, .995, .017), H.hp(part + s * (4 + i * 9), .87, .035), H.hp(a, .7, .038), H.hp(a - s * 3, t, .028)], .0195, i + s * 7, { a, pw: 3.4 }); }
  for (const s of [-1, 1]) for (const [i, a, e] of [[0, 60, -.1], [1, 68, -.2], [2, 78, -.27], [3, 90, -.3], [4, 100, -.31]]) strand(wisp([H.hp(s * a, .9, .018), H.hp(s * a, .56, .036), H.hp(s * (a - 2), .26, .036), V(s * (.108 + i * .006), -.01, -.055 + i * .024), V(s * (.112 + i * .007), e * .6, -.092 + i * .038), V(s * (.1 + i * .01), e, -.098 + i * .046)], .016, i * 1.7 + s), .021, 20 + i + s * 3, { a: s * a, seg: 14, pw: 5 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const u = (i + (r % 2) * .5) / 13.5 * 2 - 1, a = 180 + u * 88, e = -.56 + r * .1 + Math.abs(u) * .07 + sd(i + r * 17) * .07, f = r > 1 ? .012 : 0; strand(wisp([H.hp(a, .97 - r * .05, .013 + r * .008), H.hp(a, .62, .031 + r * .008), H.hp(a, .3, .034 + r * .008 + f), V(-u * .16, .02, .122 - u * u * .07 + r * .012), V(-u * .175, e * .45, .16 - u * u * .06 + r * .012), V(-u * .16, e, .168 - u * u * .05 + r * .012)], .022, i * 2.1 + r), .03, 40 + i + r * 20, { a, seg: 14, pw: 4 }); }
  for (let i = 0; i < 22; i++) { const a = (i / 22 * 2 - 1) * 172 + 8, e = .1 + sd(i * 7) * .3, o = .05 + sd(i * 3) * .035; if (Math.abs(a) < 40) continue; strand([H.hp(a * .9, .93, .02), H.hp(a, .66, .04), H.hp(a + 4, e + .12, .044), H.hp(a + 9, e - .1, o + .015)], .0125, 120 + i, { a, seg: 9, pw: 2 }); }
  for (const q of [...H.list, done(HL, .35, .04), done(marks, 0, .01)]) M.head.push(q.scale(1.07, 1.07, 1.07)); k.finish(.1);
};
CHARS.mistle = { bg: '#2a0a12', make: () => Object.assign(cloneCfg(DEFAULTS.female), { height: 1.04, skin: '#cfc1c9', face: 'smirk', eyes: '#8fa0b4', hair: 'long', hairC: '#1c1822', shirt: 'fairisle', shirtC: '#17141a', shirtC2: '#8f1327', pants: 'fairisle', pantsC: '#17141a', shoesC: '#151217', gloves: 'none', hat: 'none', hatC: '#17141a', back: 'none', gun: '#a5182c' }) };
PRIZES.splice(PRIZES.findIndex(p => p.id === 'ruby'), 0, { id: 'mistle', n: 'Mistletoxic', r: 'Legendary', o: 1, k: 'char', s: 'x', wait: 1, d: 'Goth with long black hair, a silver cross and a nose ring, in a reindeer sweater slipped off her shoulders, a black bikini and stockings with bows' });
