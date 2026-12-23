/* MapKit: the Hard Plastic map format. The studio and the game load this same file, so a map
   looks and collides the same in both. A map is a list of parts on an 88 x 72 grid of 1 m cells;
   each cell is one solid column from the ground up, plus at most one overhead beam (top at 5 m). */
window.MapKit = (() => {
  const W = 88, D = 72, N = W * D, STEP = .56, OVT = 5, MAXW = 84, MAXD = 68, MAXPARTS = 700, MAXH = 12, TAU = Math.PI * 2;
  const KINDS = [
    { n: 'Block' }, { n: 'Stairs' }, { n: 'Beam' }, { n: 'Cylinder' },
    { n: 'Bomb site A', zone: 'A', c: '#d4262c' }, { n: 'Bomb site B', zone: 'B', c: '#d4262c' },
    { n: 'Raider spawn', zone: 'atk', c: '#e0672b' }, { n: 'Warden spawn', zone: 'def', c: '#3aa8a4' },
  ];
  const MATS = ['Concrete', 'Brick', 'Plaster', 'Red container', 'Teal container', 'Yellow container', 'Wood crate', 'Kerb stone', 'Hazard metal', 'Plastic', 'Grass', 'Neon'];
  const HIT = [0, 1, 2, 3, 4, 5, 6, 7, 8, 2, 0, 8]; // how each material sounds and chips in the game
  const SKIES = {
    sunset: { n: 'Sunset', top: '#2f6f8f', mid: '#7fb0ae', low: '#f3c08c', hor: '#f08a5a', land: '#c98a68', far: '#d9926c', near: '#a8655a', fog: '#eeb48a', sky: '#cfe6f2', gnd: '#a8705a', hi: 2, sun: '#ffdcae', si: 3.1, disc: '255,240,200' },
    day: { n: 'Clear day', top: '#2c78c4', mid: '#6fb0e6', low: '#b9def2', hor: '#e2f1f4', land: '#a9b7a4', far: '#9dbccb', near: '#7596a6', fog: '#cfe6ee', sky: '#dcefff', gnd: '#8f8a78', hi: 2.2, sun: '#fff4dc', si: 3.2, disc: '255,255,240' },
    night: { n: 'Night', top: '#070b1c', mid: '#121c3d', low: '#28355f', hor: '#46507c', land: '#161a2b', far: '#1f2a4c', near: '#11172c', fog: '#1d2646', sky: '#8fa6e6', gnd: '#39406a', hi: 1.5, sun: '#b9ccff', si: 1.5, disc: '225,232,255' },
  };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; }, int = (v, a, b, d) => Math.round(num(v, a, b, d)), r2 = v => Math.round(v * 100) / 100;
  const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : '';
  const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);

  /* ----- format ----- */
  let nid = 1;
  function part(o) { // every value from outside is checked here
    const k = int(o.k, 0, KINDS.length - 1, 0), w = int(o.w, 1, W, 1), d = int(o.d, 1, D, 1);
    const p = { id: o.id || nid++, k, w, d, x: int(o.x, 0, W - w, 0), z: int(o.z, 0, D - d, 0), y: r2(num(o.y, 0, MAXH - .1, 0)), h: r2(num(o.h, .1, MAXH, 1)), m: int(o.m, 0, MATS.length - 1, 0), c: hex(o.c || ''), r: int(o.r, 0, 3, 0), n: text(o.n, 24), l: o.l ? 1 : 0 };
    if (p.id >= nid) nid = p.id + 1;
    if (k === 2) { p.y = clamp(p.y, 1.9, 4.8); p.h = r2(OVT - p.y); }
    return p;
  }
  function clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.p)) throw Error('This is not a Hard Plastic map.');
    if (o.p.length > MAXPARTS) throw Error(`This map has more than ${MAXPARTS} parts.`);
    return { n: text(o.n, 32) || 'Untitled map', w: int(o.w, 16, MAXW, 56), d: int(o.d, 16, MAXD, 44), sky: Object.hasOwn(SKIES, o.sky) ? o.sky : 'sunset', gm: int(o.gm, 0, MATS.length - 1, 0), gc: hex(o.gc || ''), p: o.p.map(q => part(Array.isArray(q) ? { k: q[0], x: q[1], z: q[2], w: q[3], d: q[4], y: q[5], h: q[6], m: q[7], c: q[8] ? '#' + q[8] : '', r: q[9], n: q[10] } : q)) };
  }
  const slim = m => ({ v: 1, n: m.n, w: m.w, d: m.d, sky: m.sky, gm: m.gm, gc: m.gc, p: m.p.map(p => { const a = [p.k, p.x, p.z, p.w, p.d, p.y, p.h, p.m, p.c ? p.c.slice(1) : 0, p.r, p.n || 0]; while (a.length > 8 && !a[a.length - 1]) a.pop(); return a; }) });
  const PRE = 'HPMAP1.';
  function encode(m) { const b = new TextEncoder().encode(JSON.stringify(slim(m))); let s = ''; for (const c of b) s += String.fromCharCode(c); return PRE + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function decode(s) { // a map code, or the text of a saved map file
    s = String(s || '').trim(); if (!s) throw Error('Paste a map code first.'); if (s.length > 400000) throw Error('That is too long to be a map.');
    if (s[0] === '{') { let o; try { o = JSON.parse(s); } catch (e) { throw Error('That file is damaged or incomplete.'); } if (typeof o.code === 'string') return decode(o.code); return clean(o); }
    s = s.replace(/\s+/g, ''); const i = s.indexOf(PRE); if (i < 0) throw Error('That is not a map code. A code starts with HPMAP1.');
    let o; try { const t = atob(s.slice(i + PRE.length).replace(/-/g, '+').replace(/_/g, '/')); o = JSON.parse(new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0)))); } catch (e) { throw Error('That code is incomplete. Copy the whole code and try again.'); }
    return clean(o);
  }
  const area = m => { const x = Math.floor((W - m.w) / 2), z = Math.floor((D - m.d) / 2); return { x0: x, z0: z, x1: x + m.w, z1: z + m.d }; };

  /* ----- parts to columns ----- */
  function rects(cells, key) { // merge a set of cells with equal keys into rectangles
    const out = [], left = new Set(cells); for (const i of [...cells].sort((a, b) => a - b)) {
      if (!left.has(i)) continue; const k = key(i), x = i % W, z = (i / W) | 0; let w = 1, d = 1; const same = (a, b) => a < W && b < D && left.has(a + b * W) && key(a + b * W) === k;
      while (same(x + w, z)) w++; grow: while (z + d < D) { for (let a = 0; a < w; a++) if (!same(x + a, z + d)) break grow; d++; }
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) left.delete(x + a + (z + b) * W); out.push([x, z, x + w, z + d, i]);
    } return out;
  }
  const isZone = p => p.k > 3;
  function cellsOf(p) {
    const L = []; for (let z = p.z; z < p.z + p.d; z++) for (let x = p.x; x < p.x + p.w; x++) { if (p.k === 3 && p.w > 2 && p.d > 2) { const a = (x + .5 - p.x - p.w / 2) / (p.w / 2), b = (z + .5 - p.z - p.d / 2) / (p.d / 2); if (a * a + b * b > 1) continue; } L.push(x + z * W); } return L;
  }
  function topOf(p, i) { // surface height a part gives to one of its cells
    if (p.k !== 1) return p.y + p.h; const x = i % W - p.x, z = ((i / W) | 0) - p.z, n = p.r % 2 ? p.w : p.d, s = [p.d - 1 - z, x, z, p.w - 1 - x][p.r]; return p.y + p.h * (s + 1) / n;
  }
  function compile(map, skip) {
    const A = area(map), TOP = new Float32Array(N), OV = new Float32Array(N), MT = new Uint8Array(N), ZONE = {}, parts = new Map(), out = [];
    const h01 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return s - Math.floor(s); };
    for (let i = 0; i < N; i++) { const x = i % W, z = (i / W) | 0; if (x >= A.x0 && x < A.x1 && z >= A.z0 && z < A.z1) { MT[i] = map.gm; continue; } const r = h01(Math.floor(x / 11), Math.floor(z / 9)); TOP[i] = 5 + Math.floor(r * 4) * 1.3; MT[i] = r > .5 ? 1 : 2; out.push(i); }
    const inside = i => { const x = i % W, z = (i / W) | 0; return x >= A.x0 && x < A.x1 && z >= A.z0 && z < A.z1; };
    const shell = rects(out, i => TOP[i] * 100 + MT[i]).map(r => ({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y0: 0, y1: TOP[r[4]], m: MT[r[4]] }));
    for (const p of map.p.map((p, i) => [p, i]).sort((a, b) => a[0].y - b[0].y || a[1] - b[1]).map(a => a[0])) {
      if (skip && skip.has(p.id)) continue; if (isZone(p)) { ZONE[KINDS[p.k].zone] = p; continue; }
      const cells = cellsOf(p).filter(inside); if (p.k === 2) { for (const i of cells) OV[i] = p.y; parts.set(p.id, { p, cells }); continue; }
      const lo = new Map(), seen = []; for (const i of cells) { const t = Math.min(MAXH, Math.round(topOf(p, i) * 1000) / 1000); if (t > TOP[i] + .001) { lo.set(i, [TOP[i], t]); seen.push(i); TOP[i] = t; MT[i] = p.m; } }
      const round = p.k === 3 && seen.length === cells.length && cells.length === cellsOf(p).length;
      parts.set(p.id, { p, boxes: round ? [{ round: 1, x0: p.x, z0: p.z, x1: p.x + p.w, z1: p.z + p.d, y0: Math.min(...seen.map(i => lo.get(i)[0])), y1: Math.min(MAXH, p.y + p.h), m: p.m, c: p.c }] : rects(seen, i => lo.get(i).join()).map(r => ({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y0: lo.get(r[4])[0], y1: lo.get(r[4])[1], m: p.m, c: p.c })) });
    }
    for (const e of parts.values()) if (e.p.k === 2) e.boxes = rects(e.cells.filter(i => TOP[i] < OV[i] && OV[i] === Math.fround(e.p.y)), () => 0).map(r => ({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y0: e.p.y, y1: OVT, m: e.p.m, c: e.p.c, under: 1 }));
    return { map, A, TOP, OV, MT, ZONE, parts, shell };
  }

  /* ----- walking ----- */
  const DIR4 = [1, -1, W, -W];
  function nav(C) { // cells that bots can walk to from the Raider spawn and back again
    const cost = new Float32Array(N); C.nav = cost; C.root = -1; const { TOP, OV, ZONE } = C, ok = i => TOP[i] <= 4.05 && !(OV[i] && TOP[i] < OV[i] && OV[i] - TOP[i] < 1.85); const inn = i => { const x = i % W, z = (i / W) | 0; return x > 0 && z > 0 && x < W - 1 && z < D - 1; };
    const z = ZONE.atk || ZONE.def; if (!z) return cost; const L = cellsOf(z).filter(i => inn(i) && ok(i)), mx = z.x + z.w / 2 - .5, mz = z.z + z.d / 2 - .5; L.sort((a, b) => TOP[a] - TOP[b] || Math.hypot(a % W - mx, ((a / W) | 0) - mz) - Math.hypot(b % W - mx, ((b / W) | 0) - mz)); if (!L.length) return cost; C.root = L[0];
    const flood = up => { const S = new Uint8Array(N), Q = [C.root]; S[C.root] = 1; while (Q.length) { const c = Q.pop(); for (const o of DIR4) { const n = c + o; if (S[n] || !inn(n) || !ok(n)) continue; const u = (TOP[n] - TOP[c]) * up; if (u > STEP || u < -4.4) continue; S[n] = 1; Q.push(n); } } return S; };
    const a = flood(1), b = flood(-1); for (let i = 0; i < N; i++) if (a[i] && b[i]) { let n = 0; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const j = i + q + r * W; if (!ok(j) || TOP[j] - TOP[i] > STEP) n++; } cost[i] = 1 + n * .35; } return cost;
  }
  function near(C, x, z, R = 8) { x = Math.floor(x); z = Math.floor(z); let b = -1, bd = 1e9; for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) { const X = x + r, Z = z + q; if (X < 0 || Z < 0 || X >= W || Z >= D || !C.nav[X + Z * W]) continue; const d = r * r + q * q; if (d < bd) { bd = d; b = X + Z * W; } } return b; }
  function path(C, s, e, pen) {
    if (s < 0 || e < 0) return []; const g = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), H = [[0, s]]; g[s] = 0;
    const push = n => { let i = H.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= n[0]) break; H[i] = H[p]; i = p; } H[i] = n; }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return r; };
    while (H.length) { const [f, c] = pop(); if (c === e) break; if (f > g[c]) continue; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const n = c + a + b * W; if (!C.nav[n] || C.TOP[n] - C.TOP[c] > STEP) continue; if (a && b && (!C.nav[c + a] || !C.nav[c + b * W])) continue; const v = g[c] + (C.nav[n] + (pen ? pen[n] : 0)) * (a && b ? 1.414 : 1); if (v < g[n] - 1e-6) { g[n] = v; from[n] = c; push([v, n]); } } }
    if (g[e] >= 1e9) return []; const P = []; for (let c = e; c >= 0; c = from[c]) P.push([c % W + .5, ((c / W) | 0) + .5]); return P.reverse();
  }
  function clear(C, ax, ay, az, bx, by, bz) { const l = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(l / .2); for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, c = Math.floor(x) + Math.floor(z) * W; if (C.TOP[c] > y || (C.OV[c] && C.TOP[c] < C.OV[c] && y > C.OV[c] && y < OVT)) return false; } return true; }

  /* ----- checks, and the plan the bots need ----- */
  function plan(C) {
    nav(C); const Z = C.ZONE, bad = [], note = [], P = { bad, note, bomb: true, paths: {}, routes: { A: [[], []], B: [[], []] }, hold: { A: [], B: [], M: [] }, spawn: {}, sites: {}, yaw: {}, cells: {} };
    const mid = p => ({ x: p.x + p.w / 2, z: p.z + p.d / 2 }), inZone = p => cellsOf(p).filter(i => C.nav[i]);
    for (const [k, n] of [['atk', 'Raider spawn'], ['def', 'Warden spawn']]) { if (!Z[k]) bad.push(`Add a ${n}.`); else if (!inZone(Z[k]).length) bad.push(k === 'def' && C.root >= 0 && Z.atk ? 'Bots can\'t walk between the two spawns.' : `The ${n} has no floor to stand on.`); }
    P.ok = !bad.length; for (const k of ['A', 'B']) { if (!Z[k]) note.push(`There is no bomb site ${k}.`); else if (Z[k].w < 4 || Z[k].d < 4) note.push(`Bomb site ${k} is too small. Make it at least 4 by 4.`); else if (P.ok && inZone(Z[k]).length < 8) note.push(`Bots can't walk to bomb site ${k}.`); }
    P.bomb = !note.length; const o = C.map.p.filter(p => p.x < C.A.x0 || p.z < C.A.z0 || p.x + p.w > C.A.x1 || p.z + p.d > C.A.z1).length; if (o) note.push(`${o === 1 ? '1 part is' : o + ' parts are'} partly outside the map. Anything outside is cut off.`);
    if (!P.ok) { P.bomb = false; return P; }
    for (const k of ['atk', 'def']) { const m = mid(Z[k]); P.spawn[k] = m; const L = inZone(Z[k]).sort((a, b) => Math.hypot(a % W + .5 - m.x, ((a / W) | 0) + .5 - m.z) - Math.hypot(b % W + .5 - m.x, ((b / W) | 0) + .5 - m.z)), pick = []; for (const gap of [2, 1.4, 1]) for (const i of L) if (pick.length < 10 && !pick.includes(i) && pick.every(j => Math.hypot(i % W - j % W, ((i / W) | 0) - ((j / W) | 0)) >= gap)) pick.push(i); P.cells[k] = pick; }
    const s = P.cells.atk[0], d = P.cells.def[0], cross = path(C, d, s); P.paths.M = cross; const face = (L, k) => { const a = L[0], b = L[Math.min(9, L.length - 1)] || a; P.yaw[k] = a ? Math.atan2(a[0] - b[0], a[1] - b[1]) : 0; };
    face(cross, 'def'); face(cross.slice().reverse(), 'atk'); const eye = i => [i % W + .5, C.TOP[i] + 1.5, ((i / W) | 0) + .5];
    if (clear(C, ...eye(s), ...eye(d))) note.push('The spawns can see each other. Put a wall or container between them.');
    const guard = (cx, cz, tx, tz, n, lo, hi) => { const L = [], t = near(C, tx, tz, 3), T = t < 0 ? null : eye(t); for (let i = 0; i < N; i++) { if (!C.nav[i]) continue; const x = i % W + .5, z = ((i / W) | 0) + .5, r = Math.hypot(x - cx, z - cz); if (r < lo || r > hi) continue; L.push([(T && clear(C, x, C.TOP[i] + 1.5, z, ...T) ? 0 : 8) - (C.nav[i] > 1 ? 3 : 0) + (i * 7919 % 97) / 60, x, z]); } L.sort((a, b) => a[0] - b[0]); const R = []; for (const [, x, z] of L) if (R.length < n && R.every(q => Math.hypot(q[0] - x, q[1] - z) > 3)) R.push([x, z, tx, tz]); return R; };
    const c = cross[cross.length >> 1] || [44, 36], far = cross[Math.min(cross.length - 1, (cross.length * .78) | 0)] || c; P.hold.M = guard(c[0], c[1], far[0], far[1], 3, 0, 7);
    if (P.bomb) for (const k of ['A', 'B']) {
      const z = Z[k], m = mid(z), goal = inZone(z).sort((a, b) => Math.hypot(a % W + .5 - m.x, ((a / W) | 0) + .5 - m.z) - Math.hypot(b % W + .5 - m.x, ((b / W) | 0) + .5 - m.z))[0], main = path(C, s, goal); P.sites[k] = { x0: z.x, z0: z.z, x1: z.x + z.w, z1: z.z + z.d, x: goal % W + .5, z: ((goal / W) | 0) + .5 };
      const pen = new Float32Array(N); main.forEach(([x, q], i) => { if (i < 10 || i > main.length - 10) return; for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) { const X = Math.floor(x) + a, Y = Math.floor(q) + b; if (X >= 0 && Y >= 0 && X < W && Y < D) pen[X + Y * W] = 5; } }); const alt = path(C, s, goal, pen), at = (L, t) => L[Math.floor((L.length - 1) * t)], gap = alt.filter(a => main.every(b => Math.hypot(a[0] - b[0], a[1] - b[1]) > 5)).length;
      P.routes[k] = [[at(main, .5)], gap > 6 ? [at(alt, .4), at(alt, .7)] : [at(main, .5)]]; P.paths[k] = main; if (gap > 6) P.paths[k + '2'] = alt; const look = main[Math.max(0, main.length - 14)]; P.hold[k] = guard(m.x, m.z, look[0], look[1], 5, 1.5, Math.max(z.w, z.d) / 2 + 5); if (!P.hold[k].length) P.hold[k] = [[P.sites[k].x, P.sites[k].z, look[0], look[1]]];
    } if (!P.hold.M.length) P.hold.M = [[c[0], c[1], far[0], far[1]]]; return P;
  }

  /* ----- visuals ----- */
  let TEX = null; const rnd = (a, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), shade = (c, k) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(c.slice(i, i + 2), 16) * k), 0, 255).toString(16).padStart(2, '0')).join('');
  function tex(w, h, fn, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  const speck = (x, w, h, n, a = .08) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; const s = rnd(1, 4); x.fillRect(rnd(w), rnd(h), s, s); } };
  function textures() { // [texture, metres it covers]; the last one is the plain side of plastic
    if (TEX) return TEX; const corr = col => tex(256, 256, x => { for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, shade(col, .72)); g.addColorStop(.3, shade(col, 1.12)); g.addColorStop(.6, col); g.addColorStop(1, shade(col, .72)); x.fillStyle = g; x.fillRect(i * 32, 0, 32, 256); } x.fillStyle = shade(col, .6); x.fillRect(0, 0, 256, 10); x.fillRect(0, 246, 256, 10); speck(x, 256, 256, 500, .06); });
    const L = [
      [tex(512, 512, x => { x.fillStyle = '#b7a48f'; x.fillRect(0, 0, 512, 512); speck(x, 512, 512, 5000, .05); x.strokeStyle = 'rgba(60,40,30,.28)'; x.lineWidth = 4; x.strokeRect(0, 0, 256, 256); x.strokeRect(256, 256, 256, 256); x.strokeRect(0, 0, 512, 512); }), 4],
      [tex(256, 256, x => { x.fillStyle = '#c9a78e'; x.fillRect(0, 0, 256, 256); const B = ['#a8513a', '#b25a40', '#9b4833', '#b96648', '#a34f3c']; for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { x.fillStyle = B[Math.floor(rnd(5))]; x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } speck(x, 256, 256, 900, .05); }), 2],
      [tex(256, 256, x => { x.fillStyle = '#e3cba8'; x.fillRect(0, 0, 256, 256); speck(x, 256, 256, 1800, .035); x.fillStyle = 'rgba(120,70,40,.10)'; for (let i = 0; i < 8; i++) x.fillRect(rnd(256), 0, rnd(4, 18), rnd(60, 256)); }), 4],
      [corr('#b32d25'), 2.7], [corr('#2b7f80'), 2.7], [corr('#d99a2b'), 2.7],
      [tex(256, 256, x => { x.fillStyle = '#b98a52'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 6; i++) { x.fillStyle = shade('#b98a52', rnd(.86, 1.1)); x.fillRect(0, i * 43, 256, 41); } x.fillStyle = '#8b6236'; x.fillRect(0, 0, 256, 26); x.fillRect(0, 230, 256, 26); x.fillRect(0, 0, 26, 256); x.fillRect(230, 0, 26, 256); x.save(); x.translate(128, 128); x.rotate(-.78); x.fillRect(-150, -13, 300, 26); x.restore(); speck(x, 256, 256, 700, .06); }), 1],
      [tex(128, 128, x => { x.fillStyle = '#a99c8b'; x.fillRect(0, 0, 128, 128); speck(x, 128, 128, 600, .06); }), 2],
      [tex(128, 128, x => { x.fillStyle = '#4a4442'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d99a2b'; for (let i = -2; i < 5; i++) { x.beginPath(); x.moveTo(i * 40, 128); x.lineTo(i * 40 + 20, 128); x.lineTo(i * 40 + 60, 88); x.lineTo(i * 40 + 40, 88); x.fill(); } }), 2],
      [tex(128, 128, x => { x.fillStyle = '#eceae6'; x.fillRect(0, 0, 128, 128); for (const [a, b] of [[32, 32], [96, 32], [32, 96], [96, 96]]) { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.arc(a + 2, b + 4, 20, 0, TAU); x.fill(); x.fillStyle = '#f7f5f1'; x.beginPath(); x.arc(a, b, 20, 0, TAU); x.fill(); } }), 1],
      [tex(256, 256, x => { x.fillStyle = '#6f9145'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = ['#5f8139', '#7da150', '#688a40', '#8aac59'][i % 4]; x.fillRect(rnd(256), rnd(256), 2, rnd(3, 8)); } }), 3],
      [tex(8, 8, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 8, 8); }), 1], [tex(64, 64, x => { x.fillStyle = '#eceae6'; x.fillRect(0, 0, 64, 64); speck(x, 64, 64, 60, .02); }), 1],
    ]; TEX = L.map((t, i) => ({ t: t[0], s: t[1], m: i === 11 ? new THREE.MeshBasicMaterial({ map: t[0], vertexColors: true }) : new THREE.MeshLambertMaterial({ map: t[0], vertexColors: true }) })); return TEX;
  }
  const _c = window.THREE ? new THREE.Color() : null;
  function mesh(boxes) { // one mesh for any number of boxes, grouped by material
    const T = textures(), buf = T.map(() => null), P = [], Nn = [], U = [], K = []; const B = m => buf[m] ||= [];
    const quad = (m, col, a, b, c, d, n, uv, k0 = 1, k1 = 1) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { const q = n[i] && n[i].length ? n[i] : n; Nn.push(q[0], q[1], q[2]); } for (const v of uv) U.push(v / T[m].s); for (const k of [k0, k0, k1, k1]) K.push(col[0] * k, col[1] * k, col[2] * k); B(m).push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const b of boxes) {
      const { x0, z0, x1, z1, y0, y1, m } = b, sm = m === 9 ? 12 : m, w = x1 - x0, d = z1 - z0, lo = y0 > 0 || m === 11 ? 1 : .62; let col = [1, 1, 1]; if (b.c) { _c.set(b.c); col = [_c.r, _c.g, _c.b]; }
      if (b.round) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = 24, pt = i => [Math.cos(i / n * TAU), Math.sin(i / n * TAU)], per = Math.max(1, Math.round((w + d) * .8)) * (m === 6 ? 1 : 1); for (let i = 0; i < n; i++) { const p = pt(i + 1), q = pt(i), A = [cx + p[0] * w / 2, cz + p[1] * d / 2], E = [cx + q[0] * w / 2, cz + q[1] * d / 2], u = per * i / n, v = per * (i + 1) / n, np = [p[0], 0, p[1]], nq = [q[0], 0, q[1]]; quad(sm, col, [A[0], y0, A[1]], [E[0], y0, E[1]], [E[0], y1, E[1]], [A[0], y1, A[1]], [np, nq, nq, np], [u, y0, v, y0, v, y1, u, y1], lo); quad(m, col, [A[0], y1, A[1]], [E[0], y1, E[1]], [cx, y1, cz], [cx, y1, cz], [0, 1, 0], [A[0], -A[1], E[0], -E[1], cx, -cz, cx, -cz]); } continue; }
      const S = L => m === 6 ? [0, 0, Math.max(1, Math.round(L)), 0, Math.max(1, Math.round(L)), Math.max(1, Math.round(y1 - y0)), 0, Math.max(1, Math.round(y1 - y0))] : [0, y0, L, y0, L, y1, 0, y1];
      if (y1 > y0) { quad(sm, col, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], S(w), lo); quad(sm, col, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], S(w), lo); quad(sm, col, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], S(d), lo); quad(sm, col, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], S(d), lo); }
      quad(m, col, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0]); if (b.under) quad(sm, col, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [x0, z0, x1, z0, x1, z1, x0, z1], .6, .6);
    }
    const g = new THREE.BufferGeometry(), I = [], M = []; buf.forEach((L, m) => { if (!L) return; g.addGroup(I.length, L.length, M.length); for (const i of L) I.push(i); M.push(T[m].m); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const o = new THREE.Mesh(g, M); o.castShadow = o.receiveShadow = true; return o;
  }
  const ground = C => ({ x0: C.A.x0, z0: C.A.z0, x1: C.A.x1, z1: C.A.z1, y0: 0, y1: 0, m: C.map.gm, c: C.map.gc });
  let winM = null;
  function trim(C) { // wall caps, beam edges and windows: looks only
    const { TOP, OV } = C, all = [...Array(N).keys()], L = []; for (const r of rects(all.filter(i => TOP[i] >= 5), i => TOP[i])) { const t = TOP[r[4]]; L.push({ x0: r[0] - .12, z0: r[1] - .12, x1: r[2] + .12, z1: r[3] + .12, y0: t, y1: t + .22, m: 7, under: 1 }); } for (const r of rects(all.filter(i => OV[i] && TOP[i] < OV[i]), i => OV[i])) { const o = OV[r[4]]; L.push({ x0: r[0] - .06, z0: r[1] - .06, x1: r[2] + .06, z1: r[3] + .06, y0: o, y1: o + .3, m: 8, under: 1 }); }
    const g = new THREE.Group(); if (L.length) g.add(mesh(L)); const wins = [], MT = C.MT; for (let z = 2; z < D - 2; z++) for (let x = 2; x < W - 2; x++) { const i = x + z * W; if (TOP[i] < 6.3 || MT[i] < 1 || MT[i] > 2) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = i + a + b * W, s = a ? W : 1; if (TOP[j] < 3 && !OV[j] && (a ? z : x) % 5 === 2 && TOP[i + s] >= 6.3 && TOP[i - s] >= 6.3) wins.push([x + .5 + a * .515, TOP[i] - 1.7, z + .5 + b * .515, a ? a * Math.PI / 2 : b > 0 ? 0 : Math.PI]); } }
    if (wins.length) { winM ||= new THREE.MeshLambertMaterial({ map: tex(128, 160, c => { c.fillStyle = '#6e5445'; c.fillRect(0, 0, 128, 160); c.fillStyle = '#243d45'; c.fillRect(10, 10, 108, 140); c.fillStyle = '#f0a266'; c.beginPath(); c.moveTo(10, 90); c.lineTo(118, 30); c.lineTo(118, 60); c.lineTo(10, 124); c.fill(); c.fillStyle = '#6e5445'; c.fillRect(60, 10, 8, 140); c.fillRect(10, 74, 108, 8); }, false) }); const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 1.5), winM, wins.length), o = new THREE.Object3D(); wins.forEach((w, i) => { o.position.set(w[0], w[1], w[2]); o.rotation.y = w[3]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; g.add(im); } return g;
  }
  const letM = {}; const letter = t => letM[t] ||= new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: tex(256, 256, c => { c.fillStyle = '#b5121b'; c.font = '900 210px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 128, 138); }, false) });
  function letters(C) { const g = new THREE.Group(); for (const k of ['A', 'B']) { const p = C.ZONE[k]; if (!p) continue; const s = Math.min(5, p.w, p.d), x = p.x + p.w / 2, z = p.z + p.d / 2; let t = 0; for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) t = Math.max(t, C.TOP[Math.floor(x + a + .5) + Math.floor(z + b + .5) * W]); const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), letter(k)); m.rotation.x = -Math.PI / 2; m.position.set(x, t + .015, z); g.add(m); } return g; }
  function sky(id) {
    const s = SKIES[id]; const m = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: tex(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h * .52); g.addColorStop(0, s.top); g.addColorStop(.45, s.mid); g.addColorStop(.75, s.low); g.addColorStop(1, s.hor); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = s.land; x.fillRect(0, h * .52, w, h);
      if (id === 'night') for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${rnd(.2, .9)})`; x.fillRect(rnd(w), rnd(h * .44), 1.4, 1.4); } const r = id === 'night' ? 60 : 165, sg = x.createRadialGradient(w * .12, h * .35, 5, w * .12, h * .35, r); sg.addColorStop(0, `rgba(${s.disc},1)`); sg.addColorStop(id === 'night' ? .22 : .12, `rgba(${s.disc},.8)`); sg.addColorStop(id === 'night' ? .26 : .3, `rgba(${s.disc},.18)`); sg.addColorStop(1, `rgba(${s.disc},0)`); x.fillStyle = sg; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) { const cx = rnd(w), cy = rnd(h * .16, h * .42); for (let j = 0; j < 9; j++) { x.fillStyle = `rgba(${s.disc},${id === 'night' ? .02 : .1})`; x.beginPath(); x.ellipse(cx + rnd(-55, 55), cy + rnd(-5, 5), rnd(20, 60), rnd(3, 8), 0, 0, TAU); x.fill(); } } for (const [c, a, b] of [[s.far, 15, 40], [s.near, 7, 27]]) { x.fillStyle = c; for (let i = 0; i < w;) { const bw = rnd(9, 30), bh = rnd(a, b); x.fillRect(i, h * .515 - bh, bw + 1, bh + 10); i += bw; } }
    }, false) })); m.position.set(W / 2, 0, D / 2); return m;
  }
  function world(C) { const g = new THREE.Group(), L = [ground(C), ...C.shell]; for (const e of C.parts.values()) L.push(...e.boxes); g.add(mesh(L), trim(C), letters(C), sky(C.map.sky)); return g; }
  function free(g) { g.parent && g.parent.remove(g); g.traverse(o => { o.geometry && o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material.side === THREE.BackSide) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
  function radar(C, k = 2) { // top-down picture, k pixels a metre
    const c = document.createElement('canvas'); c.width = W * k; c.height = D * k; const x = c.getContext('2d'); for (let i = 0; i < N; i++) { const h = C.TOP[i]; if (h >= 5) continue; x.fillStyle = h > 1.02 ? '#8d6a45' : h > 0 ? '#cdb9a0' : '#a8967f'; x.fillRect(i % W * k, ((i / W) | 0) * k, k, k); }
    x.font = `900 ${9 * k}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const z of ['A', 'B']) { const p = C.ZONE[z]; if (p) { x.fillStyle = '#b5121b'; x.fillText(z, (p.x + p.w / 2) * k, (p.z + p.d / 2) * k); } } return c;
  }
  return { W, D, STEP, OVT, MAXW, MAXD, MAXPARTS, MAXH, KINDS, MATS, HIT, SKIES, part, clean, slim, encode, decode, area, compile, nav, near, path, plan, mesh, trim, letters, letter, sky, world, ground, free, radar, textures, isZone, cellsOf, tex, clamp, r2 };
})();
