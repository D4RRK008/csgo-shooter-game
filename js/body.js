/* Low-poly people. Clothes, gear, paint and pack skins are all laid out on a simple box figure ("layout space"); this file bends that layout
   onto a realistic faceted body, so everything keeps fitting. It also holds the skeleton: hips, knees, ankles, shoulders, elbows and wrists. */
const HS = 1.22; // size of a weapon in someone's hands
const SK = { HIP: .9, SHO: .6, ARM: .54, UA: .29, FA: .26, TH: .43, SH: .37, FT: .1 };
/* rings from bottom to top: [height 0 to 1, half width, depth in front, depth behind] */
const FIG = {
  male: { armX: .222, legX: .098, limb: 1.1, leg: 1.12, neck: .068,
    t: [[0, .162, .1, .112], [.1, .178, .108, .13], [.3, .165, .11, .102], [.52, .184, .126, .112], [.74, .206, .138, .13], [.88, .21, .114, .126], [.955, .186, .09, .11], [1, .078, .06, .076]],
    h: [[0, .05, .09, .03], [.09, .072, .114, .055], [.25, .088, .116, .09], [.42, .097, .112, .112], [.58, .098, .106, .124], [.72, .096, .112, .126], [.88, .08, .092, .11], [1, .036, .04, .058]] },
  female: { armX: .182, legX: .092, limb: .88, leg: 1, neck: .052,
    t: [[0, .156, .094, .106], [.1, .172, .098, .114], [.32, .126, .088, .084], [.54, .142, .1, .092], [.74, .16, .106, .102], [.88, .166, .09, .1], [.955, .148, .074, .088], [1, .06, .05, .06]],
    h: [[0, .042, .084, .03], [.09, .06, .104, .055], [.25, .079, .108, .086], [.42, .091, .104, .108], [.58, .093, .099, .12], [.72, .091, .105, .122], [.88, .076, .087, .106], [1, .034, .037, .055]] },
};
const ARMR = [[0, .026, .03, .03], [.1, .037, .042, .036], [.17, .034, .036, .035], [.3, .047, .047, .049], [.5, .051, .054, .053], [.62, .055, .058, .057], [.78, .064, .068, .066], [.9, .06, .066, .066], [1, .034, .044, .044]];
const LEGR = [[0, .05, .05, .05], [.2, .054, .056, .06], [.36, .061, .059, .077], [.5, .064, .071, .064], [.66, .078, .084, .079], [.85, .09, .094, .098], [1, .09, .092, .1]];
const ringAt = (R, v) => { let i = 0; while (i < R.length - 2 && v > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; };
const along = (T, y) => { let i = 0; while (i < T.length - 2 && y < T[i + 1][0]) i++; const [a, A] = T[i], [b, B] = T[i + 1]; return A + (B - A) * (y - a) / (b - a); }; // [layout height, real height], top to bottom
const ARMY = [[.05, .034], [-.25, -SK.UA], [-.513, -SK.UA - SK.FA], [-.63, -SK.UA - SK.FA - .1]], LEGY = [[0, .03], [-.37, -SK.TH], [-.62, -SK.TH - SK.SH], [-.74, -SK.HIP]];
/* one layout point to its place on the body. gear: pieces worn on top sit a little proud of the surface */
function onBody(F, D, part, v, gear, snug) {
  let hx, hz, R, h, y, rs = .8, k = part === 'head' ? .7 : .85, cx = 0, mul = 1; const Y = v.y;
  if (part === 'torso') { hx = D.tw / 2; hz = D.td / 2; h = Y / TOR; y = -.06 + clamp(h, 0, 1) * (SK.SHO + .06) + (Y - clamp(Y, 0, TOR)) * .95; R = ringAt(F.t, clamp(h, 0, 1)); if (gear && Y < 0) { const q = clamp(-Y / .34, 0, 1), s = F.legX + .086 * F.leg; R = [lerp(Math.max(R[0], s + .012), s + .05, q), lerp(R[1] + .02, .135, q), lerp(R[2] + .01, .15, q)]; } if (gear && h > .9) { const q = ringAt(F.t, .9); R = R.map((a, i) => lerp(a, q[i], .35)); } }
  else if (part === 'head') { hx = .21; hz = .2; h = (Y - .005) / .42; rs = snug || .62; y = .042 + h * .285; y += F.up || 0; R = ringAt(F.h, clamp(gear ? Math.max(h, .3) : h, 0, 1)); if (gear && h > .8) R = R.map((a, i) => lerp(a, ringAt(F.h, .8)[i], snug ? .62 : .5)); }
  else if (part[0] === 'a') { hx = D.aw / 2; hz = D.aw * .53; h = (Y + .63) / .68; y = Y > .05 ? .034 + (Y - .05) : along(ARMY, Y); R = ringAt(F.a || ARMR, clamp(h, 0, 1)); mul = F.limb; rs = .85; if (h > .72) cx = (part === 'armR' ? -1 : 1) * .055 * Math.pow(clamp((h - .72) / .28, 0, 1), 1.4) * F.limb; }
  else { hx = D.lw * .4925; hz = D.td * .47; h = (Y + .74) / .74; y = along(LEGY, Y); R = ringAt(F.l || LEGR, clamp(h, 0, 1)); mul = F.leg; }
  const u = clamp(v.x / hx, -1, 1), w = clamp(v.z / hz, -1, 1), X = u * lerp(1, Math.sqrt(1 - w * w / 2), k), Z = w * lerp(1, Math.sqrt(1 - u * u / 2), k), l = Math.hypot(X, Z), p = gear && l > .3 ? gear / l : 0;
  let x = X * R[0] * mul + X * p + (v.x - u * hx) * rs + cx, z = Z * (Z < 0 ? R[1] : R[2]) * mul + Z * p + (v.z - w * hz) * rs;
  if (part === 'head') { if (w < -.6) z -= F.face ? fineFace(u, h) : features(u, h); if (gear && Y < .1 && v.z > .15) z += Math.min(.06, (.1 - Y) * .3); }
  if (part[0] === 'l' && h < .3 && w < 0) { const q = clamp((.21 - h) / .12, 0, 1); z -= q * .035; } // instep under gear that hangs low
  return v.set(x, y, z);
}
function features(u, h) { // nose, brow, eye sockets, lips and chin on the front of the head
  const a = Math.abs(u), b = (c, w) => Math.max(0, 1 - Math.abs(h - c) / w), n = Math.max(0, 1 - a / .26); return n * (b(.4, .1) * .03 + b(.5, .1) * .017 + b(.32, .05) * .006) - Math.max(0, 1 - Math.abs(a - .42) / .3) * b(.56, .09) * .009 + (a < .75 ? b(.68, .08) * .006 : 0) + Math.max(0, 1 - a / .5) * (b(.25, .07) * .005 + b(.09, .1) * .008);
}
function fineFace(u, h) { // smaller nose, full lips, soft brow and a defined chin
  const a = Math.abs(u), g = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)); return g(a, 0, .1) * (g(h, .43, .055) * .017 + g(h, .53, .09) * .009) + g(a, .14, .07) * g(h, .405, .03) * .005 + g(a, 0, .26) * (g(h, .29, .028) * .006 + g(h, .245, .028) * .006) + g(a, 0, .3) * g(h, .1, .08) * .007 - g(a, .5, .2) * g(h, .56, .065) * .007 + g(a, .4, .35) * g(h, .69, .06) * .004 + g(a, .75, .2) * g(h, .44, .08) * .004;
}
function soften(g, k) { // blend the flat faces towards smooth shading
  const p = g.attributes.position, n = g.attributes.normal, M = {}, key = i => Math.round(p.getX(i) * 5e3) + ',' + Math.round(p.getY(i) * 5e3) + ',' + Math.round(p.getZ(i) * 5e3), v = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < p.count; i++) (M[key(i)] ||= new THREE.Vector3()).add(v.fromBufferAttribute(n, i));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(n, i).lerp(q.copy(M[key(i)]).normalize(), k).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g;
}
const grain = (x, y, z) => { const s = Math.sin(Math.round(x * 500) * 12.9898 + Math.round(y * 500) * 78.233 + Math.round(z * 500) * 37.719) * 43758.5453; return s - Math.floor(s) - .5; };
function facet(g, k) { // each face gets its own slight shade, which is what makes the low-poly look readable in flat light
  const p = g.attributes.position, c = g.attributes.color, C = c ? c.array : new Float32Array(p.count * 3).fill(1); for (let i = 0; i < p.count; i += 3) { const s = 1 + grain(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) * k; for (let j = i * 3; j < i * 3 + 9; j++) C[j] *= s; } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const crisp = g => { const o = g.index ? g.toNonIndexed() : g; if (o !== g) { o.userData = g.userData; g.dispose(); } o.computeVertexNormals(); return o; }; // one flat normal per face
function dice(g, max) { // cut long triangles so they can bend around the body
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, V = [], out = []; for (let i = 0; i < p.count; i++) V.push([p.getX(i), p.getY(i), p.getZ(i)]); const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const cut = (a, b, c, n) => { const x = d(a, b), y = d(b, c), z = d(c, a), m = Math.max(x, y, z); if (m <= max || n > 9) return out.push(...a, ...b, ...c); if (m === x) { const e = mid(a, b); cut(a, e, c, n + 1); cut(e, b, c, n + 1); } else if (m === y) { const e = mid(b, c); cut(a, b, e, n + 1); cut(a, e, c, n + 1); } else { const e = mid(c, a); cut(a, b, e, n + 1); cut(e, b, c, n + 1); } };
  for (let i = 0; i < V.length; i += 3) if (d(V[i], V[i + 1]) > 1e-6 && d(V[i + 1], V[i + 2]) > 1e-6 && d(V[i], V[i + 2]) > 1e-6) cut(V[i], V[i + 1], V[i + 2], 0); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); o.userData = g.userData; g.dispose(); return o;
}
function bend(g, f) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } return g; }
/* worn pieces: tall hats, horns and spikes keep their shape and are only scaled to the head, everything else hugs the body */
function wear(g, F, D, part, c) {
  if (part === 'head') { g.computeBoundingBox(); const b = g.boundingBox; if (b.max.y > .5 && c.hat !== 'hood' && !(['helmet', 'beanie', 'cap', 'beret'].includes(c.hat) && b.min.y > .3 && b.max.x - b.min.x > .3)) { bend(g, v => v.set(v.x * .49, .042 + (v.y - .005) * .679, v.z * .6 + .006)); g.computeVertexNormals(); return crisp(g); } }
  const hair = part === 'head' && g.userData.hair || part === 'head' && c.hairC && g.userData.c && g.userData.c.getHexString() === new THREE.Color(c.hairC).getHexString(); return crisp(bend(dice(g, part === 'head' ? .075 : .13), v => onBody(F, D, part, v, part === 'torso' ? .011 : .005, hair ? c.hair === 'shag' ? .47 : .36 : 0)));
}
/* a piece of the body itself, between two layout heights, with rounded ends where a joint is */
function flesh(F, D, part, keys, y0, y1, n, o = {}) {
  const whole = { torso: [0, TOR, D.tw, D.td], head: [.005, .425, .42, .4] }[part] || (part[0] === 'a' ? [-.63, .05, D.aw, D.aw * 1.06] : [-LEG, 0, D.lw * .985, D.td * .94]), [lo, hi, w, d] = whole, g = new THREE.BoxGeometry(w, y1 - y0, d, ...n).translate(0, (y0 + y1) / 2, 0), uv = g.attributes.uv, p = g.attributes.position, nT = (n[2] + 1) * (n[1] + 1) * 2, nC = (n[0] + 1) * (n[2] + 1), side = i => i < nT || i >= nT + nC * 2, a = (y0 - lo) / (hi - lo), b = (y1 - lo) / (hi - lo), ks = [...keys], v = new THREE.Vector3();
  if (y1 < hi) ks[2] = keys[5]; if (y0 > lo) ks[3] = keys[5]; for (let i = 0; i < uv.count; i++) { if (side(i)) uv.setY(i, lerp(a, b, uv.getY(i))); else if (i < nT + nC && y1 < hi) uv.setY(i, b); else if (i >= nT + nC && y0 > lo) uv.setY(i, a); }
  mapFaces(g, ks); if (D.curve && part === 'torso') curve(g, D.td); if (D.curve && part[0] === 'l') curve(g, D.td, (part === 'legR' ? 1 : -1) * (D.lw / 2 + .004), 0, 0, .026);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const X = v.x, Y = v.y, Z = v.z, top = !side(i) && i < nT + nC, bot = !side(i) && !top, r = o.fold ? 1 + grain(X, Y, Z) * o.fold * (o.keep && Math.abs(Y - y1) + Math.abs(Y - y0) < 1e-4 ? 0 : 1) : 1; onBody(F, D, part, v); v.x *= r; v.z *= r;
    if (top && o.top || bot && o.bot) { const e = 1 - Math.max(Math.abs(X / w * 2), Math.abs(Z / d * 2)) ** 2; v.y += (top ? 1 : -1) * e * (top ? o.top : o.bot); } p.setXYZ(i, v.x, v.y - (o.y || 0), v.z);
  } return F.soft ? facet(soften(crisp(g), part === 'head' ? .9 : F.soft), part === 'head' ? .012 : .035) : facet(crisp(g), part === 'head' ? .05 : o.shade || .16);
}
function boot(F, D, keys, s, bare) { // ankle, heel and toe, wearing the shoe part of the leg picture
  const g = new THREE.BoxGeometry(2, 1, 2, 4, 4, 6), uv = g.attributes.uv, p = g.attributes.position, nT = 7 * 5 * 2, nC = 5 * 7, m = F.leg; for (let i = 0; i < uv.count; i++) if (i < nT || i >= nT + nC * 2) uv.setY(i, uv.getY(i) * .215); else if (i < nT + nC) uv.setY(i, .2); const ks = [...keys]; ks[2] = keys[5]; mapFaces(g, ks);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), h = p.getY(i) + .5, w = p.getZ(i), cap = (w < -.9 ? .36 : w < -.6 ? .46 : w < -.3 ? .66 : 1) * (bare && w < -.3 ? .62 : 1), H = Math.min(h, cap), q = clamp((.62 - H) / .34, 0, 1), Q = q * q * (3 - 2 * q), Z = w * lerp(1, Math.sqrt(1 - u * u / 2), .55), X = u * lerp(1, Math.sqrt(1 - w * w / 2), .6); p.setXYZ(i, X * lerp(bare ? .036 : .058, bare ? .047 : .054, Q) * (w < 0 && Q > .5 ? 1 + w * .1 : 1) * m, -SK.FT + H * .2, Z * (w < 0 ? lerp(bare ? .038 : .058, bare ? .158 : .168, Q) : lerp(bare ? .046 : .062, bare ? .064 : .074, Q)) * m); } return facet(bare ? soften(crisp(g), .5) : crisp(g), bare ? .04 : .14);
}
function palm(F, D, s, keys, c) { // hand with bent fingers: the palm wears the glove part of the arm picture
  const m = lerp(F.limb, 1, .4), g = new THREE.BoxGeometry(.036, .095, .086, 2, 2, 3).translate(0, -.042, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * .15); const ks = [...keys]; ks[2] = keys[3]; mapFaces(g, ks); bend(g, v => { const q = clamp(-v.y / .09, 0, 1); v.x *= (.85 + q * .1) * m; v.z = v.z * (.68 + q * .3) * m; v.y *= m; });
  const L = []; for (let i = 0; i < 4; i++) { const z = (-.033 + i * .0212) * m, k = i % 2 ? shade(c, .9) : c, l = [1, 1.08, 1.02, .86][i]; L.push(Bx(.024 * m, .044 * l * m, .0195 * m, -s * .004, -.104 * m, z, k, 0, 0, s * -.3, .006), Bx(.04 * l * m, .022 * m, .019 * m, -s * .03 * m, -.124 * m, z, k, 0, 0, s * .25, .006), Bx(.02 * m, .034 * m, .0185 * m, -s * .05 * m, -.104 * m, z, k, 0, 0, s * .2, .005)); }
  L.push(Bx(.026 * m, .05 * m, .024 * m, -s * .014 * m, -.045 * m, -.05 * m, c, -.55, 0, s * -.35, .007), Bx(.022 * m, .036 * m, .021 * m, -s * .034 * m, -.082 * m, -.062 * m, shade(c, .93), -.1, 0, s * -.5, .006)); return [facet(crisp(g), .12), facet(crisp(mergeGeo(L.map(crisp))), .12)];
}

