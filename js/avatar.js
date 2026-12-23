/* Avatar system: geometry helpers, clothing textures, hair and gear. Characters face -Z. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- geometry ---------- */
// Box with bevelled edges. Each face keeps its own 0..1 UVs. Face order: +x -x +y -y +z -z.
function rbox(w, h, d, r = .03, seg = [4, 4, 4]) {
  const g = new THREE.BoxGeometry(w, h, d, ...seg), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  const half = [w / 2, h / 2, d / 2]; r = Math.min(r, half[0] * .98, half[1] * .98, half[2] * .98);
  const remap = (v, H) => { const t = v / H; return Math.abs(t) > .3 && Math.abs(t) < .6 ? Math.sign(t) * (H - r) : v; };
  const ruv = (t, size) => t > .2 && t < .35 ? r / size : t > .65 && t < .8 ? 1 - r / size : t;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(remap(p.getX(i), half[0]), remap(p.getY(i), half[1]), remap(p.getZ(i), half[2]));
    c.set(clamp(v.x, r - half[0], half[0] - r), clamp(v.y, r - half[1], half[1] - r), clamp(v.z, r - half[2], half[2] - r));
    v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
    const f = Math.floor(i / ((seg[0] + 1) * (seg[1] + 1)));
    uv.setXY(i, ruv(uv.getX(i), f < 2 ? d : w), ruv(uv.getY(i), f === 2 || f === 3 ? d : h));
  }
  return g;
}
// Merge geometries, each with a flat colour, into one vertex-coloured geometry.
function mergeGeo(list) {
  const P = [], N = [], C = [], I = []; let base = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, col = g.userData.c || new THREE.Color('#888');
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); else for (let i = 0; i < p.count; i++) I.push(i + base);
    base += p.count; g.dispose();
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setIndex(I); return o;
}
const tint = (g, c) => { g.userData.c = new THREE.Color(c); return g; };
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
let CUT = [4, 4, 4]; // slices per side; worn gear uses fewer, for a plainer faceted shape
const Bx = (w, h, d, x, y, z, c, rx, ry, rz, r = .025) => tint(place(rbox(w, h, d, r, CUT), x, y, z, rx, ry, rz), c);
const Cy = (a, b, h, x, y, z, c, rx, ry, rz, s = 14) => tint(place(new THREE.CylinderGeometry(a, b, h, s), x, y, z, rx, ry, rz), c);
const Sp = (r, x, y, z, c, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); return tint(place(g, x, y, z), c); };
const VC = new THREE.MeshLambertMaterial({ vertexColors: true });
const shade = (hex, k) => { const c = new THREE.Color(hex), f = v => clamp(Math.round(v * 255), 0, 255); const o = {}; c.getRGB(o, THREE.SRGBColorSpace); const m = v => k < 1 ? v * k : v + (1 - v) * (k - 1); return `rgb(${f(m(o.r))},${f(m(o.g))},${f(m(o.b))})`; };

