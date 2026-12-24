/* The Depot: a 1 m height grid drives collision, bullets, sight lines and pathfinding. */
let MW = 88, MH = 72, HT = new Float32Array(MW * MH), OV = new Float32Array(MW * MH), MT = new Uint8Array(MW * MH);
const STEP = .56, OVT = 5; // tallest step a body walks up; top of every overhead beam
const SITES = { A: { x0: 66, z0: 9, x1: 78, z1: 19, x: 72, z: 14 }, B: { x0: 7, z0: 10, x1: 18, z1: 20, x: 12.5, z: 15 } };
const SPAWN = { atk: { x: 44, z: 65 }, def: { x: 44, z: 8 } };
const ROUTES = { A: [[[78, 60], [78, 40]], [[44, 46], [56, 34.5], [64.5, 30]]], B: [[[20, 64], [9.5, 52], [14, 40]], [[44, 46], [44, 22], [30, 22]]] };
const HOLD = { A: [[64, 8, 78, 26], [81, 12, 78, 26], [69, 21, 64, 30], [58, 9, 70, 16]], B: [[22, 9, 14, 26], [6, 23, 24, 22], [20, 18, 14, 27], [29, 9, 14, 16]], M: [[41.5, 16.5, 41.5, 40], [46.5, 24, 44, 44]] };
// materials: 0 concrete floor, 1 brick, 2 plaster, 3 red box, 4 teal box, 5 yellow box, 6 wood crate, 7 kerb, 8 dark metal
(function layout() {
  const h01 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return s - Math.floor(s); };
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) { const i = x + z * MW, r = h01(Math.floor(x / 11), Math.floor(z / 9)); HT[i] = 5 + Math.floor(r * 4) * 1.3; MT[i] = r > .5 ? 1 : 2; }
  const cut = (a, b, c, d, h = 0) => { for (let z = b; z < d; z++) for (let x = a; x < c; x++) { HT[x + z * MW] = h; MT[x + z * MW] = h ? 7 : 0; } };
  const put = (x, z, w, d, h, m) => { for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) { HT[i + j * MW] = h; MT[i + j * MW] = m; } };
  const beam = (a, b, c, d, y = 3.1) => { for (let z = b; z < d; z++) for (let x = a; x < c; x++) OV[x + z * MW] = y; };
  cut(34, 3, 54, 14); cut(34, 59, 54, 70);                       // spawns
  cut(60, 4, 85, 27); cut(3, 4, 25, 27);                         // sites
  cut(54, 6, 60, 12); cut(25, 6, 34, 12);                        // defender links
  cut(40, 14, 48, 59); cut(36, 29, 52, 45);                      // mid
  cut(54, 61, 83, 68); cut(74, 27, 83, 61);                      // A long
  cut(52, 32, 67, 37); cut(62, 27, 67, 32);                      // A short
  cut(6, 61, 34, 67); cut(6, 45, 13, 61); cut(5, 33, 23, 47); cut(11, 27, 17, 33); // B tunnels
  cut(23, 38, 36, 42); cut(25, 20, 40, 25);                      // mid links to B
  cut(66, 9, 78, 19, .5); cut(8, 5, 22, 9, .5); cut(8, 5, 20, 8, 1); // raised platforms
  cut(54, 32, 55, 37, .5); cut(55, 32, 62, 37, 1); cut(62, 32, 67, 37, 1); cut(62, 31, 67, 32, .5);
  beam(56, 6, 58, 12); beam(28, 6, 30, 12); beam(74, 47, 83, 49); beam(40, 26, 48, 28); beam(11, 28, 17, 31); beam(30, 20, 32, 25); beam(23, 38, 26, 42); beam(6, 54, 13, 56); beam(52, 32, 54, 37, 3.6); beam(40, 52, 48, 54);
  put(40, 26, 2, 2, 5, 1); put(46, 26, 2, 2, 5, 1); put(74, 47, 2, 2, 5, 2); put(81, 47, 2, 2, 5, 2);
  // A site
  put(69, 11, 3, 2, 1.6, 6); put(74, 15, 2, 2, 1.5, 6); put(76, 15, 1, 1, 2.5, 6); put(62, 20, 6, 3, 2.7, 3); put(80, 5, 3, 6, 2.7, 4); put(80, 22, 2, 2, 1.1, 6); put(61, 5, 2, 2, 1.1, 6); put(72, 22, 3, 1, 1.05, 7);
  // B site
  put(11, 14, 3, 2, 1.6, 6); put(15, 17, 1, 2, 1.1, 6); put(3, 11, 3, 7, 2.7, 5); put(19, 11, 3, 3, 2.7, 3); put(20, 23, 3, 2, 1.1, 6); put(7, 23, 2, 2, 1.6, 6); put(9, 24, 1, 1, .9, 6);
  // mid
  put(36, 29, 3, 6, 2.7, 4); put(42, 36, 3, 2, 1.1, 6); put(49, 40, 3, 3, 1.7, 6); put(48, 41, 1, 1, .95, 6); put(43, 20, 2, 2, 1.1, 6); put(40, 47, 2, 2, 1.6, 6); put(40, 56, 4, 2, 2.7, 5); put(44, 15, 4, 2, 2.7, 3);
  // lanes
  put(74, 56, 2, 3, 1.6, 6); put(81, 38, 2, 5, 2.7, 5); put(74, 33, 2, 2, 1.1, 6); put(62, 61, 3, 2, 1.5, 6); put(8, 36, 2, 5, 2.7, 3); put(16, 43, 3, 2, 1.1, 6); put(20, 34, 2, 2, 1.6, 6); put(22, 61, 2, 2, 1.1, 6); put(64, 35, 1, 1, 2, 6); put(33, 23, 2, 2, 1.1, 6);
  // spawns
  put(35, 60, 3, 2, 2.7, 4); put(50, 67, 3, 2, 1.1, 6); put(35, 4, 2, 3, 1.1, 6); put(48, 11, 3, 2, 1.1, 6);
})();
const cellI = (x, z) => x < 0 || z < 0 || x >= MW || z >= MH ? -1 : Math.floor(x) + Math.floor(z) * MW;
/* A map with rooms above rooms also has, for each cell, solid pieces that sit above HT: SPAN[i] = [[bottom, top, material], ...].
   RAIL[i] lists thin railings [x0, z0, x1, z1, bottom, top] that stop people but not bullets. Both are null on one-storey maps. */