/* extra kit that gives soldiers their layered look; always added after the older pieces so saved piece colours still match */
function kit(c, D) {
  const L = [], w = D.tw, d = D.td, k = c.shirtC2, a = shade(k, .72), b = shade(k, 1.25), z = -d / 2;
  if (c.shirt === 'tactical') {
    for (const s of [-1, 1]) L.push(Bx(w * .13, .16, .05, s * w * .3, .64, z - .015, a), Bx(w * .13, .05, d * 1.12, s * w * .3, .685, 0, a), Bx(.05, .2, d * .7, s * (w / 2 + .02), .27, 0, a), Bx(.06, .13, .15, s * (w / 2 + .03), .05, -.02, k), Bx(.066, .04, .155, s * (w / 2 + .03), .1, -.02, a));
    for (let i = -1; i < 2; i++) L.push(D.curve ? tint(curve(place(rbox(w * .2, .17, .075, .012), i * w * .235, .235, z - .1), d), i ? k : b) : Bx(w * .2, .17, .075, i * w * .235, .235, z - .1, i ? k : b, 0, 0, 0, .012), Bx(w * .12, .06, .05, i * w * .235, .335, z - .095, '#1c1d1f', 0, 0, 0, .008));
    L.push(Bx(w * .44, .055, .02, 0, .52, z - .085, b), Bx(.09, .16, .07, w * .34, .57, z - .075, '#23262a', 0, 0, -.08, .012), Bx(.012, .13, .012, w * .43, .69, z - .075, '#15171a', 0, 0, -.25, .004), Bx(w * .3, .11, .06, -w * .1, .05, z - .045, a)); // name strip, radio and its aerial, belt pouch
  }
  if (!D.curve && ['camo', 'jacket', 'flannel'].includes(c.shirt)) for (const s of [-1, 1]) L.push(D.curve ? tint(curve(place(rbox(w * .26, .13, .02, .006), s * w * .23, .46, z - .006), d), shade(c.shirtC, .86)) : Bx(w * .26, .13, .02, s * w * .23, .46, z - .006, shade(c.shirtC, .86), 0, 0, 0, .006)); // chest pockets
  if (['cargo', 'camo', 'jeans', 'ripped', 'joggers'].includes(c.pants)) L.push(Bx(.09, .07, .02, 0, .028, z - .014, '#8d8578', 0, 0, 0, .008));
  return L;
}
function headKit(c) {
  const L = [], h = c.hatC, d = shade(h, .62), k = '#1b1d1f'; if (c.hat !== 'helmet') return L;
  for (const s of [-1, 1]) L.push(Bx(.03, .06, .26, s * .27, .36, .0, k), Bx(.075, .2, .2, s * .265, .2, .03, d, 0, 0, 0, .03), Bx(.03, .12, .12, s * .305, .2, .03, k, 0, 0, 0, .02), Bx(.02, .26, .035, s * .215, .1, -.07, k, .25, 0, 0, .008));
  L.push(Bx(.16, .13, .04, 0, .435, -.27, d, 0, 0, 0, .012), Bx(.09, .07, .05, 0, .435, -.285, k, 0, 0, 0, .012), Bx(.2, .035, .1, 0, .0, -.12, k, 0, 0, 0, .01), Bx(.016, .016, .16, .2, .09, -.17, k, .2, .5, 0, .005)); return L;
}
function pads(F, D, s, c) { // knee pads
  if (!(c.shirt === 'tactical' || c.pants === 'cargo' || c.pants === 'camo') || ['bikini', 'shorts', 'skirt', 'goth', 'hare', 'wraith'].includes(c.pants)) return null; const k = shade(c.shirtC2, .62), L = [Bx(.17, .13, .04, 0, -.385, -D.td * .47 - .02, k, 0, 0, 0, .02), Bx(.11, .07, .03, 0, -.385, -D.td * .47 - .05, shade(k, 1.4), 0, 0, 0, .014), Bx(D.lw * 1.02, .025, D.td * .98, 0, -.36, 0, shade(k, .8), 0, 0, 0, .008)]; return crisp(mergeGeo(L.map(g => wear(g, F, D, s > 0 ? 'legR' : 'legL', c).translate(0, SK.TH, 0))));
}