/* ---------- catalogue ---------- */
const CAT = {
  skin: ['#fbdcc4', '#eebb96', '#d99a6c', '#b87647', '#8a5230', '#5b3420', '#3b2217', '#9fb0a0'],
  face: [['calm', 'Calm'], ['grin', 'Grin'], ['angry', 'Angry'], ['smirk', 'Smirk'], ['tired', 'Tired'], ['shout', 'Shout'], ['cheery', 'Cheery'], ['scarred', 'Scarred'], ['skull', 'Skull paint'], ['hare', 'Harrow mask'], ['moody', 'Moody']],
  beard: [['none', 'None'], ['stubble', 'Stubble'], ['tache', 'Moustache'], ['full', 'Full beard']],
  hair: [['none', 'Bald'], ['buzz', 'Buzz cut'], ['short', 'Short'], ['swept', 'Swept'], ['spiky', 'Spiky'], ['mohawk', 'Mohawk'], ['bob', 'Bob'], ['long', 'Long'], ['pony', 'Ponytail'], ['buns', 'Twin buns'], ['afro', 'Afro'], ['braids', 'Braids'], ['shag', 'Shag']],
  shirt: [['tee', 'T-shirt'], ['tank', 'Tank top'], ['tactical', 'Plate vest'], ['hoodie', 'Hoodie'], ['jacket', 'Bomber'], ['flannel', 'Flannel'], ['jersey', 'Jersey'], ['suit', 'Suit'], ['camo', 'Field shirt'], ['striped', 'Striped knit'], ['bikini', 'Bikini top'], ['goth', 'Nocturne corset coat'], ['wraith', 'Wraith field top'], ['hare', 'Harrow wrapped top'], ['summer', 'Summer Girl top']],
  pants: [['jeans', 'Jeans'], ['cargo', 'Cargos'], ['joggers', 'Joggers'], ['shorts', 'Shorts'], ['camo', 'Camo'], ['ripped', 'Ripped'], ['skirt', 'Skirt and leggings'], ['bikini', 'Bikini bottoms'], ['goth', 'Nocturne skirt'], ['wraith', 'Wraith field trousers'], ['hare', 'Harrow leg wraps'], ['summer', 'Summer Girl bottoms']],
  hat: [['none', 'None'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['helmet', 'Combat helmet'], ['headset', 'Headset'], ['cowboy', 'Cowboy hat'], ['crown', 'Crown'], ['horns', 'Horns'], ['beret', 'Beret'], ['cone', 'Traffic cone'], ['hood', 'Wraith hood and headset'], ['hare', 'Harrow ears']],
  faceAcc: [['none', 'None'], ['shades', 'Shades'], ['glasses', 'Glasses'], ['balaclava', 'Balaclava'], ['gas', 'Gas mask'], ['patch', 'Eyepatch'], ['bandana', 'Bandana'], ['nvg', 'Night vision']],
  back: [['none', 'None'], ['pack', 'Backpack'], ['cape', 'Cape'], ['sword', 'Crossed swords'], ['radio', 'Field radio'], ['wings', 'Scrap wings'], ['bat', 'Nocturne wings'], ['scarf', 'Wraith scarf tails']],
};
const OUTFIT = {}; // pack outfits that bring their own drawing. Each may have torso, arm, leg, face, hat, head, glow, gear, skirt, foot, back, bare (no belt) and female (women only)
const outfit = (id, name, o, sleeve = .8) => { OUTFIT[id] = o; SLEEVE[id] = sleeve; for (const [k, f] of [['shirt', 'torso'], ['pants', 'leg'], ['face', 'face'], ['hat', 'head'], ['back', 'back']]) if (o[f]) CAT[k].push([id, name]); };
const PN = 24; // paint grid size
const blankPaint = () => ({});
const DEFAULTS = {
  male: { body: 'male', height: 1, build: 1, skin: '#eebb96', face: 'calm', eyes: '#4a3322', beard: 'stubble', hair: 'short', hairC: '#3b2516', shirt: 'tactical', shirtC: '#c9b48a', shirtC2: '#3a4038', pants: 'cargo', pantsC: '#5a5745', shoesC: '#2a2420', gloves: '#24262a', hat: 'none', hatC: '#a3201f', faceAcc: 'none', back: 'none', backC: '#4a4a3c', gun: '#c8321f', paint: blankPaint(), blocks: [], guns: {}, tint: {}, pics: [] },
  female: { body: 'female', height: .97, build: 1, skin: '#d99a6c', face: 'smirk', eyes: '#2f5d50', beard: 'none', hair: 'pony', hairC: '#5a1f1a', shirt: 'jacket', shirtC: '#2f6f73', shirtC2: '#efe6d6', pants: 'joggers', pantsC: '#2b2d36', shoesC: '#e9e2d4', gloves: '#24262a', hat: 'none', hatC: '#a3201f', faceAcc: 'none', back: 'none', backC: '#4a4a3c', gun: '#2fa39a', paint: blankPaint(), blocks: [], guns: {}, tint: {}, pics: [] },
};
const cloneCfg = c => JSON.parse(JSON.stringify(c));
function randomCfg(body = pick(['male', 'female'])) { // bots: believable operators in field colours
  const c = cloneCfg(DEFAULTS[body]), any = (k, no) => pick(CAT[k].filter(o => !no.includes(o[0]) && !OUTFIT[o[0]]))[0], cloth = ['#6b6a4c', '#4c5642', '#8a7a58', '#a3936f', '#3d4650', '#55616b', '#6e5442', '#34383a', '#7b3f36', '#39595a', '#5b4a63', '#b3a78c'], gear = ['#3a4038', '#2c3033', '#5a5038', '#6d6248', '#33302c'];
  c.face = any('face', ['skull', 'hare', 'moody']); c.hair = any('hair', body === 'male' ? ['shag', 'bob', 'long', 'pony', 'buns', 'braids'] : ['shag', 'none', 'afro', 'spiky']); c.shirt = any('shirt', ['bikini', 'goth', 'wraith', 'hare', 'summer', 'suit', 'tank']); c.pants = any('pants', ['bikini', 'goth', 'wraith', 'hare', 'summer', 'skirt']);
  c.beard = body === 'male' ? pick(CAT.beard)[0] : 'none'; c.skin = pick(CAT.skin.slice(0, 7)); c.hairC = pick(['#1b1412', '#3b2516', '#6b4423', '#a87b3c', '#8b2c1c', '#8e8880']);
  c.shirtC = pick(cloth); c.pantsC = pick(cloth); c.shirtC2 = pick(gear); c.shoesC = pick(['#2a2420', '#5b4632', '#1d1e20', '#7a6748']); c.hatC = pick([...gear, ...cloth]); c.backC = pick(gear); c.gun = '#' + new THREE.Color().setHSL(Math.random(), rand(.3, .7), rand(.25, .5)).getHexString();
  c.hat = Math.random() < .6 ? pick(['cap', 'beanie', 'helmet', 'helmet', 'headset', 'beret']) : 'none'; c.faceAcc = Math.random() < .35 ? pick(['shades', 'glasses', 'balaclava', 'bandana', 'patch']) : 'none'; c.back = Math.random() < .3 ? pick(['pack', 'radio']) : 'none';
  c.height = rand(.95, 1.05); c.build = rand(.95, 1.08); return c;
}

/* ---------- clothing textures (768 atlas, 6x6 regions of 128) ---------- */
const PLIST = ['h', 't', 'aR', 'aL', 'lR', 'lL'], pkey = (p, s) => p === 't' && s === 'F' ? 'front' : p === 't' && s === 'B' ? 'back' : p + s;
const PKEYS = PLIST.flatMap(p => [...'RLTUBF'].map(s => pkey(p, s))), REG = Object.fromEntries(PKEYS.map((k, i) => [k, [i % 6, Math.floor(i / 6)]])); // one atlas row per body part, faces in box order
const faceKeys = p => [...'RLTUBF'].map(s => pkey(p, s));
/* Paint grids are saved as short strings: a palette, then one or two characters per cell. */
const PCH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const packR = (k, v) => { if (!Array.isArray(v) || v.length < 500) return v; const pal = [...new Set(v.filter(Boolean))], two = pal.length > 63, ix = new Map(pal.map((c, i) => [c, i + 1])); return `P${two ? 2 : 1}|${pal.map(c => c.slice(1)).join('')}|${v.map(c => { const n = c ? ix.get(c) : 0; return two ? PCH[n >> 6] + PCH[n & 63] : PCH[n]; }).join('')}`; };
const unpack = s => { const m = /^P([12])\|([0-9a-fA-F]*)\|([\w-]*)$/.exec(s); if (!m || m[3].length > 4000) return null; const pal = m[2].match(/.{6}/g) || [], w = +m[1], out = []; for (let i = 0; i < m[3].length; i += w) { const n = w === 2 ? PCH.indexOf(m[3][i]) * 64 + PCH.indexOf(m[3][i + 1]) : PCH.indexOf(m[3][i]); out.push(n > 0 && pal[n - 1] ? '#' + pal[n - 1] : 0); } return out; };
const packV = (k, v) => typeof v === 'string' && /^P[12]\|/.test(v) ? unpack(v) : v;
function movePaint(p) { for (const [old, L] of [['sleeve', ['aR', 'aL']], ['leg', ['lR', 'lL']]]) { if (p[old]) for (const l of L) for (const s of 'FBRL') p[l + s] ||= p[old].slice(); delete p[old]; } return p; } // looks saved before every face had its own grid
const SLEEVE = { goth: .84, wraith: .66, hare: 0, summer: 0, bikini: 0, tee: .44, tank: 0, tactical: .44, hoodie: .84, jacket: .84, flannel: .84, jersey: .5, suit: .84, camo: .84, striped: .84 };
function blotch(x, col, seed, w = 128, h = 128) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const c of col) { x.fillStyle = c; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(r() * w, r() * h, 8 + r() * 16, 5 + r() * 9, r() * 3, 0, TAU); x.fill(); } }
}
function stains(x, seed, n) { // dried red marks and drips
  let r = seed * 7.31; const R = () => (r = (r * 9.7 + 3.13) % 1e3) % 1; for (let i = 0; i < n; i++) { const X = R() * 128, Y = R() * 118, w = 2 + R() * 6; x.fillStyle = i % 3 ? 'rgba(112,14,20,.8)' : 'rgba(70,8,12,.8)'; x.beginPath(); x.ellipse(X, Y, w, w * .55, R() * 3, 0, TAU); x.fill(); if (i % 2) x.fillRect(X - 1, Y, 2, 5 + R() * 14); }
}
function rip(x, skin, L) { // torn holes: [x, y, width, height], uneven edge, shadow inside the top and loose threads across big ones
  for (const [X, Y, w, h] of L) { const e = [[0, .55], [.1, .22], [.24, .3], [.42, 0], [.6, .14], [.82, .05], [1, .42], [.9, .7], [.74, .82], [.55, 1], [.38, .84], [.16, .92]], go = (dy, c) => { x.fillStyle = c; x.beginPath(); e.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X + a * w, Y + b * h + dy)); x.closePath(); x.fill(); }; go(-1.5, '#0d0d0f'); go(0, shade(skin, .74)); x.save(); x.clip(); go(3, skin); x.restore(); if (h > 12) { x.strokeStyle = '#17171a'; x.lineWidth = 1.6; x.beginPath(); for (const k of [.4, .62]) { x.moveTo(X + 2, Y + h * k); x.lineTo(X + w - 2, Y + h * (k + .1)); } x.stroke(); } }
}
function plaid(x, a, b) { x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.globalAlpha = .45; x.fillStyle = b; for (let i = 0; i < 128; i += 32) { x.fillRect(i, 0, 14, 128); x.fillRect(0, i, 128, 14); } x.globalAlpha = .6; x.fillStyle = '#fff'; for (let i = 22; i < 128; i += 32) { x.fillRect(i, 0, 2, 128); x.fillRect(0, i, 128, 2); } x.globalAlpha = 1; }
function fabric(x, c, k = 1) { // base cloth for the chosen shirt
  const a = shade(c.shirtC, k), b = shade(c.shirtC2, k);
  if (c.shirt === 'flannel') plaid(x, a, b);
  else { x.fillStyle = a; x.fillRect(0, 0, 128, 128); if (c.shirt === 'camo') blotch(x, [shade(c.shirtC, .72), b, shade(c.shirtC, 1.2)], 77); if (c.shirt === 'striped') { x.fillStyle = b; for (let i = 8; i < 128; i += 24) x.fillRect(0, i, 128, 11); } }
}
function drawTorso(x, c, side) { // side: front | back | side
  const A = c.shirtC, Bc = c.shirtC2, dk = shade(A, .72), F = side === 'front', s = c.shirt;
  if (s === 'summer') return summerTorso(x, c, side); if (OUTFIT[s]) return OUTFIT[s].torso(x, c, side);
  if (s === 'bikini') { // full swim top: cups, band and straps
    x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); x.fillStyle = A; x.fillRect(0, 54, 128, 20);
    if (side !== 'side') { x.fillRect(25, 0, 13, F ? 40 : 64); x.fillRect(90, 0, 13, F ? 40 : 64); } if (F) { x.beginPath(); x.ellipse(36, 50, 33, 30, 0, 0, TAU); x.ellipse(92, 50, 33, 30, 0, 0, TAU); x.fill(); x.fillRect(48, 34, 32, 40); x.fillStyle = Bc; } else x.fillStyle = Bc; x.fillRect(0, 72, 128, 4);
    if (c.pants === 'bikini') { x.fillStyle = c.pantsC; x.fillRect(0, 112, 128, 16); } return;
  }
  if (s === 'goth') { // long coat over a laced corset, closed to the neck
    fabric(x, c); x.fillStyle = shade(A, 1.35); for (let i = 4; i < 128; i += 12) x.fillRect(i, 0, 1.500, 128); x.fillStyle = Bc; if (F) { x.beginPath(); x.moveTo(34, 128); x.lineTo(40, 62); x.quadraticCurveTo(64, 78, 88, 62); x.lineTo(94, 128); x.fill(); x.fillStyle = shade(A, .6); x.fillRect(44, 0, 40, 60); x.strokeStyle = shade(Bc, 1.5); x.lineWidth = 2; for (let j = 8; j < 60; j += 8) { x.beginPath(); for (let i = 44; i <= 84; i += 8) x.arc(i, j, 4, Math.PI, 0, true); x.stroke(); } x.strokeStyle = '#d9d2e6'; x.lineWidth = 2.5; for (let j = 80; j < 122; j += 10) { x.beginPath(); x.moveTo(54, j); x.lineTo(74, j + 9); x.moveTo(74, j); x.lineTo(54, j + 9); x.stroke(); } x.fillStyle = '#c9cbd6'; for (const X of [30, 98]) for (let j = 14; j < 120; j += 18) { x.beginPath(); x.arc(X, j, 3, 0, TAU); x.fill(); } } else x.fillRect(0, 100, 128, 5); return;
  }
  if (s === 'hare') { // dark wrapped top closed at the neck, bone cloth straps, cords over a bare waist
    x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 0); x.lineTo(128, 74); for (const [X, Y] of [[112, 80], [96, 75], [80, 82], [64, 77], [46, 83], [30, 76], [14, 81], [0, 75]]) x.lineTo(X, Y); x.closePath(); x.clip(); x.fillStyle = A; x.fillRect(0, 0, 128, 128); blotch(x, [shade(A, .7), shade(A, 1.3)], side === 'back' ? 91 : 57); x.strokeStyle = shade(A, .5); x.lineWidth = 2; for (let y = 10; y < 84; y += 9) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y + 5); x.stroke(); } x.restore();
    if (side !== 'side') { x.lineWidth = 11; for (const q of [-1, 1]) { x.strokeStyle = shade(Bc, .62); x.beginPath(); x.moveTo(64 + q * 40, 0); x.lineTo(64 - q * 36, 78); x.stroke(); } x.lineWidth = 8; for (const q of [-1, 1]) { x.strokeStyle = q > 0 ? Bc : shade(Bc, .88); x.beginPath(); x.moveTo(64 + q * 40, 0); x.lineTo(64 - q * 36, 78); x.stroke(); } x.fillStyle = '#7a7068'; x.fillRect(57, 34, 14, 11); x.fillStyle = '#1a1212'; x.fillRect(60, 37, 8, 5); }
    x.fillStyle = shade(Bc, .8); x.fillRect(0, 68, 128, 6); x.strokeStyle = '#35211f'; x.lineWidth = 2.6; for (const [a, b] of [[84, 104], [104, 86], [98, 116], [116, 102]]) { x.beginPath(); x.moveTo(0, a); x.lineTo(128, b); x.stroke(); }
    stains(x, side === 'back' ? 5 : 3, 9); return;
  }
  if (s === 'wraith') { // torn field top with webbing, bare waist
    x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 0); x.lineTo(128, 78); for (const [X, Y] of [[116, 86], [108, 76], [98, 80], [92, 92], [84, 78], [70, 74], [62, 82], [54, 75], [40, 79], [34, 91], [26, 78], [12, 74], [0, 83]]) x.lineTo(X, Y); x.closePath(); x.clip(); x.fillStyle = A; x.fillRect(0, 0, 128, 128); blotch(x, [shade(A, .7), Bc, shade(A, 1.25)], side === 'back' ? 311 : 177); x.restore();
    x.fillStyle = '#121214'; x.fillRect(0, 58, 128, 8); if (side !== 'side') { x.fillRect(16, 0, 11, 62); x.fillRect(101, 0, 11, 62); x.fillStyle = '#4b4b52'; for (const X of [14, 99]) x.fillRect(X, 24, 15, 5); x.fillRect(56, 56, 16, 12); x.fillStyle = '#1b1b1e'; x.fillRect(59, 59, 10, 6); }
    if (F) { rip(x, c.skin, [[84, 67, 22, 7]]); x.fillStyle = shade(c.skin, .6); x.fillRect(62, 100, 4, 5); } return;
  }
  if (s === 'tank') {
    x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); x.fillStyle = A; x.beginPath();
    if (side === 'side') x.rect(0, 44, 128, 84);
    else { x.moveTo(22, 0); x.lineTo(42, 0); x.quadraticCurveTo(64, F ? 46 : 24, 86, 0); x.lineTo(106, 0); x.quadraticCurveTo(104, 40, 128, 46); x.lineTo(128, 128); x.lineTo(0, 128); x.lineTo(0, 46); x.quadraticCurveTo(24, 40, 22, 0); }
    x.fill(); x.fillStyle = dk; x.fillRect(0, 122, 128, 6); return;
  }
  fabric(x, c);
  x.fillStyle = dk;
  if (F && ['tee', 'jersey', 'tactical', 'striped', 'camo'].includes(s)) { x.beginPath(); x.ellipse(64, 0, 28, 17, 0, 0, TAU); x.fill(); x.fillStyle = c.skin; x.beginPath(); x.ellipse(64, 0, 22, 12, 0, 0, TAU); x.fill(); }
  x.fillStyle = dk;
  if (s === 'tee' || s === 'striped') x.fillRect(0, 122, 128, 6);
  if (s === 'hoodie') {
    x.fillRect(0, 114, 128, 14);
    if (F) { x.beginPath(); x.moveTo(34, 76); x.lineTo(94, 76); x.lineTo(108, 108); x.lineTo(20, 108); x.fill(); x.fillStyle = shade(A, .5); x.beginPath(); x.ellipse(64, 0, 34, 18, 0, 0, TAU); x.fill(); x.fillStyle = Bc; x.fillRect(50, 12, 4, 36); x.fillRect(74, 12, 4, 30); }
  }
  if (s === 'jacket') {
    x.fillRect(0, 112, 128, 16); x.fillStyle = Bc;
    if (F) { x.fillRect(50, 0, 28, 128); x.fillStyle = dk; x.beginPath(); x.moveTo(28, 0); x.lineTo(50, 0); x.lineTo(50, 34); x.fill(); x.beginPath(); x.moveTo(100, 0); x.lineTo(78, 0); x.lineTo(78, 34); x.fill(); x.fillRect(16, 78, 22, 4); x.fillRect(90, 78, 22, 4); x.fillStyle = '#c9c4b8'; x.fillRect(48, 0, 3, 128); x.fillRect(77, 0, 3, 128); }
    else x.fillRect(0, 104, 128, 5);
  }
  if (s === 'flannel' && F) { x.fillRect(60, 0, 8, 128); x.fillStyle = '#eee4d0'; for (let i = 20; i < 128; i += 26) { x.beginPath(); x.arc(64, i, 3, 0, TAU); x.fill(); } x.fillStyle = shade(A, .6); x.beginPath(); x.moveTo(34, 0); x.lineTo(94, 0); x.lineTo(64, 26); x.fill(); x.fillStyle = c.skin; x.beginPath(); x.moveTo(48, 0); x.lineTo(80, 0); x.lineTo(64, 15); x.fill(); }
  if (s === 'jersey') { x.fillStyle = Bc; if (side === 'side') x.fillRect(40, 0, 48, 128); else { x.fillRect(0, 0, 9, 128); x.fillRect(119, 0, 9, 128); x.font = '900 62px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('18', 64, 74); } }
  if (s === 'suit' && F) { x.fillStyle = '#f2eee6'; x.beginPath(); x.moveTo(38, 0); x.lineTo(90, 0); x.lineTo(64, 78); x.fill(); x.fillStyle = Bc; x.beginPath(); x.moveTo(57, 0); x.lineTo(71, 0); x.lineTo(67, 12); x.lineTo(72, 56); x.lineTo(64, 70); x.lineTo(56, 56); x.lineTo(61, 12); x.fill(); x.fillStyle = shade(A, 1.18); x.beginPath(); x.moveTo(38, 0); x.lineTo(20, 32); x.lineTo(64, 80); x.fill(); x.beginPath(); x.moveTo(90, 0); x.lineTo(108, 32); x.lineTo(64, 80); x.fill(); x.fillStyle = '#15110f'; for (const y of [90, 108]) { x.beginPath(); x.arc(66, y, 3, 0, TAU); x.fill(); } }
  if (s === 'camo' && F) { x.strokeStyle = shade(A, .55); x.lineWidth = 3; x.strokeRect(14, 34, 34, 28); x.strokeRect(80, 34, 34, 28); x.fillStyle = x.strokeStyle; x.fillRect(62, 18, 4, 110); }
  if (s === 'tactical') { x.fillStyle = shade(Bc, .8); x.fillRect(0, 58, 128, 44); if (side !== 'side') { x.fillRect(22, 0, 16, 60); x.fillRect(90, 0, 16, 60); x.fillStyle = Bc; x.fillRect(8, 18, 112, 87); x.fillStyle = shade(Bc, .7); for (let i = 26; i < 56; i += 9) x.fillRect(8, i, 112, 3); if (F) for (let i = 0; i < 3; i++) { x.fillStyle = shade(Bc, 1.14); x.fillRect(14 + i * 35, 64, 30, 35); x.fillStyle = shade(Bc, .55); x.fillRect(14 + i * 35, 64, 30, 9); } } }
}
function wraps(x, col, y0, y1) { // overlapping bandages
  x.save(); x.beginPath(); x.rect(0, y0, 128, y1 - y0); x.clip(); x.fillStyle = shade(col, .55); x.fillRect(0, y0, 128, y1 - y0); for (let y = y0 - 6, i = 0; y < y1; y += 8, i++) { x.fillStyle = shade(col, [1.05, 1.45, .85][i % 3]); x.beginPath(); x.moveTo(0, y); x.lineTo(128, y + (i % 2 ? 6 : -1)); x.lineTo(128, y + 6 + (i % 2 ? 6 : -1)); x.lineTo(0, y + 6); x.fill(); } x.restore();
}
function drawArm(x, c) {
  if (OUTFIT[c.shirt]) return OUTFIT[c.shirt].arm(x, c);
  const L = SLEEVE[c.shirt] * 128; x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128);
  if (L) { x.save(); x.beginPath(); x.rect(0, 0, 128, L); x.clip(); fabric(x, c, .95); x.restore(); x.fillStyle = shade(c.shirt === 'jacket' || c.shirt === 'jersey' ? c.shirtC2 : c.shirtC, .74); x.fillRect(0, L - 7, 128, 7); }
  if (c.shirt === 'wraith') { rip(x, c.skin, [[24, 30, 58, 20]]); x.fillStyle = '#121214'; x.fillRect(0, 20, 128, 5); for (const [y, h] of [[54, 7], [88, 7], [97, 6]]) { x.fillStyle = y === 54 ? shade(c.shirtC, 1.35) : '#17171a'; x.fillRect(0, y, 128, h); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, y, 128, 1.5); } } // tears and wraps
  if (c.shirt === 'hare') { stains(x, 8, 4); x.fillStyle = shade(c.shirtC, .8); x.fillRect(0, 34, 128, 11); x.fillStyle = shade(c.shirtC, 1.4); x.fillRect(0, 38, 128, 2); wraps(x, c.shirtC, 62, 108); } // arm band and bandaged forearms
  if (c.gloves !== 'none') { x.fillStyle = c.gloves; x.fillRect(0, 106, 128, 22); }
}
function drawLeg(x, c, front) {
  const O = OUTFIT[c.pants]; if (O) { O.leg(x, c, front); if (O.skirt) { x.fillStyle = c.pantsC; x.fillRect(0, 0, 128, 18); } return; } // the hips are under the skirt
  const P = c.pantsC, d = shade(P, .74), s = c.pants; x.fillStyle = P; x.fillRect(0, 0, 128, 128);
  if (s === 'camo') blotch(x, [shade(P, .65), shade(P, 1.25), '#2c2c24'], 991);
  if (s === 'jeans' || s === 'ripped') { x.fillStyle = shade(P, 1.18); x.globalAlpha = .5; x.beginPath(); x.ellipse(64, 40, 28, 40, 0, 0, TAU); x.fill(); x.globalAlpha = 1; x.strokeStyle = '#d2a35a'; x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(-4, 6, 136, 200); x.setLineDash([]); }
  if (s === 'ripped' && front) { x.fillStyle = c.skin; x.fillRect(26, 58, 62, 12); x.fillRect(42, 76, 50, 6); x.fillStyle = '#e8e4da'; x.fillRect(26, 62, 62, 2); x.fillRect(42, 78, 50, 2); }
  if (s === 'cargo' && !front) { x.fillStyle = d; x.fillRect(26, 40, 76, 40); x.fillStyle = shade(P, .55); x.fillRect(26, 40, 76, 10); }
  if (s === 'joggers' && !front) { x.fillStyle = c.shirtC2; x.fillRect(48, 0, 10, 112); x.fillRect(66, 0, 10, 112); }
  if (s === 'shorts') { x.fillStyle = c.skin; x.fillRect(0, 62, 128, 66); x.fillStyle = d; x.fillRect(0, 56, 128, 6); x.fillStyle = '#efeae0'; x.fillRect(0, 92, 128, 14); }
  if (s === 'skirt') { x.fillStyle = '#26242b'; x.fillRect(0, 0, 128, 128); }
  if (s === 'goth') { x.fillStyle = '#17121e'; x.fillRect(0, 0, 128, 128); x.strokeStyle = shade(c.shirtC2, .9); x.lineWidth = 1.5; for (let i = -128; i < 128; i += 11) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } x.fillStyle = c.shoesC; x.fillRect(0, 62, 128, 66); x.fillStyle = '#c9cbd6'; if (front) for (let j = 68; j < 104; j += 9) x.fillRect(52, j, 24, 2.5); }
  if (s === 'bikini') { x.fillStyle = c.skin; x.fillRect(0, front ? 22 : 14, 128, 114); }
  if (s === 'hare') { x.fillStyle = c.skin; x.fillRect(0, 26, 128, 102); x.fillStyle = shade(P, .7); x.fillRect(0, 22, 128, 5); stains(x, front ? 12 : 21, 6); x.fillStyle = '#231818'; x.fillRect(0, 38, 128, 6); x.fillStyle = '#7a7068'; x.fillRect(front ? 84 : 30, 36, 10, 10); wraps(x, P, 60, 104); }
  if (s === 'wraith') { blotch(x, [shade(P, .7), shade(P, 1.35), shade(P, 1.1)], front ? 523 : 877); if (front) rip(x, c.skin, [[20, 22, 66, 17], [58, 89, 42, 9]]); x.fillStyle = '#111113'; for (const y of [16, 42]) x.fillRect(0, y, 128, 5); x.fillStyle = '#4b4b52'; for (const y of [15, 41]) x.fillRect(front ? 100 : 56, y, 12, 7); }
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 128, 5);
  x.fillStyle = c.shoesC; x.fillRect(0, 103, 128, 25); x.fillStyle = shade(c.shoesC, .55); x.fillRect(0, 121, 128, 7);
  if (front) { x.fillStyle = shade(c.shoesC, 1.5); for (let i = 0; i < 3; i++) x.fillRect(46, 105 + i * 5, 36, 2); }
}
/* Pictures worn by the character. They are small data URLs, decoded once and shared. */
const PICURL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/, picCache = new Map();
function loadPic(src) { let e = picCache.get(src); if (!e) { const im = new Image(); e = { im, ok: false, done: false }; e.wait = new Promise(r => { im.onload = () => { e.ok = im.naturalWidth <= 512 && im.naturalHeight <= 512; e.done = true; r(); }; im.onerror = () => { e.done = true; r(); }; }); picCache.set(src, e); if (PICURL.test(src)) im.src = src; else im.onerror(); } return e.wait; }
const picsWait = c => { const L = ((c && c.pics) || []).filter(p => !(picCache.get(p.img) || {}).done); return L.length ? Promise.all(L.map(p => loadPic(p.img))) : null; }; // null when everything is ready to draw
const limbTwin = k => k.length === 3 ? k[0] + (k[1] === 'R' ? 'L' : 'R') + (k[2] === 'R' ? 'L' : k[2] === 'L' ? 'R' : k[2]) : null;
const picOn = (p, k) => p.k === k ? p : p.b && limbTwin(p.k) === k ? { ...p, x: 128 - p.x, r: -p.r } : null; // where a picture sits on side k, if it is there
function drawPics(x, c, k, over) { for (const o of c.pics || []) { const p = picOn(o, k), e = p && picCache.get(p.img); if (!e || !e.ok || (over !== undefined && !!p.o !== over)) continue; x.save(); x.translate(p.x, p.y); x.rotate(p.r * Math.PI / 180); if (p.f) x.scale(-1, 1); x.imageSmoothingQuality = 'high'; x.drawImage(e.im, -p.w / 2, -p.h / 2, p.w, p.h); x.restore(); } }
const picOver = p => p.u === undefined ? p.k !== 'hF' : !p.u; // lies over 3D clothing; face pictures start underneath so glasses and hair stay visible
function drawOver(cv, c, keys = PKEYS) { const x = cv.getContext('2d'), z = cv.width / 768, o = { pics: (c.pics || []).filter(picOver) }; for (const k of keys) { x.save(); x.scale(z, z); x.translate(REG[k][0] * 128, REG[k][1] * 128); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); x.clearRect(0, 0, 128, 128); drawPics(x, o, k); x.restore(); } }
/* A see-through skin over 3D clothing: each triangle is projected flat onto the body side it faces and trimmed to that side.
   boxes: [[part, centre x, y, z, width, height, depth, sides]] */