let SPAN = null, RAIL = null, NAV2 = null;
/* The battle royale island is bigger and smoother: TERR(x, z) is the height of its ground, and BOXC[i] lists the solid boxes
   [x0, z0, x1, z1, bottom, top, material] that reach into cell i. Both are null everywhere else. */
let TERR = null, BOXC = null;
const groundAt = (x, z, y) => { const i = cellI(x, z); if (i < 0) return TERR ? -3 : 9; if (TERR) { let h = TERR(x, z); if (y !== undefined && BOXC[i]) for (const s of BOXC[i]) if (s[4] < y && s[5] > h && x > s[0] && x < s[2] && z > s[1] && z < s[3]) h = s[5]; return h; } let h = HT[i]; if (SPAN && y !== undefined && SPAN[i]) for (const s of SPAN[i]) if (s[0] < y && s[1] > h) h = s[1]; return h; };

/* Ray against the grid. Writes to RH and returns the distance (max if nothing hit). */
const RH = { t: 0, nx: 0, ny: 0, nz: 0, m: 0 };
function rayWorld(ox, oy, oz, dx, dy, dz, max) {
  let cx = Math.floor(ox), cz = Math.floor(oz), t = 0, nx = 0, nz = 0;
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = dx ? Math.abs(1 / dx) : 1e9, iz = dz ? Math.abs(1 / dz) : 1e9;
  let tx = dx ? (dx > 0 ? cx + 1 - ox : ox - cx) * ix : 1e9, tz = dz ? (dz > 0 ? cz + 1 - oz : oz - cz) * iz : 1e9;
  const hit = (tt, a, b, c, i) => { RH.t = tt; RH.nx = a; RH.ny = b; RH.nz = c; RH.m = i < 0 ? 1 : MT[i]; return tt; }, spans = (L, y0, y1, t, i) => { let b = 1e9, n = 0, m = 0; for (const s of L) { let q = 1e9, k = 0; if (y0 > s[0] && y0 < s[1]) { if (nx || nz) q = t; } else if (dy > 0 && y0 <= s[0] && y1 > s[0]) { q = (s[0] - oy) / dy; k = -1; } else if (dy < 0 && y0 >= s[1] && y1 < s[1]) { q = (s[1] - oy) / dy; k = 1; } if (q < b) { b = q; n = k; m = s[2]; } } if (b > 1e8) return false; hit(Math.max(0, b), n ? 0 : nx, n, n ? 0 : nz, i); RH.m = m; return true; };
  while (t < max) {
    if (cx < 0 || cz < 0 || cx >= MW || cz >= MH) break;
    const i = cx + cz * MW, h = HT[i], tn = Math.min(tx, tz, max), y0 = oy + dy * t, y1 = oy + dy * tn;
    if (TERR) {
      let b = 1e9, n = 0, m = 0; const L = BOXC[i]; if (L) for (const s of L) { // nearest box face inside this cell
        if (y0 < s[4] && y1 < s[4] || y0 > s[5] && y1 > s[5]) continue; let a = -1e9, e = 1e9, k = 0, q;
        if (dx) { let p = (s[0] - ox) / dx, r = (s[2] - ox) / dx; if (p > r) { q = p; p = r; r = q; } if (p > a) { a = p; k = 1; } if (r < e) e = r; } else if (ox < s[0] || ox > s[2]) continue;
        if (dz) { let p = (s[1] - oz) / dz, r = (s[3] - oz) / dz; if (p > r) { q = p; p = r; r = q; } if (p > a) { a = p; k = 2; } if (r < e) e = r; } else if (oz < s[1] || oz > s[3]) continue;
        if (dy) { let p = (s[4] - oy) / dy, r = (s[5] - oy) / dy; if (p > r) { q = p; p = r; r = q; } if (p > a) { a = p; k = 3; } if (r < e) e = r; } else if (oy < s[4] || oy > s[5]) continue;
        if (a <= e && a >= 0 && a < b && a <= tn + 1e-6) { b = a; n = k; m = s[6]; }
      }
      const g0 = y0 - TERR(ox + dx * t, oz + dz * t), g1 = y1 - TERR(ox + dx * tn, oz + dz * tn); let g = 1e9; if (g0 < -.02) g = t; else if (g1 < 0) g = t + (tn - t) * g0 / (g0 - g1);
      if (b < 1e8 && b <= g) { hit(b, n === 1 ? -sx : 0, n === 3 ? (dy > 0 ? -1 : 1) : 0, n === 2 ? -sz : 0, i); RH.m = m; return b; } if (g < 1e8 && g <= max) return hit(g, 0, 1, 0, i);
      if (tx < tz) { t = tx; tx += ix; cx += sx; } else { t = tz; tz += iz; cz += sz; } continue;
    }
    if (y0 < h - 1e-4 && (nx || nz)) return hit(t, nx, 0, nz, i);
    if (SPAN && SPAN[i] && spans(SPAN[i], y0, y1, t, i)) return RH.t;
    if (y1 < h && dy < 0) return hit(Math.max(0, (h - oy) / dy), 0, 1, 0, i);
    const o = OV[i]; if (o && h < o) { if (y0 > o && y0 < OVT) return hit(t, nx, 0, nz, i); if (y0 <= o && y1 > o) return hit((o - oy) / dy, 0, -1, 0, i); if (y0 >= OVT && y1 < OVT) return hit((OVT - oy) / dy, 0, 1, 0, i); }
    if (tx < tz) { t = tx; tx += ix; cx += sx; nx = -sx; nz = 0; } else { t = tz; tz += iz; cz += sz; nz = -sz; nx = 0; }
  }
  RH.t = max; RH.ny = RH.nx = RH.nz = 0; return max;
}
function clearLine(ax, ay, az, bx, by, bz) { let dx = bx - ax, dy = by - ay, dz = bz - az; const l = Math.hypot(dx, dy, dz) || 1; return rayWorld(ax, ay, az, dx / l, dy / l, dz / l, l) >= l - .01; }