/* ---------- moving the skeleton ---------- */
const _B = new THREE.Matrix4(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), RX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const frameQ = (q, dir, x) => { _v3.copy(dir).negate(); _v4.crossVectors(x, _v3).normalize(); _B.makeBasis(x, _v3, _v4); return q.setFromRotationMatrix(_B); };
function reachTo(arm, fore, T, pole) { // point the upper arm and forearm so that the wrist lands on T (both in chest space)
  const S = arm.position, d = _v1.subVectors(T, S), l = clamp(d.length(), .12, (SK.UA + SK.FA) * .995); d.normalize(); const a = Math.acos(clamp((SK.UA ** 2 + l * l - SK.FA ** 2) / (2 * SK.UA * l), -1, 1)), side = _v2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  const U = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), W = d.clone().multiplyScalar(l).addScaledVector(U, -SK.UA).normalize(), n = new THREE.Vector3().crossVectors(U, W); if (n.lengthSq() < 1e-6) n.set(1, 0, 0); n.normalize();
  frameQ(arm.quaternion, U, n); frameQ(_q1, W, n); fore.quaternion.copy(_q2.copy(arm.quaternion).invert()).multiply(_q1); return _q1; // the forearm's own facing in chest space
}
const GRIPS = { // where each weapon sits in the hands: [x, y, z] from the middle of the shoulders, and how far ahead the left hand goes
  gun: { p: [.115, .05, -.25], blade: .5 }, pistol: { p: [.02, .02, -.42], blade: .1 }, knife: { p: [.17, -.13, -.33], blade: .35 }, nade: { p: [.2, .0, -.25], blade: .3 }, bomb: { p: [0, -.22, -.34], blade: 0 }, rest: { p: [.135, -.215, -.235], blade: .12 },
};
const holdOf = id => id === 'p9' || id === 'mag44' ? 'pistol' : id === 'shiv' ? 'knife' : id === 'bomb' ? 'bomb' : ['frag', 'flash', 'smoke'].includes(id) ? 'nade' : 'gun';
const SHOW = { // the lobby pose with the gun beside the head: barrel straight up over the shoulder, magazine turned to the screen, hand by the chin, the other arm hanging
  aim: new THREE.Quaternion().setFromRotationMatrix((() => { const z = new THREE.Vector3(-.1, -.99, 0).normalize(), y = new THREE.Vector3(-.3, .03, 1), x = new THREE.Vector3().crossVectors(y, z).normalize(); y.crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z); })()),
  at: new THREE.Vector3(.2, .66, -.15), elbow: new THREE.Vector3(.2, -1, -.6), turn: .08, wrist: new THREE.Vector3(-.36, .05, -.09), palm: new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, .25, -.12)),
};
function poseAvatar(a, dt, o) { // o: speed, crouch, pitch, armed, air, idle, gun, show (0 to 1)
  a.phase += dt * (2 + o.speed * 1.75); const P = a.parts, J = a.joints, sw = Math.min(1, o.speed / 5), cr = o.crouch || 0, br = Math.sin(a.phase * .8), pt = clamp(o.pitch || 0, -1.4, 1.4), id = o.gun || a.gunId || 'ak', kind = o.idle && holdOf(id) === 'gun' ? 'rest' : holdOf(id), H = GRIPS[kind], toss = o.armed && kind === 'nade' ? a.toss : null, bl = o.armed ? H.blade + (toss ? toss.turn : 0) : 0, low = o.idle && kind === 'pistol'; // low: a pistol is pointed at the ground in the lobby
  const turn = o.idle && o.armed && (kind === 'rest' || kind === 'pistol') ? (o.show || 0) * SHOW.turn : 0;
  const base = Math.acos(clamp((SK.HIP - .4 * cr - SK.FT) / (SK.TH + SK.SH), -1, 1)) + .02, lift = []; // legs: a stride with a real knee, and the hips follow the planted foot
  [[P.legR, J.shinR, J.footR, 0, 1], [P.legL, J.shinL, J.footL, Math.PI, -1]].forEach(([leg, shin, foot, off, s]) => {
    const f = a.phase + off, th = o.air ? (s > 0 ? .75 : .15) : base + Math.sin(f) * sw * .62 + (sw ? .05 * sw : 0) + (o.idle ? s * .07 : 0), kn = o.air ? (s > 0 ? 1.15 : .7) : base * 2 + Math.max(0, Math.cos(f)) * sw * 1.05 + .1 * sw; leg.rotation.set(th, o.idle ? s * (s > 0 ? -.3 : -.12) : o.armed ? s * -.06 : 0, s * (.05 + cr * .12 + (o.idle ? s > 0 ? .055 : -.01 : 0))); shin.rotation.set(-kn, 0, 0); foot.rotation.set(o.air ? -.35 : (kn - th) - Math.max(0, -Math.sin(f)) * sw * .5, 0, 0); lift.push(SK.TH * Math.cos(th) + SK.SH * Math.cos(kn - th) + SK.FT); leg.scale.y = 1;
  });
  const hip = o.air ? SK.HIP - .04 : Math.max(...lift); P.legR.position.y = P.legL.position.y = hip; a.upper.position.y = hip; a.upper.rotation.set(-cr * .16 - sw * .07 - (kind === 'gun' && o.armed ? .05 : 0), -bl - (o.idle && !bl ? .07 : 0) - turn, o.idle ? -.028 : 0, 'YXZ');
  P.head.rotation.set(clamp(pt, -.8, .8) * .8 + cr * .12 + (kind === 'rest' ? pt * -.5 : 0), bl + (o.idle && !bl ? .1 : 0) + turn, kind === 'gun' && o.armed ? -.1 : o.idle ? .06 : 0, 'YXZ');
  if (o.armed) {
    const C = new THREE.Vector3(0, SK.ARM, 0), aim = new THREE.Quaternion().setFromEuler(kind === 'rest' ? new THREE.Euler(-.62, .75, .12, 'YXZ') : new THREE.Euler(low ? -.75 : pt, bl, 0, 'YXZ')), g = new THREE.Vector3(...H.p); if (toss) g.add(new THREE.Vector3(...toss.p)); if (kind === 'rest') g.y += br * .004; else g.applyQuaternion(aim); g.add(C);
    const sh = o.idle && (kind === 'rest' || kind === 'pistol') ? o.show || 0 : 0; if (sh) { aim.slerp(SHOW.aim, sh); g.lerp(_v3.copy(SHOW.at).setY(SHOW.at.y + br * .005), sh); const out = Math.sin(sh * Math.PI); g.x += out * .1; g.z -= out * .16; } // swung clear of the chest on the way up
    const grip = kind === 'knife' || kind === 'nade' ? new THREE.Vector3(0, 0, .01) : kind === 'bomb' ? new THREE.Vector3(.16, .03, 0) : new THREE.Vector3(0, -.066 * HS, .031 * HS), qR = aim.clone().multiply(RX), T = grip.applyQuaternion(aim).add(g).sub(new THREE.Vector3(-.026, -.078, 0).applyQuaternion(qR));
    let f = reachTo(P.armR, J.foreR, T, _v4.set(.75, -1, .35).lerp(SHOW.elbow, sh)).clone().invert(); J.palmR.quaternion.copy(f).multiply(qR); a.hand.quaternion.copy(f).multiply(aim); const w = new THREE.Vector3(0, -SK.FA, 0).applyQuaternion(f.clone().invert()); // the weapon hangs from the forearm, so it moves with it
    const el = new THREE.Vector3(0, -SK.UA, 0).applyQuaternion(P.armR.quaternion).add(P.armR.position); a.hand.position.copy(g).sub(el).applyQuaternion(f); void w;
    const up = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), L = new THREE.Vector3(); // left hand
    if (kind === 'gun' || kind === 'rest') { const F = FP.fore[id] || FP.fore.ak; dir.set(.62, .12, -.76).normalize(); up.set(.1, 1, .2); up.addScaledVector(dir, -up.dot(dir)).normalize(); let z = F[0] * HS; for (let i = 0; i < 24; i++) { L.set(0, F[2] * HS - .012, z).applyQuaternion(aim).add(g); frameQ(q, _v2.copy(dir).applyQuaternion(aim), up.clone().applyQuaternion(aim)); L.sub(_v2.set(.02, -.07, 0).applyQuaternion(q)); if (L.distanceTo(P.armL.position) < (SK.UA + SK.FA) * .985 || z > -.12) break; z += .02; } }
    else if (kind === 'pistol') { q.copy(aim).multiply(RX); L.copy(T).add(_v2.set(-.055, -.012, -.012).applyQuaternion(aim)); }
    else if (kind === 'bomb') { q.copy(aim).multiply(RX); L.set(-.16, .03, 0).applyQuaternion(aim).add(g).sub(_v2.set(.026, -.078, 0).applyQuaternion(q)); }
    else { q.setFromEuler(new THREE.Euler(pt * .5 + 1.9, bl, .3, 'YXZ')); L.set(-.1, -.12, -.3); if (toss) L.lerp(_v2.set(-.14, .06, -.42), toss.aim); L.applyQuaternion(aim).add(C); if (toss) L.lerp(_v2.set(-.07, .06, -.02).applyQuaternion(aim).add(g), toss.l); }
    if (sh) { q.slerp(SHOW.palm, sh); L.lerp(SHOW.wrist, sh); L.x -= Math.sin(sh * Math.PI) * .1; } f = reachTo(P.armL, J.foreL, L, _v4.set(-.7, -1 + sh * .9, .2 + sh * .7)).clone().invert(); J.palmL.quaternion.copy(f).multiply(q);
  } else { const s = Math.sin(a.phase) * sw * .8; for (const [arm, fore, hand, k] of [[P.armR, J.foreR, J.palmR, 1], [P.armL, J.foreL, J.palmL, -1]]) { arm.rotation.set(-k * s + .05, 0, k * (.13 + br * .008)); fore.rotation.set(.22 + sw * .75, 0, k * -.04); hand.rotation.set(0, 0, 0); } }
  if (a.mv) Moves.pose(a);
  if (a.wings) a.wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (.42 + Math.sin(a.phase * .55) * .13 + sw * .25); w.rotation.x = Math.sin(a.phase * .55 + .6) * .05; });
  if (a.tails) a.tails.forEach((w, i) => { w.rotation.x = -.14 - sw * .75 - Math.sin(a.phase * .9 + i) * (.05 + sw * .1); w.rotation.z = Math.sin(a.phase * .6 + i * 1.7) * .07; });
  a.body.position.y = o.idle ? br * .002 : 0;
}
function limp(a, q) { // falling over: joints loosen as q goes from 0 to 1
  const J = a.joints; a.upper.position.y = SK.HIP; a.upper.rotation.set(0, 0, 0); a.parts.legL.position.y = a.parts.legR.position.y = SK.HIP; J.shinR.rotation.set(-.55 * q, 0, 0); J.shinL.rotation.set(-.25 * q, 0, 0); J.footR.rotation.set(-.35 * q, 0, 0); J.footL.rotation.set(-.3 * q, 0, 0); J.foreR.rotation.set(.5, 0, 0); J.foreL.rotation.set(.8 - .4 * q, 0, 0); J.palmR.rotation.set(0, 0, 0); J.palmL.rotation.set(0, 0, 0);
}