function overGeo(src, boxes) {
  const q = src.attributes.position, ix = src.index, P = [], N = [], U = [], v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < ix.count; i += 3) {
    v.forEach((w, j) => w.fromBufferAttribute(q, ix.getX(i + j))); n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize(); const A = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], ax = A.indexOf(Math.max(...A)), dir = n.getComponent(ax) > 0 ? 1 : -1, s = ['LR', 'UT', 'FB'][ax][dir > 0 ? 1 : 0];
    for (const [part, x, y, z, w, h, d, sides] of boxes) {
      const mid = [x, y, z][ax]; if (!sides.includes(s) || ((v[0].getComponent(ax) + v[1].getComponent(ax) + v[2].getComponent(ax)) / 3 - mid) * dir < 0) continue; // skip faces that look inwards
      let poly = v.map(o => { const X = (o.x - x) / w, Y = (o.y - y) / h, Z = (o.z - z) / d; const [a, b] = { R: [-Z, Y], L: [Z, Y], F: [-X, Y], B: [X, Y], T: [X, -Z], U: [X, Z] }[s]; return [a + .5, b + .5, o.x, o.y, o.z]; });
      for (const [c, lim, sg] of [[0, .004, 1], [0, .996, -1], [1, .004, 1], [1, .996, -1]]) { const out = []; poly.forEach((a, j) => { const b = poly[(j + 1) % poly.length], da = (a[c] - lim) * sg, db = (b[c] - lim) * sg; if (da >= 0) out.push(a); if (da * db < 0) out.push(a.map((m, t) => m + (b[t] - m) * da / (da - db))); }); poly = out; }
      const [c, r] = REG[pkey(part, s)]; for (let j = 1; j < poly.length - 1; j++) for (const t of [poly[0], poly[j], poly[j + 1]]) { P.push(t[2], t[3], t[4]); N.push(n.x, n.y, n.z); U.push((c + t[0]) / 6, 1 - (r + 1 - t[1]) / 6); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
function drawHareFace(x, c) { // worn bone mask: hollow eyes, small nose, cracks and red streaks
  x.shadowBlur = 0; x.fillStyle = '#cfc4b4'; x.fillRect(0, 0, 128, 128); x.globalAlpha = .45; blotch(x, ['#b3a594', '#e4dccf', '#a08f80'], 63); x.globalAlpha = 1;
  x.fillStyle = '#171012'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 12, 60); x.quadraticCurveTo(64 + s * 24, 38, 64 + s * 46, 46); x.quadraticCurveTo(64 + s * 50, 66, 64 + s * 34, 73); x.quadraticCurveTo(64 + s * 18, 74, 64 + s * 12, 60); x.fill(); }
  for (const X of [35, 93]) { x.fillStyle = c.eyes; x.beginPath(); x.ellipse(X, 58, 5.5, 4.5, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.fillRect(X + 1, 55, 2.5, 2.5); }
  x.fillStyle = '#3a2224'; x.beginPath(); x.moveTo(56, 87); x.lineTo(72, 87); x.lineTo(64, 95); x.fill(); x.strokeStyle = '#3a2224'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(64, 94); x.lineTo(64, 104); x.moveTo(48, 107); x.quadraticCurveTo(56, 111, 64, 104); x.quadraticCurveTo(72, 111, 80, 107); x.stroke();
  x.strokeStyle = '#6d5c50'; x.lineWidth = 1.8; for (const P of [[[70, 0], [66, 14], [73, 24], [68, 36]], [[20, 18], [30, 26], [26, 36]], [[110, 82], [100, 90], [104, 102]], [[22, 84], [30, 96], [25, 108]]]) { x.beginPath(); P.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); }
  for (const [X, Y, w, h] of [[88, 8, 5, 34], [96, 14, 3, 22], [30, 72, 4, 32], [38, 73, 3, 18], [94, 73, 4, 26], [50, 16, 3, 13]]) { x.fillStyle = 'rgba(122,14,22,.88)'; x.fillRect(X, Y, w, h); x.beginPath(); x.arc(X + w / 2, Y + h, w * .7, 0, TAU); x.fill(); }
}
function drawSkullFace(x, c) { // white skull paint, black hollows, eyes that stay readable
  x.shadowBlur = 0; x.fillStyle = '#121113'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ddd8ce'; x.beginPath(); x.moveTo(18, 20); x.lineTo(110, 20); x.lineTo(118, 56); x.lineTo(108, 78); x.lineTo(92, 82); x.lineTo(90, 116); x.lineTo(76, 124); x.lineTo(52, 124); x.lineTo(38, 116); x.lineTo(36, 82); x.lineTo(20, 78); x.lineTo(10, 56); x.closePath(); x.fill();
  x.globalAlpha = .5; blotch(x, ['#c3bdb1', '#efebe3'], 41); x.globalAlpha = 1; x.fillStyle = '#121113'; x.fillRect(0, 0, 9, 128); x.fillRect(119, 0, 9, 128); x.fillRect(0, 84, 34, 44); x.fillRect(94, 84, 34, 44);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 8, 50); x.lineTo(64 + s * 20, 38); x.lineTo(64 + s * 48, 34); x.lineTo(64 + s * 50, 58); x.lineTo(64 + s * 38, 72); x.lineTo(64 + s * 16, 68); x.closePath(); x.fill(); }
  x.beginPath(); x.moveTo(64, 66); x.lineTo(75, 86); x.lineTo(66, 88); x.lineTo(64, 84); x.lineTo(62, 88); x.lineTo(53, 86); x.closePath(); x.fill();
  for (const X of [36, 92]) { x.fillStyle = '#f4efe8'; x.beginPath(); x.ellipse(X, 55, 10, 5.5, 0, 0, TAU); x.fill(); x.fillStyle = c.eyes; x.beginPath(); x.arc(X, 55, 5.2, 0, TAU); x.fill(); x.fillStyle = '#120d0d'; x.beginPath(); x.arc(X, 55, 2.4, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.fillRect(X + 1, 52, 2.5, 2.5); }
  x.strokeStyle = '#121113'; x.lineWidth = 7; x.beginPath(); x.moveTo(20, 40); x.lineTo(54, 50); x.moveTo(108, 40); x.lineTo(74, 50); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(36, 104); x.lineTo(92, 104); for (let i = 0; i < 8; i++) { x.moveTo(40 + i * 7, 95); x.lineTo(40 + i * 7, 114); } x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(70, 20); x.lineTo(66, 32); x.lineTo(71, 40); x.stroke();
}
function drawFace(x, c, arr, painted) { // skin, then paint, then the expression on top so paint never covers it
  x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); overlayPaint(x, arr); if (painted) drawPics(x, c, 'hF', false); let n = 0, dark = 0; if (arr) for (let i = PN * 6; i < PN * 21; i++) if (arr[i]) { n++; const v = parseInt(arr[i].slice(1), 16); if ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11 < 75) dark++; }
  const night = dark > PN * 15 * .3; if (night) { x.shadowColor = '#fff'; x.shadowBlur = 5; } // light edge keeps brows and mouth readable on dark paint
  const f = c.face, dk = shade(c.skin, .62), ink = '#1d1412';
  if (c.face === 'skull') return drawSkullFace(x, c); if (c.face === 'hare') return drawHareFace(x, c);
  if (f === 'moody') return moodyFace(x, c); if (OUTFIT[f]) return OUTFIT[f].face(x, c);
  x.fillStyle = night ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.1)'; x.fillRect(58, 66, 12, 12);
  const eye = (cx) => {
    const squint = f === 'tired' ? 4 : f === 'angry' ? 5 : f === 'shout' ? 11 : 7.5;
    if (f === 'cheery') { x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); x.arc(cx, 62, 9, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); return; }
    x.fillStyle = '#fbf8f2'; x.beginPath(); x.ellipse(cx, 57, 12, squint / 2 + 2, 0, 0, TAU); x.fill(); x.fillStyle = c.eyes; x.beginPath(); x.ellipse(cx, 56.5, 6, Math.min(5, squint / 2 + 1.4), 0, 0, TAU); x.fill(); x.fillStyle = ink; x.beginPath(); x.ellipse(cx, 56.5, 3, 2.3, 0, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.fillRect(cx + 1, 54, 2.4, 1.6); x.strokeStyle = ink; x.lineWidth = c.body === 'female' ? 4 : 3; x.beginPath(); x.ellipse(cx, 57, 13, squint / 2 + 2.6, 0, Math.PI * 1.03, Math.PI * 1.97); x.stroke(); x.lineWidth = 1.2; x.strokeStyle = dk; x.beginPath(); x.ellipse(cx, 57, 12, squint / 2 + 2.6, 0, .25, Math.PI - .25); x.stroke();
    if (f === 'tired') { x.strokeStyle = dk; x.lineWidth = 2; x.beginPath(); x.arc(cx, 60, 11, .5, 2.6); x.stroke(); }
  };
  eye(38); eye(90);
  x.strokeStyle = shade(c.hairC, .8); x.lineWidth = c.body === 'female' ? 4 : 6; x.lineCap = 'round';
  const tilt = { angry: 7, shout: 5, smirk: 2, tired: -4, cheery: -3 }[f] || 0; x.beginPath(); x.moveTo(26, 42 - tilt); x.lineTo(50, 42 + tilt); x.moveTo(78, 42 + tilt - (f === 'smirk' ? 7 : 0)); x.lineTo(102, 42 - tilt - (f === 'smirk' ? 4 : 0)); x.stroke();
  if (c.beard !== 'none') { x.fillStyle = c.hairC; if (c.beard === 'stubble') { x.globalAlpha = .22; x.fillRect(0, 80, 128, 48); x.globalAlpha = 1; } if (c.beard === 'full') { x.beginPath(); x.moveTo(0, 60); x.quadraticCurveTo(16, 84, 40, 80); x.lineTo(88, 80); x.quadraticCurveTo(112, 84, 128, 60); x.lineTo(128, 128); x.lineTo(0, 128); x.fill(); } if (c.beard === 'tache') { x.beginPath(); x.ellipse(52, 84, 15, 6, -.2, 0, TAU); x.ellipse(76, 84, 15, 6, .2, 0, TAU); x.fill(); } }
  const lip = c.body === 'female' ? '#9d3f3c' : shade(c.skin, .5); x.strokeStyle = lip; x.fillStyle = '#3d0f10'; x.lineWidth = 4.5; x.beginPath();
  if (f === 'grin' || f === 'cheery') { x.arc(64, 86, 20, .15, Math.PI - .15); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(48, 90, 32, 6); }
  else if (f === 'shout') { x.ellipse(64, 100, 17, 13, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(52, 90, 24, 5); }
  else { if (f === 'angry') { x.moveTo(46, 101); x.quadraticCurveTo(64, 92, 82, 101); } else if (f === 'smirk') { x.moveTo(48, 97); x.quadraticCurveTo(70, 102, 86, 90); } else if (f === 'tired') { x.moveTo(50, 98); x.lineTo(78, 98); } else { x.moveTo(48, 95); x.quadraticCurveTo(64, 97.5, 80, 95); } x.stroke(); }
  if (f === 'scarred') { x.strokeStyle = '#a4483f'; x.lineWidth = 4; x.beginPath(); x.moveTo(98, 34); x.lineTo(84, 82); x.stroke(); x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(90 - i * 2.5, 48 + i * 9); x.lineTo(98 - i * 2.5, 51 + i * 9); x.stroke(); } }
}
function overlayPaint(x, arr) { if (!arr) return; const s = 128 / PN; for (let i = 0; i < arr.length; i++) if (arr[i]) { x.fillStyle = arr[i]; x.fillRect((i % PN) * s, Math.floor(i / PN) * s, s + .4, s + .4); } }
function drawRegion(x, c, k, painted = true) {
  const p = k[0], s = k === 'front' ? 'F' : k === 'back' ? 'B' : k[k.length - 1], flat = v => { x.fillStyle = v; x.fillRect(0, 0, 128, 128); };
  if (k === 'front' || k === 'back') drawTorso(x, c, k); else if (p === 'h') s === 'F' ? drawFace(x, c, painted && c.paint && c.paint.hF, painted) : flat(c.face === 'skull' ? '#121113' : c.face === 'hare' ? '#b8ab9b' : c.skin);
  else if (p === 't') { if (s === 'R' || s === 'L') drawTorso(x, c, 'side'); else if (['tank', 'bikini', 'summer'].includes(c.shirt)) flat(c.skin); else fabric(x, c); }
  else if (p === 'a') { if (s === 'T') { if (['tank', 'bikini', 'hare', 'summer'].includes(c.shirt)) flat(c.skin); else fabric(x, c); } else if (s === 'U') flat(c.gloves === 'none' ? c.skin : c.gloves); else drawArm(x, c); }
  else if (s === 'T') flat(c.pants === 'skirt' || c.pants === 'goth' ? '#26242b' : c.pantsC); else if (s === 'U') flat(shade(c.shoesC, c.pants === 'summer' ? .85 : .5)); else if (c.pants === 'summer') summerLeg(x, c, k[1], s); else drawLeg(x, c, s === 'F' || s === 'B');
  if (painted && k !== 'hF') overlayPaint(x, c.paint && c.paint[k]);
  if (painted) { x.shadowBlur = 0; x.shadowColor = 'transparent'; drawPics(x, c, k, k === 'hF' ? true : undefined); }
}
function drawAtlas(cv, c, keys = PKEYS) {
  const x = cv.getContext('2d');
  const z = cv.width / 768; for (const k of keys) { x.save(); x.scale(z, z); x.translate(REG[k][0] * 128, REG[k][1] * 128); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); drawRegion(x, c, k); x.restore(); }
}
function mapFaces(g, faces) { // faces: region per box face
  const uv = g.attributes.uv, q = g.parameters, X = (q.widthSegments || 4) + 1, Y = (q.heightSegments || 4) + 1, Z = (q.depthSegments || 4) + 1, side = []; [Z * Y, Z * Y, X * Z, X * Z, X * Y, X * Y].forEach((n, f) => { while (n--) side.push(f); });
  for (let i = 0; i < uv.count; i++) { const [a, b] = REG[faces[side[i]]], u = clamp(uv.getX(i), .012, .988), v = clamp(uv.getY(i), .012, .988); uv.setXY(i, (a + u) / 6, 1 - (b + 1 - v) / 6); }
  return g;
}