/* ---------- navigation ---------- */
let NAVC = new Float32Array(MW * MH); // 0 blocked, otherwise cost
(function () {
  const ok = i => HT[i] <= 1.01;
  for (let z = 1; z < MH - 1; z++) for (let x = 1; x < MW - 1; x++) { const i = x + z * MW; if (!ok(i)) continue; let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!ok(i + a + b * MW)) n++; NAVC[i] = 1 + n * .35; }
})();
function nearestNav(x, z) { x = Math.floor(x); z = Math.floor(z); for (let r = 0; r < 8; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Z = z + b; if (Math.max(Math.abs(a), Math.abs(b)) === r && X > 0 && Z > 0 && X < MW && Z < MH && NAVC[X + Z * MW]) return X + Z * MW; } return -1; }
const gS = new Float32Array(MW * MH), from = new Int32Array(MW * MH), stamp = new Int32Array(MW * MH); let stampN = 0;
function findPath(ax, az, bx, bz, ay, by) {
  if (NAV2) return NAV2.path(ax, az, bx, bz, ay, by);
  const s = nearestNav(ax, az), e = nearestNav(bx, bz); if (s < 0 || e < 0) return [];
  stampN++; const heap = [[0, s]], ex = e % MW, ez = Math.floor(e / MW); gS[s] = 0; from[s] = -1; stamp[s] = stampN;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= n[0]) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return r; };
  while (heap.length) {
    const c = pop()[1]; if (c === e) break; const cx = c % MW, cz = Math.floor(c / MW);
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      if (!a && !b) continue; const n = c + a + b * MW; if (!NAVC[n] || HT[n] - HT[c] > STEP) continue; if (a && b && (!NAVC[c + a] || !NAVC[c + b * MW])) continue;
      const g = gS[c] + NAVC[n] * (a && b ? 1.414 : 1); if (stamp[n] === stampN && g >= gS[n]) continue;
      stamp[n] = stampN; gS[n] = g; from[n] = c; push([g + Math.hypot(cx + a - ex, cz + b - ez), n]);
    }
  }
  if (stamp[e] !== stampN) return []; const P = []; for (let c = e; c >= 0; c = from[c]) P.push([c % MW + .5, Math.floor(c / MW) + .5]); return P.reverse();
}