/* ---------- 3D hair and gear ---------- */
function headGear(c) {
  const L = [], h = c.hairC, hc = c.hatC, covered = ['helmet', 'beanie', 'cap', 'cowboy', 'beret'].includes(c.hat) || c.faceAcc === 'balaclava';
  const cap = () => L.push(Bx(.47, .13, .46, 0, .405, .012, h, 0, 0, 0, .05)), backH = (H = .24) => L.push(Bx(.46, H, .09, 0, .40 - H / 2, .2, h, 0, 0, 0, .035));
  const sides = (H, d = .26) => { for (const s of [-1, 1]) L.push(Bx(.055, H, d, s * .222, .4 - H / 2, .09, h)); };
  let H = c.faceAcc === 'balaclava' ? 'none' : c.hair; if (covered && ['afro', 'spiky', 'mohawk', 'buns', 'swept'].includes(H)) H = 'short';
  if (H === 'buzz') L.push(Bx(.45, .1, .43, 0, .39, .01, h, 0, 0, 0, .04), Bx(.44, .16, .05, 0, .33, .185, h));
  if (H === 'short') { cap(); backH(); sides(.15); if (!covered) L.push(Bx(.36, .07, .07, -.02, .395, -.2, h, .3)); }
  if (H === 'swept') { cap(); backH(); sides(.17); L.push(Bx(.4, .12, .16, .03, .46, -.13, h, .25, 0, -.18, .05), Bx(.2, .1, .1, .12, .41, -.2, h, 0, 0, -.4)); }
  if (H === 'spiky') { cap(); backH(); sides(.14); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .05 + (i % 3) * .07; L.push(tint(place(new THREE.ConeGeometry(.07, .2, 6), Math.cos(a) * r, .5, Math.sin(a) * r, Math.sin(a) * .5, 0, -Math.cos(a) * .5), h)); } }
  if (H === 'mohawk') { L.push(Bx(.435, .06, .42, 0, .385, .0, shade(h, .55))); for (let i = 0; i < 6; i++) L.push(Bx(.08, .2 - Math.abs(i - 2) * .02, .09, 0, .5 - Math.max(0, i - 3) * .07, -.17 + i * .078, h, -.12 * (i - 2))); }
  if (H === 'bob') { cap(); backH(.38); sides(.36); L.push(Bx(.42, .1, .06, 0, .37, -.2, h)); }
  if (H === 'shag') L.push(...shagHair(h));
  if (H === 'long') { cap(); L.push(Bx(.46, .66, .09, 0, .07, .215, h, 0, 0, 0, .035)); sides(.42, .22); if (c.hat !== 'hare') L.push(Bx(.24, .1, .06, -.09, .375, -.2, h, 0, 0, .15)); }
  if (H === 'pony') { cap(); backH(.2); sides(.17); L.push(Sp(.06, 0, .36, .27, '#e4dccb'), Bx(.13, .42, .11, 0, .17, .31, h, .15, 0, 0, .05), Bx(.2, .09, .06, .1, .385, -.2, h, 0, 0, -.2)); }
  if (H === 'buns') { cap(); backH(.22); sides(.2); L.push(Sp(.1, .19, .5, .07, h), Sp(.1, -.19, .5, .07, h), Bx(.42, .08, .05, 0, .38, -.2, h)); }
  if (H === 'afro') L.push(Sp(.33, 0, .4, .06, h, 1, .88, .92));
  if (H === 'braids') { cap(); backH(.22); sides(.2); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.push(Sp(.05, s * .235, .2 - i * .08, .08, i === 4 ? '#c8321f' : h)); }
  if (c.hat === 'cap') L.push(Bx(.49, .16, .48, 0, .42, .01, hc, 0, 0, 0, .06), Bx(.4, .03, .22, 0, .37, -.31, shade(hc, .75), .08), Sp(.025, 0, .505, .01, shade(hc, .6)));
  if (c.hat === 'beanie') L.push(Bx(.48, .2, .47, 0, .46, .01, hc, 0, 0, 0, .09), Bx(.5, .1, .49, 0, .37, .01, shade(hc, .75), 0, 0, 0, .03), Sp(.06, 0, .59, .01, shade(hc, 1.4)));
  if (c.hat === 'helmet') L.push(Bx(.52, .24, .51, 0, .43, .015, hc, 0, 0, 0, .1), Bx(.05, .2, .24, .25, .27, .05, shade(hc, .7)), Bx(.05, .2, .24, -.25, .27, .05, shade(hc, .7)), Bx(.12, .08, .04, 0, .45, -.25, '#1d1f1e'));
  if (c.hat === 'headset') L.push(Bx(.52, .05, .08, 0, .475, .02, '#1d1e22'), Bx(.05, .3, .06, .25, .34, .02, '#1d1e22'), Bx(.05, .3, .06, -.25, .34, .02, '#1d1e22'), Cy(.085, .085, .07, .25, .2, .02, hc, 0, 0, Math.PI / 2), Cy(.085, .085, .07, -.25, .2, .02, hc, 0, 0, Math.PI / 2), Bx(.02, .02, .2, -.24, .1, -.1, '#1d1e22', .2));
  if (c.hat === 'cowboy') L.push(Cy(.42, .42, .03, 0, .4, 0, hc, 0, 0, 0, 24), Bx(.34, .22, .36, 0, .5, 0, hc, 0, 0, 0, .1), Cy(.2, .2, .04, 0, .43, 0, '#1f1512', 0, 0, 0, 20));
  if (c.hat === 'crown') { L.push(Cy(.24, .22, .1, 0, .47, 0, '#e2b13c', 0, 0, 0, 18)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L.push(tint(place(new THREE.ConeGeometry(.05, .13, 4), Math.cos(a) * .21, .57, Math.sin(a) * .21), '#e2b13c'), Sp(.022, Math.cos(a) * .235, .47, Math.sin(a) * .235, hc)); } }
  if (c.hat === 'horns') for (const s of [-1, 1]) L.push(Cy(.045, .07, .14, s * .17, .47, -.06, hc, 0, 0, -s * .5), tint(place(new THREE.ConeGeometry(.045, .18, 10), s * .235, .6, -.06, 0, 0, -s * .12), shade(hc, .5)));
  if (c.hat === 'beret') L.push(Cy(.27, .23, .07, .05, .455, .02, hc, 0, 0, -.18, 20), Bx(.46, .05, .45, 0, .4, .01, shade(hc, .6)));
  if (c.hat === 'cone') L.push(Bx(.44, .04, .44, 0, .43, 0, '#e4571b'), Cy(.05, .17, .42, 0, .65, 0, '#ee5a1c', 0, 0, 0, 18), Cy(.095, .135, .12, 0, .66, 0, '#f4efe6', 0, 0, 0, 18));
  if (OUTFIT[c.hat] && OUTFIT[c.hat].hat) L.push(...OUTFIT[c.hat].hat(c));
  if (c.hat === 'hare') { // mask edge, snout, tall worn ears and loose locks of hair
    const d = shade(hc, .78), p = '#8f5c58'; L.push(Bx(.45, .06, .06, 0, .405, -.2, hc, 0, 0, 0, .025), Bx(.1, .075, .035, 0, .125, -.212, hc, 0, 0, 0, .016), Bx(.045, .024, .02, 0, .15, -.232, '#3a2224', 0, 0, 0, .008));
    for (const s of [-1, 1]) L.push(Bx(.035, .36, .07, s * .222, .215, -.18, d, 0, 0, 0, .015), Bx(.105, .3, .05, s * .125, .56, -.1, hc, .06, 0, s * -.12, .024), Bx(.085, .22, .044, s * (s > 0 ? .175 : .158), .775, s > 0 ? -.075 : -.1, hc, s > 0 ? .25 : .02, 0, s * -.2, .021), Bx(.056, .27, .02, s * .125, .57, -.124, p, .06, 0, s * -.12, .009), Bx(.044, .17, .02, s * (s > 0 ? .175 : .158), .765, s > 0 ? -.1 : -.123, p, s > 0 ? .25 : .02, 0, s * -.2, .009), Bx(.07, .5, .09, s * .232, -.02, .13, h, .05, 0, s * .05, .03), Bx(.05, .3, .05, s * .238, .2, -.05, h, 0, 0, s * .02, .02));
    L.push(Bx(.11, .05, .056, .172, .72, -.08, '#7a1218', .2, 0, -.2, .012)); }
  if (c.hat === 'hood') { // open hood, headset over it and a wrapped scarf
    const d = shade(hc, .72), e = shade(hc, 1.14), ph = '#7d7867', k = '#17171a';
    L.push(Bx(.52, .1, .5, 0, .455, .02, hc, 0, 0, 0, .05), Bx(.3, .08, .34, 0, .505, .05, e, .08, 0, 0, .035), Bx(.52, .5, .1, 0, .22, .235, hc, 0, 0, 0, .045)); for (const s of [-1, 1]) L.push(Bx(.06, .5, .42, s * .24, .22, .045, s > 0 ? hc : d, 0, 0, 0, .025), Bx(.05, .4, .07, s * .235, .22, -.2, e, 0, 0, s * .05, .02), Bx(.27, .06, .08, s * .118, .425, -.215, e, 0, 0, s * -.22, .025), Bx(.035, .3, .03, s * .198, .22, -.212, h, 0, 0, s * .05, .01));
    L.push(Bx(.055, .17, .035, -.07, .36, -.222, h, 0, 0, .5, .012), Bx(.6, .05, .08, 0, .555, .03, k, 0, 0, 0, .02)); for (const s of [-1, 1]) L.push(Bx(.045, .32, .065, s * .295, .4, .03, k, 0, 0, 0, .015), Cy(.1, .1, .085, s * .305, .215, .03, ph, 0, 0, Math.PI / 2), Cy(.062, .062, .1, s * .312, .215, .03, k, 0, 0, Math.PI / 2));
    L.push(Bx(.6, .1, .5, 0, -.045, .02, hc, 0, 0, .05, .045), Bx(.55, .1, .3, .01, .02, .1, d, .05, 0, -.05, .04), Bx(.52, .085, .14, .01, -.03, -.205, e, .25, 0, -.07, .035), Bx(.48, .09, .13, -.02, -.1, -.2, d, .25, 0, .1, .04)); }
  const fa = c.faceAcc;
  if (fa === 'shades') L.push(Bx(.17, .09, .03, .1, .235, -.215, '#141214'), Bx(.17, .09, .03, -.1, .235, -.215, '#141214'), Bx(.44, .025, .03, 0, .27, -.212, '#141214'), Bx(.02, .025, .3, .222, .265, -.07, '#141214'), Bx(.02, .025, .3, -.222, .265, -.07, '#141214'));
  if (fa === 'glasses') for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(.065, .012, 6, 18); L.push(tint(place(t, s * .088, .235, -.215), '#2a1c18'), Bx(.02, .02, .3, s * .222, .245, -.07, '#2a1c18')); if (s > 0) L.push(Bx(.05, .015, .015, 0, .24, -.218, '#2a1c18')); }
  if (fa === 'balaclava') L.push(Bx(.455, .22, .44, 0, .385, 0, hc === c.skin ? '#222' : '#26262a', 0, 0, 0, .06), Bx(.455, .2, .44, 0, .08, 0, '#26262a', 0, 0, 0, .06), Bx(.455, .3, .28, 0, .23, .08, '#26262a', 0, 0, 0, .05), Bx(.05, .12, .03, 0, .23, -.2, '#26262a'));
  if (fa === 'gas') L.push(Bx(.36, .3, .07, 0, .2, -.215, '#2c3029', 0, 0, 0, .03), Cy(.075, .075, .05, .095, .245, -.25, '#8fd0c2', Math.PI / 2), Cy(.075, .075, .05, -.095, .245, -.25, '#8fd0c2', Math.PI / 2), Cy(.07, .085, .12, 0, .09, -.29, '#4b4f45', Math.PI / 2), Bx(.45, .04, .43, 0, .25, .01, '#1e201c'));
  if (fa === 'patch') L.push(Bx(.12, .1, .025, .1, .235, -.212, '#171313'), Bx(.445, .025, .43, 0, .295, 0, '#171313', 0, 0, .12));
  if (fa === 'bandana') L.push(Bx(.44, .19, .43, 0, .085, -.005, hc, 0, 0, 0, .05), Bx(.1, .16, .05, .05, .02, .23, shade(hc, .75), .3));
  if (fa === 'nvg') L.push(Bx(.46, .05, .44, 0, .31, .01, '#1d201c'), Cy(.05, .055, .14, .07, .235, -.28, '#2b3029', Math.PI / 2), Cy(.05, .055, .14, -.07, .235, -.28, '#2b3029', Math.PI / 2), Cy(.04, .04, .01, .07, .235, -.355, '#5dff7a', Math.PI / 2), Cy(.04, .04, .01, -.07, .235, -.355, '#5dff7a', Math.PI / 2));
  return L;
}
function bodyGear(c, D) { // torso origin is the hip line
  const L = [], w = D.tw, d = D.td, b = c.shirtC2, k = c.backC;
  if (c.shirt === 'tactical') { L.push(Bx(.07, .15, .05, -w * .3, .48, -d / 2 - .07, '#191b1a')); }
  if (c.shirt === 'hoodie') L.push(Bx(w * .7, .15, .17, 0, .62, d / 2 + .04, shade(c.shirtC, .82), .3, 0, 0, .06));
  if (c.shirt === 'jacket') L.push(Bx(w * .66, .08, d * 1.04, 0, .675, .01, shade(c.shirtC, .72), 0, 0, 0, .035));
  if (c.pants === 'summer' || OUTFIT[c.pants] && OUTFIT[c.pants].bare) L.push(Bx(.01, .01, .01, 0, .3, 0, '#2a1d16')); // its cords are drawn on, so no belt
  else L.push(D.curve ? tint(curve(place(rbox(w * 1.03, .06, d * 1.05, .01, [28, 4, 4]), 0, .025, 0), d), c.pants === 'bikini' ? shade(c.pantsC, .85) : ['wraith', 'hare'].includes(c.pants) ? '#1d1414' : '#2a1d16') : Bx(w * .99, .06, d * 1.05, 0, .025, 0, c.pants === 'bikini' ? shade(c.pantsC, .85) : c.pants === 'wraith' ? '#151517' : '#2a1d16'), Bx(.01, .01, .01, 0, .3, 0, '#2a1d16')); // tiny piece hidden inside the torso: it holds the old buckle's place so saved piece colours still match
  const own = OUTFIT[c.pants] && OUTFIT[c.pants].skirt; if (c.pants === 'goth' || own) for (const [h, r, col, y] of own ? own(c) : [[.36, 1, c.pantsC, 0], [.05, 1.03, c.shirtC2, -.325]]) { // layered skirt with a bright hem
    const g = new THREE.CylinderGeometry(w * (h > .1 ? .72 : .985) * r, w * 1.02 * r, h, 4, 6, true).rotateY(Math.PI / 4).scale(1.05, 1, d / w * 1.12); if (D.curve) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getZ(i) > 0) { const Y = q.getY(i) - h / 2 + .03 + y; q.setZ(i, q.getZ(i) + .115 * (Y < -.035 ? 1 : seatAt(.1, Y) / .118)); } } g.computeVertexNormals(); const inn = g.clone().scale(.975, 1, .975), ix = inn.index; if (own) inn.userData = {}; /* its own colour record, or the lining's shade ends up on the outside too */ for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } L.push(tint(place(g, 0, .03 - h / 2 + y, 0), col), tint(place(inn, 0, .03 - h / 2 + y, 0), shade(col, .5)));
  }
  if (c.shirt === 'goth') for (const s of [-1, 1]) L.push(Bx(.15, .2, .025, s * .16, .74, d / 2 + .0, k === c.backC ? shade(c.shirtC, 1.1) : c.shirtC, .15, s * .5, s * -.2, .01)); // standing collar
  if (c.pants === 'hare') { const F = -d / 2 - .03; L.push(Bx(w * 1.02, .03, .03, 0, .062, F + .012, '#33201d', 0, 0, -.05, .01), Bx(.085, .085, .022, 0, .035, F - .008, '#8a8078', 0, 0, 0, .012), Bx(.05, .05, .026, 0, .035, F - .008, '#1d1414', 0, 0, 0, .006), ...row(5, i => Bx(.018, .03, .014, .09 + i * .03, .012 - Math.sin(i / 4 * Math.PI) * .05, F - .004, i % 2 ? '#8a8078' : '#625a54', 0, 0, i * .35 - .7, .005))); } // buckle and hanging chain
  if (c.pants === 'wraith') { const F = -d / 2 - .035, q = '#1a1a1d', y = '#27272b'; L.push(Bx(.12, .075, .035, 0, .03, F, '#45454c', 0, 0, 0, .01), Bx(.06, .04, .02, 0, .03, F - .02, q)); for (const s of [-1, 1]) L.push(Bx(.06, .13, .12, s * (w * .53 + .01), .02, -.02, y, 0, 0, 0, .015), Bx(.065, .04, .125, s * (w * .53 + .01), .07, -.02, q, 0, 0, 0, .01), Bx(.1, .1, .05, s * w * .3, .015, F - .003, y, 0, 0, 0, .015)); } // belt buckle and pouches
  if (c.pants === 'skirt') { const g = new THREE.CylinderGeometry(w * .72, w * .92, .32, 4, D.curve ? 6 : 1, true); g.rotateY(Math.PI / 4); g.scale(1, 1, d / w * 1.12); if (D.curve) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { q.setX(i, q.getX(i) * 1.05); if (q.getZ(i) > 0) q.setZ(i, q.getZ(i) + .115 * (q.getY(i) - .13 < -.035 ? 1 : seatAt(.1, q.getY(i) - .13) / .118)); } } g.computeVertexNormals(); const inner = g.clone(); inner.scale(.97, 1, .97); const ix = inner.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } L.push(tint(place(g, 0, -.13, 0), c.pantsC), tint(place(inner, 0, -.13, 0), shade(c.pantsC, .5))); }
  const z = d / 2 + (c.shirt === 'tactical' ? .06 : 0);
  if (c.back === 'pack') { L.push(Bx(.42, .5, .2, 0, .37, z + .1, k, 0, 0, 0, .06), Bx(.32, .2, .08, 0, .25, z + .23, shade(k, .8), 0, 0, 0, .03), Cy(.07, .07, .44, 0, .66, z + .1, shade(k, 1.25), 0, 0, Math.PI / 2)); for (const s of [-1, 1]) L.push(D.curve ? tint(curve(place(rbox(.06, .5, .02, .008, [4, 24, 4]), s * w * .3, .42, -d / 2 - (c.shirt === 'tactical' ? .065 : .012)), d), shade(k, .7)) : Bx(.06, .5, .02, s * w * .3, .42, -d / 2 - .06, shade(k, .7))); }
  if (c.back === 'cape') L.push(Bx(w * .98, 1.0, .03, 0, .18, z + .09, k, -.09), Bx(w * 1.02, .08, d * 1.12, 0, .665, .02, shade(k, OUTFIT[c.shirt] ? .95 : .7)));
  if (c.back === 'sword') for (const s of [-1, 1]) L.push(Bx(.055, .72, .03, 0, .36, z + .03 + (s > 0 ? .04 : 0), '#23232a', 0, 0, s * .7), Bx(.05, .24, .045, -s * .33, .74, z + .03 + (s > 0 ? .04 : 0), k, 0, 0, s * .7));
  if (c.back === 'radio') L.push(Bx(.32, .38, .15, 0, .4, z + .075, k), Cy(.008, .012, .8, .12, .95, z + .08, '#15171a', 0, 0, 0, 6), Cy(.045, .045, .03, -.06, .5, z + .16, '#15171a', Math.PI / 2), Bx(.16, .05, .02, -.02, .36, z + .155, '#5dff7a'));
  if (OUTFIT[c.shirt] && OUTFIT[c.shirt].gear) L.push(...OUTFIT[c.shirt].gear(c, D)); if (OUTFIT[c.back]) L.push(...OUTFIT[c.back].back(c, z, D));
  if (c.back === 'wings') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.push(Bx(.1, .62 - i * .1, .03, s * (.2 + i * .13), .55 - i * .02 + .08, z + .05 + i * .012, shade(k, 1.2 - i * .16), 0, 0, -s * (.35 + i * .28)));
  return L;
}

/* ---------- build / animate ---------- */
const BODY = { male: { tw: .64, td: .33, aw: .235, lw: .3, sh: 1.07, wa: .93, hip: .95 }, female: { tw: .54, td: .29, aw: .195, lw: .255, sh: 1.02, wa: .8, hip: 1.04, curve: 1 } };
const LEG = .74, TOR = .69;
const BUST = [.3, 1.7]; let bustK = 1; // chest size of the character being built right now
/* female figure: how far the chest and seat stand out at a point (y from the hip line, so the torso and the tops of the legs meet up) */
const _b = (v, w) => Math.exp(-(v / w) * (v / w)), round = (x, y, c, w, u, d) => { const q = 1 - ((Math.hypot(x, .035) - c) / w) ** 2 - (y / (y > 0 ? u : d)) ** 2; return q > 0 ? q ** 1.35 : 0; }; // two soft, rounded forms that meet in the middle
const chestAt = (x, y) => .102 * bustK * round(x, y - .405, .112, .175, .23, .175), seatAt = (x, y) => .118 * round(x, y + .035, .112, .19, .25, .25);
function curve(g, d, ox = 0, oy = 0, oz = 0, hip = 0) { // pushes a piece out along the figure and leans its normals to match
  const p = g.attributes.position, n = g.attributes.normal, h = .004, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz, f = z < 0 ? chestAt : seatAt, s = z < 0 ? -1 : 1, k = clamp(Math.abs(z) / (d * .42), 0, 1), e = f(x, y) * k, N = Math.abs(n.getZ(i));
    v.set(n.getX(i) - (f(x + h, y) - f(x - h, y)) / (2 * h) * N, n.getY(i) - (f(x, y + h) - f(x, y - h)) / (2 * h) * N, n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setZ(i, p.getZ(i) + s * e); if (hip) p.setX(i, p.getX(i) + Math.sign(ox) * hip * _b(y, .2) * clamp((p.getX(i) * Math.sign(ox)) / .1, 0, 1)); }
  return g;
}
function batWing(s, c) { // bones over a membrane
  const S = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(s * p[0], p[1]))), E = (pts, d, col) => tint(new THREE.ExtrudeGeometry(S(pts), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), col), tips = [[.62, .16], [.55, -.2], [.36, -.34], [.14, -.34]], bone = (a, b, w) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), nx = -y / l * w, ny = x / l * w; return E([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx * .3, b[1] - ny * .3], [b[0] + nx * .3, b[1] + ny * .3]], .03, '#1d1626'); };
  const m = new THREE.Mesh(mergeGeo([E([[0, 0], [.3, .3], [.62, .16], [.54, .02], [.55, -.2], [.43, -.17], [.36, -.34], [.25, -.24], [.14, -.34], [.06, -.2]], .012, c), bone([0, 0], [.3, .32], .022), ...tips.map(t => bone([.3, .3], t, .013)), tint(place(new THREE.ConeGeometry(.02, .09, 8), s * .3, .36, 0), '#c9cbd6')]), VC); m.castShadow = true; return m;
}
function buildAvatar(cfg, edit) {
  bustK = clamp(+(cfg.bust ?? 1) || 1, ...BUST); const D = BODY[cfg.body] || BODY.male, cv = document.createElement('canvas'); cv.width = cv.height = cfg.pics && cfg.pics.length || cfg.shirt === 'summer' ? 1536 : 768; const late = picsWait(cfg); let dead = false; movePaint(cfg.paint ||= {}); drawAtlas(cv, cfg);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; if (late) late.then(() => { if (dead) return; drawAtlas(cv, cfg); tex.needsUpdate = true; if (over) { drawOver(over.cv, cfg); over.tex.needsUpdate = true; } if (edit) Stick.draw(); });
  let over = null; if (cfg.pics && cfg.pics.length) { const c = document.createElement('canvas'); c.width = c.height = 1536; drawOver(c, cfg); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; over = { cv: c, tex: t, mat: new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) }; }
  const mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mk = (geo, par) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const grp = (par, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
  CUT = [3, 3, 3]; const F = FIG[cfg.shirt === 'summer' && cfg.pants === 'summer' ? 'summer' : cfg.body] || FIG.male, upper = grp(body, 0, SK.HIP, 0), torso = grp(upper, 0, 0, 0), bareTop = ['tank', 'bikini', 'hare', 'summer'].includes(cfg.shirt), fold = bareTop ? .02 : .11;
  mk(flesh(F, D, 'torso', faceKeys('t'), 0, TOR, D.curve ? [10, 11, 4] : [6, 8, 3], { fold: bareTop ? .012 : .06, shade: bareTop ? .06 : .16 }), torso);
  const add = (L, par, combo, extra = []) => { if (!L.length && !extra.length) return; const T = (cfg.tint || {})[combo] || {}, part = combo[0] === 'h' ? 'head' : 'torso'; let n = 0; L.forEach((g, i) => { if (T[i]) tint(g, T[i]); }); const all = [...L, ...extra], old = over ? mergeGeo(all.map(g => dice(g.clone(), .13))) : null, W = all.map(g => wear(g, F, D, part, cfg)), pieces = W.map(g => n += g.attributes.position.count / 3), m = new THREE.Mesh(facet(crisp(mergeGeo(W)), .12), VC); m.userData = { pieces, combo }; m.castShadow = true; m.receiveShadow = true; par.add(m);
    if (over) { const X = D.lw / 2 + .004, lb = [D.lw * .985, LEG, D.td * .94], o = new THREE.Mesh(crisp(bend(overGeo(old, combo[0] === 'h' ? [['h', 0, .215, 0, .42, .42, .4, 'RLFBTU']] : [['t', 0, TOR / 2, 0, D.tw, TOR, D.td, 'RLFBTU'], ['lR', X, -LEG / 2, 0, ...lb, 'RFB'], ['lL', -X, -LEG / 2, 0, ...lb, 'LFB']]), v => onBody(F, D, part, v, .007))), over.mat); old.dispose(); o.userData.over = true; o.receiveShadow = true; par.add(o); } };
  if (cfg.shirt === 'tactical') for (const f of ['front', 'back']) { // raised plates share the shirt texture, so paint lands on them
    const g = new THREE.BoxGeometry(D.tw * .88, .46, .07, D.curve ? 10 : 6, D.curve ? 8 : 4, 1), uv = g.attributes.uv, q = g.attributes.position, [a, b] = REG[f], s = f === 'front' ? -1 : 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + .5 + s * q.getX(i) / D.tw) / 6, 1 - (b + 1 - clamp((q.getY(i) + .36) / TOR, .19, .85)) / 6);
    for (let i = 0; i < q.count; i++) if (Math.abs(q.getY(i)) > .2) q.setX(i, q.getX(i) * (q.getY(i) > 0 ? .74 : .9)); if (D.curve) curve(g, D.td, 0, .36, s * (D.td / 2 + .025)); g.translate(0, .36, s * (D.td / 2 + .025)); mk(facet(crisp(bend(g, v => onBody(F, D, 'torso', v))), .1), torso);
  }
  if (cfg.pants === 'summer') for (const g of summerSeat(cfg)) torso.add(Object.assign(new THREE.Mesh(g, g.attributes.uv ? summerCloth(cfg) : VC), { castShadow: true, receiveShadow: true }));
  add(bodyGear(cfg, D), torso, ['t', cfg.shirt, cfg.pants, cfg.back].join(), kit(cfg, D));
  const head = grp(upper, 0, SK.SHO, 0); if (F.head) head.scale.setScalar(F.head); mk(flesh(F, D, 'head', faceKeys('h'), .005, .425, F.face ? [18, 26, 6] : [8, 12, 4], {}), head); { const g = new THREE.CylinderGeometry(F.neck * .95, F.neck * 1.12, .15 + (F.up || 0), F.up ? 12 : 8, 2, true).translate(0, .03 + (F.up || 0) / 2, .018), uv = g.attributes.uv, [q, r] = REG.hB; for (let i = 0; i < uv.count; i++) uv.setXY(i, (q + .1 + uv.getX(i) * .8) / 6, 1 - (r + .5) / 6); mk(facet(crisp(g), .05), head); } add(headGear(cfg), head, ['h', cfg.hair, cfg.hat, cfg.faceAcc].join(), headKit(cfg)); if (OUTFIT[cfg.hat]) head.add(Object.assign(new THREE.Mesh(facet(crisp(mergeGeo(OUTFIT[cfg.hat].head(cfg).map(crisp))), .1), VC), { castShadow: true })); if (OUTFIT[cfg.hat] && OUTFIT[cfg.hat].glow) head.add(new THREE.Mesh(crisp(mergeGeo(OUTFIT[cfg.hat].glow(cfg).map(crisp))), BMAT.glow));
  const joints = {}, glove = cfg.gloves === 'none' ? cfg.skin : cfg.gloves;
  const arm = s => { const k = s > 0 ? 'R' : 'L', g = grp(upper, s * F.armX, SK.ARM, 0), K = faceKeys('a' + k), n = 'arm' + k; mk(flesh(F, D, n, K, -.25, .05, [3, 4, 3], { fold, bot: .03, top: .012 }), g); const f = joints['fore' + k] = grp(g, 0, -SK.UA, 0); mk(flesh(F, D, n, K, -.53, -.25, [3, 4, 3], { fold, top: .03, y: -SK.UA }), f); const h = joints['palm' + k] = grp(f, 0, -SK.FA, 0), [p, q] = palm(F, D, s, K, glove); mk(p, h); h.add(new THREE.Mesh(q, VC)); return g; };
  const own = OUTFIT[cfg.pants], lfold = ['bikini', 'summer', 'hare', 'goth', 'skirt', 'shorts'].includes(cfg.pants) || own && own.skirt ? .02 : .11;
  const leg = s => { const k = s > 0 ? 'R' : 'L', g = grp(body, s * F.legX, SK.HIP, 0), K = faceKeys('l' + k), n = 'leg' + k; mk(flesh(F, D, n, K, -.37, 0, F.soft ? [8, 10, 4] : [D.curve ? 6 : 3, D.curve ? 6 : 4, 3], { fold: lfold, bot: .03, top: .02 }), g); const f = joints['shin' + k] = grp(g, 0, -SK.TH, 0); mk(flesh(F, D, n, K, -.62, -.37, F.soft ? [4, 7, 4] : [3, 4, 3], { fold: lfold, top: .03, y: -SK.TH }), f); const pd = pads(F, D, s, cfg); if (pd) { f.add(new THREE.Mesh(pd, VC)); } const t = joints['foot' + k] = grp(f, 0, -SK.SH, 0); mk(boot(F, D, K, s, cfg.pants === 'summer'), t); if (own && own.foot) t.add(new THREE.Mesh(own.foot(cfg, F.leg), VC)); return g; };
  const parts = { head, torso, armR: arm(1), armL: arm(-1), legR: leg(1), legL: leg(-1) };
  const meat = Object.entries(parts).map(([k, g]) => { const L = []; g.traverse(o => o.isMesh && L.push(o)); return [k, L]; }), bare = on => { for (const [k, L] of meat) for (const o of L) o.visible = !(on && (cfg.off || []).includes(k)); }; bare(cfg.offGame); // cfg.off: body parts taken away, always while building and in the game too when offGame is set. Shapes stay.
  settle(cfg.blocks, D); const blocks = addBlocks(parts, cfg.blocks, joints, F, D), at = (x, y, z) => onBody(F, D, 'torso', new THREE.Vector3(x, y, z), .01);
  const wings = cfg.back === 'bat' ? [-1, 1].map(s => { const q = at(s * .06, .5, D.td / 2 + .03), g = grp(torso, q.x, q.y, q.z); g.add(batWing(s, cfg.backC)); return g; }) : null;
  const tails = cfg.back === 'scarf' ? [-1, 1].map(s => { const q0 = at(s * .1, .62, D.td / 2 + .05), g = grp(torso, q0.x, q0.y, q0.z), c1 = cfg.backC, m = new THREE.Mesh(mergeGeo([Bx(.17, .3, .025, 0, -.14, 0, c1, 0, 0, s * .06, .008), Bx(.14, .24, .022, s * -.012, -.38 + (s > 0 ? .05 : 0), .012, shade(c1, .78), .08, 0, s * -.05, .008), ...[-1, 0, 1].map(i => Bx(.032, .11 + (i ? 0 : .05), .018, i * .048 + s * -.02, -.53 + (s > 0 ? .05 : 0), .022, shade(c1, i ? .7 : 1.2), .1, 0, i * .14, .005))]), VC); m.castShadow = true; g.add(m); return g; }) : null; // two loose scarf ends
  CUT = [4, 4, 4];
  const hand = grp(joints.foreR, 0, -SK.FA - .07, 0); hand.name = 'hand'; hand.rotation.x = -Math.PI / 2;
  root.scale.set(cfg.build, cfg.height, cfg.build);
  return { root, body, upper, parts, joints, blocks, hand, F, sleeves: {}, sleeve(k) { return this.sleeves[k] ||= firstArm(this, k); }, wings, tails, mat, tex, cv, cfg, phase: rand(6), D, over, bare, flesh: new Set(meat.flatMap(f => f[1])),
    repaint(keys) { drawAtlas(cv, cfg, keys); tex.needsUpdate = true; if (over) { drawOver(over.cv, cfg, keys); over.tex.needsUpdate = true; } },
    dispose() { dead = true; for (const k in this.sleeves) for (const m of this.sleeves[k]) m.geometry.dispose(); root.parent && root.parent.remove(root); root.traverse(o => { if (o.geometry && o.material !== GUNMAT) o.geometry.dispose(); }); tex.dispose(); mat.dispose(); if (over) { over.tex.dispose(); over.mat.dispose(); } } };
}
const GUNMAT = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#5a5d63', shininess: 42 });
function firstArm(a, k) { // a straight sleeve for your own view, in layout space, with the shapes stuck to that arm
  const D = a.D, g = new THREE.BoxGeometry(D.aw, .68, D.aw * 1.06, 4, 9, 4).translate(0, -.29, 0); mapFaces(g, faceKeys('a' + k.slice(-1))); bend(g, v => { const h = (v.y + .63) / .68, r = (.6 + .34 * Math.min(1, h * 2.2)) * (1 + grain(v.x, v.y, v.z) * .06 - .03), u = v.x / D.aw * 2, w = v.z / (D.aw * .53), e = h > .001 && h < .999 ? 1 : 1; v.x *= r * Math.sqrt(1 - Math.min(1, w * w) / 2.6) * e; v.z *= r * Math.sqrt(1 - Math.min(1, u * u) / 2.6) * e; });
  const L = [new THREE.Mesh(facet(crisp(g), .14), a.mat)], T = {}; for (const b of a.cfg.blocks || []) if (b.at === k) { const o = new THREE.Object3D(); blockPose(o, b); o.updateMatrix(); (T[BMAT[b.m] ? b.m : 'plastic'] ||= []).push(...shapeGeo(b.s).map(q => tint(q, b.c).applyMatrix4(o.matrix))); } for (const m in T) L.push(new THREE.Mesh(crisp(mergeGeo(T[m])), BMAT[m])); return L;
}
function resetPose(a) { a.body.rotation.set(0, 0, 0); a.body.position.set(0, 0, 0); for (const k in a.parts) { a.parts[k].visible = true; a.parts[k].rotation.set(0, 0, 0); } limp(a, 0); }