/* ---------- visuals ---------- */
function canvasTex(w, h, fn, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const speck = (x, w, h, n, a = .08) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; const s = rand(1, 4); x.fillRect(rand(w), rand(h), s, s); } };
function wallTextures() {
  const corr = col => canvasTex(256, 256, (x) => { for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, shade(col, .72)); g.addColorStop(.3, shade(col, 1.12)); g.addColorStop(.6, col); g.addColorStop(1, shade(col, .72)); x.fillStyle = g; x.fillRect(i * 32, 0, 32, 256); } x.fillStyle = shade(col, .6); x.fillRect(0, 0, 256, 10); x.fillRect(0, 246, 256, 10); speck(x, 256, 256, 500, .06); x.fillStyle = 'rgba(90,40,20,.3)'; for (let i = 0; i < 7; i++) x.fillRect(rand(256), rand(150, 230), rand(3, 7), rand(20, 90)); });
  return [
    [canvasTex(512, 512, (x) => { x.fillStyle = '#b7a48f'; x.fillRect(0, 0, 512, 512); speck(x, 512, 512, 5000, .05); x.strokeStyle = 'rgba(60,40,30,.28)'; x.lineWidth = 4; x.strokeRect(0, 0, 256, 256); x.strokeRect(256, 256, 256, 256); x.strokeRect(0, 0, 512, 512); x.fillStyle = 'rgba(50,35,30,.12)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(rand(512), rand(512), rand(20, 70), rand(15, 50), 1, 0, TAU); x.fill(); } }), 4],
    [canvasTex(256, 256, (x) => { x.fillStyle = '#c9a78e'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { x.fillStyle = pick(['#a8513a', '#b25a40', '#9b4833', '#b96648', '#a34f3c']); x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } speck(x, 256, 256, 900, .05); }), 2],
    [canvasTex(256, 256, (x) => { x.fillStyle = '#e3cba8'; x.fillRect(0, 0, 256, 256); speck(x, 256, 256, 1800, .035); x.fillStyle = 'rgba(120,70,40,.10)'; for (let i = 0; i < 8; i++) x.fillRect(rand(256), 0, rand(4, 18), rand(60, 256)); x.fillStyle = 'rgba(90,60,40,.18)'; x.fillRect(0, 0, 256, 3); }), 4],
    [corr('#b32d25'), 2.7], [corr('#2b7f80'), 2.7], [corr('#d99a2b'), 2.7],
    [canvasTex(256, 256, (x) => { x.fillStyle = '#b98a52'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 6; i++) { x.fillStyle = shade('#b98a52', rand(.86, 1.1)); x.fillRect(0, i * 43, 256, 41); } x.fillStyle = '#8b6236'; x.fillRect(0, 0, 256, 26); x.fillRect(0, 230, 256, 26); x.fillRect(0, 0, 26, 256); x.fillRect(230, 0, 26, 256); x.save(); x.translate(128, 128); x.rotate(-.78); x.fillRect(-150, -13, 300, 26); x.restore(); speck(x, 256, 256, 700, .06); }), 1],
    [canvasTex(128, 128, (x) => { x.fillStyle = '#a99c8b'; x.fillRect(0, 0, 128, 128); speck(x, 128, 128, 600, .06); }), 2],
    [canvasTex(128, 128, (x) => { x.fillStyle = '#4a4442'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d99a2b'; for (let i = -2; i < 5; i++) { x.beginPath(); x.moveTo(i * 40, 128); x.lineTo(i * 40 + 20, 128); x.lineTo(i * 40 + 60, 88); x.lineTo(i * 40 + 40, 88); x.fill(); } }), 2],
  ];
}
function buildMap(scene) {
  const T = wallTextures(), buf = T.map(() => ({ p: [], n: [], u: [], c: [], i: [] }));
  const quad = (m, a, b, c, d, n, uv, k0 = 1, k1 = 1) => { const B = buf[m], o = B.p.length / 3; B.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) B.n.push(...n); B.u.push(...uv.map(v => v / T[m][1])); for (const k of [k0, k0, k1, k1]) B.c.push(k, k, k); B.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x0, z0, x1, z1, y0, y1, m, bottom) => {
    const w = x1 - x0, d = z1 - z0, lo = y0 > 0 ? 1 : .62, one = m === 6; // crates stretch one texture across each face
    const S = (L) => one ? [0, 0, Math.max(1, Math.round(L)), 0, Math.max(1, Math.round(L)), Math.max(1, Math.round(y1 - y0)), 0, Math.max(1, Math.round(y1 - y0))] : [0, y0, L, y0, L, y1, 0, y1];
    if (y1 > y0) { quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], S(w), lo); quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], S(w), lo); quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], S(d), lo); quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], S(d), lo); }
    quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0]);
    if (bottom) quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [x0, z0, x1, z0, x1, z1, x0, z1], .6, .6);
  };
  const greedy = (val, fn) => { const done = new Uint8Array(MW * MH); for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) { const k = val(x + z * MW); if (k === null || done[x + z * MW]) continue; let w = 1, d = 1; while (x + w < MW && !done[x + w + z * MW] && val(x + w + z * MW) === k) w++; grow: while (z + d < MH) { for (let a = 0; a < w; a++) if (done[x + a + (z + d) * MW] || val(x + a + (z + d) * MW) !== k) break grow; d++; } for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) done[x + a + (z + b) * MW] = 1; fn(x, z, w, d, x + z * MW); } };
  greedy(i => HT[i] * 100 + MT[i], (x, z, w, d, i) => box(x, z, x + w, z + d, 0, HT[i], MT[i]));
  greedy(i => OV[i] && HT[i] < OV[i] ? OV[i] : null, (x, z, w, d, i) => box(x, z, x + w, z + d, OV[i], OVT, 2, true));
  // wall caps and beam trim
  greedy(i => HT[i] >= 5 ? HT[i] : null, (x, z, w, d, i) => box(x - .12, z - .12, x + w + .12, z + d + .12, HT[i], HT[i] + .22, 7, true));
  greedy(i => OV[i] && HT[i] < OV[i] ? OV[i] : null, (x, z, w, d, i) => box(x - .06, z - .06, x + w + .06, z + d + .06, OV[i], OV[i] + .3, 8, true));
  const g = new THREE.Group();
  buf.forEach((B, m) => { if (!B.p.length) return; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); o.setIndex(B.i); const M = new THREE.Mesh(o, new THREE.MeshLambertMaterial({ map: T[m][0], vertexColors: true })); M.castShadow = M.receiveShadow = true; g.add(M); });
  // signs, windows and lamps on walls
  const sign = (txt, x, y, z, ry, s = 3, bg = '#b5121b', fg = '#f5ecdc', w = 256, h = 256) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * h / w), new THREE.MeshLambertMaterial({ transparent: true, map: canvasTex(w, h, c => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); } c.fillStyle = fg; c.font = `900 ${h * .62}px Impact, "Arial Black", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h * .54, w * .8); }, false) })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  const flat = (t, s, x, y, z, c) => { const m = sign(t, x, y, z, 0, s, null, c); m.rotation.set(-Math.PI / 2, 0, 0); m.material.opacity = .8; m.material.depthWrite = false; };
  flat('A', 5, 73, .515, 13.6, '#b5121b'); flat('B', 5, 10.5, .015, 18.5, '#b5121b');
  sign('A', 72, 3.2, 4.02, 0); sign('B', 14, 3.4, 4.02, 0);
  sign('SITE A', 51.98, 4.1, 39.2, -Math.PI / 2, 3.4, '#1d3f42', '#f5ecdc', 512, 150); sign('SITE B', 36.02, 4.1, 43.4, Math.PI / 2, 3, '#1d3f42', '#f5ecdc', 512, 150);
  sign('DEPOT 18', 44, 4.1, 28.03, 0, 5, '#1d3f42', '#f5ecdc', 640, 150); sign('KEEP CLEAR', 78, 4.1, 49.03, 0, 4.6, '#d99a2b', '#1f1512', 640, 150); sign('LOADING', 44, 4.1, 54.03, 0, 4.6, '#d99a2b', '#1f1512', 640, 150);
  const winT = canvasTex(128, 160, c => { c.fillStyle = '#6e5445'; c.fillRect(0, 0, 128, 160); c.fillStyle = '#243d45'; c.fillRect(10, 10, 108, 140); c.fillStyle = '#f0a266'; c.beginPath(); c.moveTo(10, 90); c.lineTo(118, 30); c.lineTo(118, 60); c.lineTo(10, 124); c.fill(); c.fillStyle = '#6e5445'; c.fillRect(60, 10, 8, 140); c.fillRect(10, 74, 108, 8); }, false), wins = [];
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let z = 2; z < MH - 2; z++) for (let x = 2; x < MW - 2; x++) for (const [a, b] of D) { const i = x + z * MW, j = i + a + b * MW; if (HT[i] >= 6.3 && HT[j] < 3 && !OV[j] && (a ? z : x) % 5 === 2 && HT[i + (a ? MW : 1)] >= 6.3 && HT[i - (a ? MW : 1)] >= 6.3) wins.push([x + .5 + a * .515, HT[i] - 1.7, z + .5 + b * .515, a ? a * Math.PI / 2 : b > 0 ? 0 : Math.PI]); }
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshLambertMaterial({ map: winT }), wins.length), o = new THREE.Object3D(); wins.forEach((w, i) => { o.position.set(w[0], w[1], w[2]); o.rotation.y = w[3]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; g.add(im);
  // props with no collision: gantry crane, water towers, hanging cables
  const L = [], cr = '#c8431f'; for (const [x, z] of [[-14, 4], [-14, 26], [-32, 4], [-32, 26]]) L.push(Bx(1.4, 30, 1.4, x, 15, z, cr)); L.push(Bx(60, 2.4, 2.4, -8, 30, 4, cr), Bx(60, 2.4, 2.4, -8, 30, 26, cr), Bx(5, 4, 26, 2, 32, 15, '#e8ddc8'), Bx(.2, 14, .2, 2, 23, 15, '#222'), Bx(7, 3, 3, 2, 15, 15, '#2b7f80'));
  for (const [x, z, k] of [[100, 40, '#8b5a3c'], [30, -12, '#2b7f80'], [96, 78, '#b32d25']]) { L.push(Cy(4, 4, 6, x, 18, z, k, 0, 0, 0, 18), Cy(.2, 4.4, 2.4, x, 22, z, '#5a3a2c', 0, 0, 0, 18)); for (const [a, b] of [[2.5, 2.5], [-2.5, 2.5], [2.5, -2.5], [-2.5, -2.5]]) L.push(Bx(.4, 16, .4, x + a, 8, z + b, '#4a3a34')); }
  for (const [x0, x1, z] of [[36, 52, 40], [74, 83, 36], [34, 54, 63]]) for (let i = 0; i < 12; i++) { const t = i / 12, y = s => 4.9 - Math.sin(s * Math.PI) * .7, w = (x1 - x0) / 12; L.push(Bx(w * 1.05, .03, .03, x0 + (t + 1 / 24) * (x1 - x0), y(t + 1 / 24), z, '#1c1614', 0, 0, Math.atan2(y(t + 1 / 12) - y(t), w), .005)); if (i % 2) L.push(Sp(.09, x0 + t * (x1 - x0), y(t) - .1, z, '#ffd88a')); }
  g.add(new THREE.Mesh(mergeGeo(L), VC));
  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: canvasTex(2048, 1024, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h * .52); gr.addColorStop(0, '#2f6f8f'); gr.addColorStop(.45, '#7fb0ae'); gr.addColorStop(.75, '#f3c08c'); gr.addColorStop(1, '#f08a5a'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#c98a68'; x.fillRect(0, h * .52, w, h);
    const sx = w * .12, sy = h * .37, sg = x.createRadialGradient(sx, sy, 10, sx, sy, 330); sg.addColorStop(0, 'rgba(255,248,220,1)'); sg.addColorStop(.12, 'rgba(255,230,170,.85)'); sg.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const cx = rand(w), cy = rand(h * .16, h * .42); for (let j = 0; j < 9; j++) { x.fillStyle = `rgba(255,${200 + j * 4},${170 + j * 5},.13)`; x.beginPath(); x.ellipse(cx + rand(-110, 110), cy + rand(-10, 10), rand(40, 120), rand(5, 15), 0, 0, TAU); x.fill(); } }
    for (const [c, a, b] of [['#d9926c', 30, 80], ['#a8655a', 14, 54]]) { x.fillStyle = c; for (let i = 0; i < w;) { const bw = rand(18, 60), bh = rand(a, b); x.fillRect(i, h * .515 - bh, bw + 1, bh + 20); if (Math.random() < .2) x.fillRect(i + bw / 2, h * .515 - bh - 34, 4, 40); i += bw; } }
  }, false) })); sky.position.set(MW / 2, 0, MH / 2); g.add(sky);
  scene.add(g); return g;
}
function radarBase() { const c = document.createElement('canvas'); c.width = MW * 2; c.height = MH * 2; const x = c.getContext('2d'); for (let z = 0; z < MH; z++) for (let i = 0; i < MW; i++) { const h = HT[i + z * MW]; if (h >= 5) continue; x.fillStyle = h > 1.02 ? '#8d6a45' : h > 0 ? '#cdb9a0' : '#a8967f'; x.fillRect(i * 2, z * 2, 2, 2); } x.font = '900 18px Impact, sans-serif'; x.fillStyle = '#b5121b'; x.textAlign = 'center'; x.fillText('A', 146, 34); x.fillText('B', 25, 38); return c; }
