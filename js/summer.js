/* Summer Girl set: character, Kite skin, two banners and a spray. Sprays are painted on walls with T, one per player. */
const wideArt = s => svgURI(`viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice">${s}`);
const SUMC = ['#ee7a5c', '#2f63b4', '#f1c653', '#8fd3e6', '#f2a07e', '#f1ebda']; // print colours, over the blue of the cloth
function floral(x, c, seed, sy = .55, x0 = 0, y0 = 0, w = 128, h = 128) { // flower-like splodges. sy undoes the stretch of the body part it is worn on
  x.save(); x.scale(1, sy); y0 /= sy; h /= sy;
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = c; x.fillRect(x0, y0, w, h);
  for (let i = 0, n = Math.round(w * h / 60); i < n; i++) { const X = x0 + r() * w, Y = y0 + r() * h, a = r() * 6.3, z = 1.9 + r() * 1.9; x.fillStyle = SUMC[i % SUMC.length]; x.beginPath(); for (let k = 0; k < 3; k++) { const b = a + k * 2.1; x.moveTo(X + z, Y); x.ellipse(X + Math.cos(b) * z * .8, Y + Math.sin(b) * z * .8, z, z * .72, b, 0, 6.3); } x.fill(); } x.restore();
}
const inside = (x, pts, f) => { x.save(); x.beginPath(); pts.forEach((p, i) => p.length > 2 ? x.quadraticCurveTo(...p) : x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.clip(); f(); x.restore(); };
const cord = (x, c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => p.length > 2 ? x.quadraticCurveTo(...p) : x[i ? 'lineTo' : 'moveTo'](...p)); x.stroke(); };
function summerTorso(x, c, side) {
  const A = c.shirtC, k = shade(A, .82), d = shade(c.skin, .84); x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128);
  if (side === 'front') {
    for (const s of [-1, 1]) { const X = v => 64 + s * v, cup = [[X(33), 20], [X(47), 36, X(52), 62], [X(28), 68, X(4), 62], [X(14), 40, X(33), 20]]; inside(x, cup, () => floral(x, A, 31 + s)); cord(x, k, 2.4, [...cup, cup[0]]); cord(x, k, 2.6, [[X(33), 21], [X(27), 8], [X(17), 0]]); }
    cord(x, k, 3, [[0, 63], [30, 66, 60, 62], [98, 66, 128, 63]]); cord(x, d, 2, [[64, 76], [64, 92]]); x.fillStyle = shade(c.skin, .6); x.beginPath(); x.ellipse(64, 96, 1.6, 2.6, 0, 0, 7); x.fill(); // band and navel
    inside(x, [[34, 111], [64, 116, 94, 111], [88, 128], [40, 128]], () => floral(x, c.pantsC, 77)); cord(x, k, 2.2, [[0, 102], [16, 105, 34, 111], [64, 116, 94, 111], [112, 105, 128, 102]]); cord(x, k, 2, [[34, 111], [40, 128]]); cord(x, k, 2, [[94, 111], [88, 128]]);
  } else if (side === 'back') { cord(x, d, 2.5, [[64, 14], [64, 100]]); cord(x, k, 3, [[0, 63], [128, 63]]); for (const s of [-1, 1]) { cord(x, k, 2.4, [[64, 63], [64 + s * 13, 54], [64 + s * 15, 66], [64, 63]]); cord(x, k, 2.2, [[64, 63], [64 + s * 6, 88]]); cord(x, k, 2.4, [[64 + s * 17, 0], [64 + s * 5, 7]]); } inside(x, [[36, 110], [64, 113, 92, 110], [80, 128], [48, 128]], () => floral(x, c.pantsC, 91)); cord(x, k, 2.2, [[0, 102], [18, 106, 36, 110], [64, 113, 92, 110], [110, 106, 128, 102]]); cord(x, k, 2, [[36, 110], [48, 128]]); cord(x, k, 2, [[92, 110], [80, 128]]); }
  else { cord(x, k, 3, [[0, 63], [128, 63]]); cord(x, k, 2.2, [[0, 102], [128, 102]]); }
}
function summerLeg(x, c, leg, s) { // leg R or L, s: which side of it
  const k = shade(c.shirtC, .82), d = shade(c.skin, .8); x.fillStyle = c.skin; x.fillRect(0, 0, 128, 128); const inner = s === (leg === 'R' ? 'L' : 'R'), flip = (leg === 'R') === (s === 'F'); // flip: the inner edge is on the right of the picture
  if (inner) { floral(x, c.pantsC, 53, .3, 0, 0, 128, 14); cord(x, k, 1.2, [[0, 14], [128, 14]]); }
  if (s === 'F' || s === 'B') { const X = v => flip ? 128 - v : v, w = s === 'F' ? 56 : 40, y = 16; inside(x, [[X(0), 0], [X(w), 0], [X(w * .4), y * .5, X(8), y], [X(0), y]], () => floral(x, c.pantsC, 61, .3)); cord(x, k, 2.2, [[X(w), 0], [X(w * .4), y * .5, X(8), y], [X(0), y]]); }
  if (leg === 'L' && s === 'F') { x.save(); x.translate(72, 32); x.scale(1.5, .42); x.rotate(-.18); for (const q of [-1, 1]) { cord(x, '#2a1a1c', 1.6, [[0, -2], [q * 9, -17, q * 19, -12], [q * 18, -1, q * 2, 2], [q * 15, 3, q * 12, 11], [q * 6, 12, 0, 3]]); cord(x, '#2a1a1c', 1, [[q * 2, 0], [q * 14, -9]]); cord(x, '#2a1a1c', 1, [[0, -4], [q * 3, -10]]); } cord(x, '#2a1a1c', 2, [[0, -4], [0, 7]]); x.restore(); } // butterfly
  if (s === 'F') { for (const X of [30, 48, 65, 81]) cord(x, d, 2, [[X, 119], [X, 128]]); for (const X of [18, 39, 56, 73, 90]) { x.fillStyle = shade(c.skin, 1.12); x.fillRect(X - 4, 121, 8, 3); } } // toes
}
function moodyFace(x, c) { // half-closed eyes, low straight brows, red shadow, small nose, full lips
  const K = c.skin, ink = '#22100f', glow = (X, Y, rx, ry, col) => { x.save(); x.translate(X, Y); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); };
  glow(64, 122, 46, 12, 'rgba(90,38,34,.28)'); glow(16, 88, 26, 34, 'rgba(110,50,44,.2)'); glow(112, 88, 26, 34, 'rgba(110,50,44,.2)');
  for (const s of [-1, 1]) {
    const X = v => 64 + s * v; glow(X(31), 50, 23, 14, 'rgba(136,44,48,.62)'); glow(X(33), 65, 18, 8, 'rgba(136,44,48,.34)'); glow(X(11), 58, 8, 20, 'rgba(110,48,42,.26)');
    const eye = [[X(15), 60.5], [X(21), 57.4, X(31), 56.6], [X(42), 56.4, X(48), 58], [X(43), 63.2, X(32), 63.6], [X(21), 63.4, X(15), 60.5]];
    inside(x, eye, () => { x.fillStyle = '#e6d8d0'; x.fillRect(0, 40, 128, 40); x.fillStyle = shade(c.eyes, .6); x.beginPath(); x.arc(X(31), 58.6, 6.4, 0, 7); x.fill(); x.fillStyle = c.eyes; x.beginPath(); x.arc(X(31), 58.8, 5.3, 0, 7); x.fill(); x.fillStyle = '#8d7c68'; x.beginPath(); x.arc(X(31), 61, 3, 0, 7); x.fill(); x.fillStyle = '#150b0a'; x.beginPath(); x.arc(X(31), 59.2, 2.5, 0, 7); x.fill(); x.fillStyle = 'rgba(40,14,14,.42)'; x.fillRect(0, 50, 128, 9); x.fillStyle = '#fff'; x.beginPath(); x.arc(X(31) + 2.2, 59, 1, 0, 7); x.fill(); });
    x.fillStyle = ink; x.beginPath(); x.moveTo(X(14), 61.4); x.quadraticCurveTo(X(20), 55.6, X(31), 54.4); x.quadraticCurveTo(X(44), 54, X(55), 55.4); x.quadraticCurveTo(X(50), 58, X(47.5), 59.6); x.quadraticCurveTo(X(41), 57.4, X(31), 57.6); x.quadraticCurveTo(X(21), 58, X(14), 61.4); x.fill(); // heavy upper lid with a wing
    cord(x, 'rgba(70,24,24,.75)', 1.1, [[X(20), 63.2], [X(32), 66, X(44), 61.6]]); cord(x, 'rgba(96,34,34,.8)', 1.2, [[X(17), 55.6], [X(30), 48.4, X(47), 51.4]]);
    x.fillStyle = shade(c.hairC, .85); x.beginPath(); x.moveTo(X(14), 40.4); x.lineTo(X(38), 39.4); x.lineTo(X(52), 43.6); x.lineTo(X(37), 43.6); x.lineTo(X(14.5), 45.6); x.closePath(); x.fill(); // straight, low brow
    x.fillStyle = shade(K, .4); x.beginPath(); x.ellipse(X(4.6), 78.4, 2.7, 1.5, s * -.35, 0, 7); x.fill(); cord(x, shade(K, .68), 1.3, [[X(8.6), 73], [X(11), 76.6, X(8), 79.4]]);
  }
  glow(64, 60, 4, 16, 'rgba(255,222,204,.3)'); glow(64, 73, 5, 4, 'rgba(255,226,210,.42)'); glow(64, 82, 8, 4, 'rgba(110,48,42,.35)');
  const lip = (col, P) => inside(x, P, () => { x.fillStyle = col; x.fillRect(0, 80, 128, 40); });
lip('#a35850', [[37, 95.6], [48, 91.6, 57, 89.6], [61.5, 88.8, 64, 90.4], [66.5, 88.8, 71, 89.6], [80, 91.6, 91, 95.6], [76, 95.8, 64, 96.2], [52, 95.8, 37, 95.6]]); lip('#bf776d', [[40, 95.8], [52, 95.8, 64, 96.2], [76, 95.8, 88, 95.8], [78, 103.6, 64, 104], [50, 103.6, 40, 95.8]]);
  cord(x, '#5c2624', 1.4, [[36, 95.4], [52, 96.4, 64, 96.2], [76, 96.4, 92, 95.4]]); glow(64, 100.6, 9, 2, 'rgba(255,214,204,.5)'); glow(64, 107, 15, 3, 'rgba(100,42,38,.24)');
}
function strand(P, w, col, ph, curl) { // one tapered, ridged lock along a curve
  const C = new THREE.CubicBezierCurve3(...P.map(p => new THREE.Vector3(...p))), N = 8, V = [], I = [], t = new THREE.Vector3(), o = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const k = i / N, q = C.getPoint(k); C.getTangent(k, t); o.set(q.x, (q.y - .2) * .6, q.z).normalize(); b.crossVectors(t, o).normalize(); o.crossVectors(b, t).normalize(); const s = Math.sin(k * 9 + ph) * curl * 1.35 * k; q.addScaledVector(b, s).addScaledVector(o, Math.cos(k * 6 + ph) * curl * .6 * k); const W = w * (i === N ? .02 : Math.min(1, .5 + k * 2.2) * Math.pow(1 - k, .55)); for (const [a, e] of [[1, 0], [0, .62], [-1, 0], [0, -.4]]) V.push(q.x + b.x * a * W + o.x * e * W, q.y + b.y * a * W + o.y * e * W, q.z + b.z * a * W + o.z * e * W); if (i) for (let j = 0; j < 4; j++) { const A = i * 4 - 4 + j, B = i * 4 - 4 + (j + 1) % 4; I.push(A, B, A + 4, B, B + 4, A + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); tint(g, col); g.userData.hair = 1; return g;
}
function shagHair(h) { // thick wavy layers from a middle part that flick out at the ends, with loose bangs
  const lit = k => '#' + new THREE.Color(h).multiplyScalar(k).getHexString(), T = [.7, 1, 1.35, .85, 1.7, 1.1]; let n = 5; const r = () => (n = (n * 16807) % 2147483647) / 2147483647, L = [Bx(.42, .06, .36, 0, .41, .04, h, 0, 0, 0, .03), Bx(.43, .42, .12, 0, .2, .18, lit(.7), 0, 0, 0, .04)]; L.forEach(g => g.userData.hair = 1);
  const add = (P, w, curl = .06) => L.push(strand(P, w, lit(T[Math.floor(r() * 6)]), r() * 6, curl)), j = a => (r() - .5) * a;
  for (const s of [-1, 1]) {
    for (const [end, out, w, m, tip] of [[-.2, .3, .085, 5, .3], [-.03, .38, .085, 5, .46], [.1, .38, .08, 5, .5]]) for (let i = 0; i < m; i++) { const z = -.1 + i / (m - 1) * .28, f = i ? 0 : -.05; add([[s * .012, .43, z * .8], [s * (.24 + j(.04)), .49 + j(.02), z * 1.1 + f], [s * (out + j(.04)), end + .22 + j(.05), z * 1.25 + f], [s * (tip + j(.08)), end + j(.08), z * 1.35 + f + j(.08)]], w); } // sides, three layers
    for (const [end, d, m] of [[-.3, .3, 3], [-.12, .4, 4], [.06, .42, 3]]) for (let i = 0; i < m; i++) { const X = s * (.03 + i / m * .22); add([[X * .4, .43, .06], [X, .49, .26 + j(.03)], [X * 1.3 + j(.05), end + .24, d], [X * 1.5 + j(.12), end + j(.08), d + .04 + j(.06)]], .085, .07); } // back
    for (let i = 0; i < 4; i++) { const z = -.13 + i * .07; add([[s * .14, .3, z], [s * .26, .22, z - .02], [s * (.34 + j(.05)), -.02, z + j(.04)], [s * (.2 + i * .04 + j(.08)), -.27 + j(.07), z - .02]], .095, .09); } // fuller underneath, down to the collarbones
    add([[s * .008, .42, -.15], [s * .1, .5, -.25], [s * .23, .36, -.27], [s * .3, .12, -.24]], .075, .03); add([[s * .01, .43, -.1], [s * .16, .51, -.23], [s * .33, .3, -.22], [s * .37, .02, -.2]], .085, .05); add([[s * .2, .38, -.12], [s * .33, .26, -.18], [s * .33, .02, -.19], [s * .2, -.16, -.2]], .08, .06); // curtain bangs and face framing
    add([[s * .012, .43, -.16], [s * .05, .49, -.25], [s * .12, .4, -.25], [s * .15, .24, -.235]], .034, .02); add([[s * .03, .42, -.15], [s * .12, .49, -.25], [s * .22, .36, -.25], [s * .19, .15, -.23]], .042, .025);
  }
  add([[-.01, .42, -.16], [-.03, .48, -.25], [-.075, .38, -.25], [-.05, .23, -.235]], .02, .015); return L;
}
const SUMMER = () => Object.assign(cloneCfg(DEFAULTS.female), { height: 1, build: .92, bust: 1.15, skin: '#c48f7e', face: 'moody', eyes: '#75685a', hair: 'shag', hairC: '#3b2122', shirt: 'summer', shirtC: '#4aa3cf', shirtC2: '#ee7a5c', pants: 'summer', pantsC: '#4aa3cf', shoesC: '#c48f7e', gloves: 'none', hat: 'none', back: 'none', gun: '#4aa3cf', blocks: [
  ...[-1, 1].flatMap(s => { const a = s > 0 ? 'armR' : 'armL', b = '#3f8fb8', X = .285; return [['cube', a, [0, -.485, 0], [0, 0, 0], [.205, .022, .215], '#e8e3da'], ['cube', a, [0, -.485, 0], [0, 45, 0], [.17, .028, .17], '#cfd3d6'],
    ['cube', 'torso', [s * X, .15, -.034], [30, 0, 0], [.02, .05, .024], b], ['cube', 'torso', [s * X, .15, .034], [-30, 0, 0], [.02, .05, .024], b], ['cube', 'torso', [s * (X + .05), .07, -.02], [8, 0, s * 16], [.02, .12, .02], b], ['cube', 'torso', [s * (X + .05), .08, .02], [-10, 0, s * 16], [.02, .1, .02], b]]; }), ['ball', 'torso', [0, .625, -.152], [0, 0, 0], [.028, .028, .028], '#e9e4dc'], ['ball', 'torso', [0, .222, -.15], [0, 0, 0], [.02, .02, .02], '#dfe3e6']].map(([s, at, p, r, z, c]) => ({ s, at, p, r, z, c, m: 'plastic', k: 1 })) });
let seatMat; const summerCloth = c => { if (!seatMat) { const v = document.createElement('canvas'); v.width = 192; v.height = 600; const x = v.getContext("2d"); x.scale(3, 3); floral(x, c.pantsC, 77, 1, 0, 0, 64, 200); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; seatMat = new THREE.MeshLambertMaterial({ map: t }); } return seatMat; };
function summerSeat(c) { // joins the front and back of the bottoms underneath, in the same print
  const S = new THREE.CatmullRomCurve3([[.07, .017, -.0985], [.071, -.01, -.1], [.07, -.05, -.101], [.066, -.088, -.094], [.064, -.114, -.058], [.064, -.123, 0], [.068, -.125, .07], [.076, -.116, .14], [.084, -.09, .194], [.088, -.045, .21], [.087, -.01, .205], [.08, .02, .186]].map(p => new THREE.Vector3(...p)), false, 'centripetal').getPoints(26), N = 8, P = [], U = [], I = [], edge = [[], []];
  S.forEach((p, i) => { const t = S[Math.min(26, i + 1)].clone().sub(S[Math.max(0, i - 1)]), n = new THREE.Vector3(0, -t.z, t.y).normalize(); for (let j = 0; j <= N; j++) { const u = j / N * 2 - 1, d = -.003 * u * u, o = [u * p.x, p.y - n.y * d * -1, p.z - n.z * d * -1]; P.push(...o); U.push(.5 + u * .5, i / 26); if (j === 0 || j === N) edge[j ? 1 : 0].push(new THREE.Vector3(...o)); if (i && j) { const a = (i - 1) * (N + 1) + j - 1, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b, a, b, a + 1, a + 1, b, b + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return [crisp(g), ...edge.map(e => Clay.done([Clay.tube(e, .0048, shade(c.shirtC, .82), { n: 5 })], 0, 0))];
}
const freshLook = c => { if (c && c.body === 'female' && c.shirt === 'summer') { const { guns, ...n } = SUMMER(); Object.assign(c, n); } return c; }; // looks saved before this set was improved
CHARS.summer = { make: SUMMER, bg: '#2a1522' };

/* the rifle: the Kite with the same print worked out in the shader, and a flower on a chain */
FX.breeze = (() => {
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#5a6066', shininess: 46 }), v = c => { const q = new THREE.Color(c); return `vec3(${[q.r, q.g, q.b].map(n => n.toFixed(4)).join()})`; }; mat.customProgramCacheKey = () => 'breeze';
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float spot(vec3 p, float a) { return smoothstep(a - .02, a + .02, vn(p)); }`).replace('#include <color_fragment>', `#include <color_fragment>
if (vColor.g < .01 && abs(vColor.r - vColor.b) < .01 && vColor.r > .03) { vec3 p = vP * 46. + 40., c = ${v('#4aa3cf')};
c = mix(c, ${v('#8fd3e6')}, spot(p * .9 + 11., .6)); c = mix(c, ${v('#ee7a5c')}, spot(p, .6)); c = mix(c, ${v('#2f63b4')}, spot(p * 1.1 + 23., .67)); c = mix(c, ${v('#f1c653')}, spot(p * 1.2 + 37., .72)); diffuseColor.rgb = c * min(1.1, sqrt(vColor.r)); }`);
  };
  const B = (r, y, z, sy, c, x = 0) => ({ t: 'o', r, x, y, z, sy, c }), Y = -.047, ZZ = -.468, parts = [...MODELS.kite.map(p => /^[da]\b/.test(p.c) ? { ...p, c: p.c.replace(/^[da]/, 'c') } : magPart('kite', p) && p.c === 'k:1.4' || p.c === 'k' && p.w === .038 ? { ...p, c: 'c:.85' } : p),
    ...[.024, .012, 0].map((y, i) => ({ t: 'r', r: .0065, x: 0, y: y - .002, z: ZZ, c: i % 2 ? 's:.7' : 's' })), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU + Math.PI / 2; return B(.0108, Y + Math.sin(a) * .0135, ZZ + Math.cos(a) * .0135, 1, i % 2 ? 'w' : 'w:1.12'); }), B(.0098, Y, ZZ, 1, 'l', .005), B(.0098, Y, ZZ, 1, 'l', -.005)];
  return { gun: 'kite', name: 'Summer Breeze', parts, mat, C: { k: '#25272b', d: '#3a3c42', a: '#ff00ff', c: '#ff00ff', t: '#4aa3cf', s: '#b8bcc0', g: '#25272b', w: '#f26fa6', l: '#ffd34d', b: '#caa15a', n: '#17181a', v: '#4aa3cf' }, trace: ['#ffd6e8', '#ff4f9a', .03, .2], embers: ['#ff7ab4', '#ffb3d2', '#6cc7ea'], bg: '#2a1522' };
})();

/* pictures */
const palmTree = (x, y, h, c, lean = 0, o = 1) => { const X = x + lean, Y = y - h, r = h * .5, F = [[-1, .22], [-.86, -.24], [-.45, -.5], [.1, -.56], [.6, -.42], [.96, -.12], [.9, .34], [-.62, .5]]; return `<g fill="${c}" opacity="${o}"><path d="M${x - h * .035} ${y}Q${x + lean * .2} ${y - h * .5} ${X - h * .015} ${Y}h${h * .03}Q${x + lean * .3 + h * .05} ${y - h * .5} ${x + h * .035} ${y}z"/>${F.map(([a, b]) => `<path d="M${X} ${Y}Q${(X + a * r * .5).toFixed(1)} ${(Y + b * r - r * .3).toFixed(1)} ${(X + a * r).toFixed(1)} ${(Y + b * r + r * .16).toFixed(1)}Q${(X + a * r * .55).toFixed(1)} ${(Y + b * r * .7 + r * .1).toFixed(1)} ${X} ${Y}z"/>`).join('')}</g>`; };
const paintHeart = (cx, cy, z, c, n = 60) => { // brushed outline, drips and splatter. z: size
  const P = [[0, .92], [-.38, .52], [-.86, .06], [-.82, -.5], [-.5, -.78], [-.14, -.66], [0, -.28], [.12, -.72], [.5, -.95], [.86, -.68], [.8, -.1], [.42, .48], [.04, .96]], at = ([a, b], j = 0) => `${(cx + a * z + j).toFixed(1)} ${(cy + b * z + j * .6).toFixed(1)}`, d = (j, o = 0) => 'M' + at(P[0], j) + P.slice(1).map((p, i) => i % 2 ? '' : 'Q' + at(p, j + o * (i % 4 - 1)) + ' ' + at(P[i + 2] || P[0], j)).join('');
  let s = 97; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, dots = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, e = .75 + r() * r() * .75; dots.push(`<circle cx="${(cx + Math.cos(a) * z * e).toFixed(1)}" cy="${(cy + Math.sin(a) * z * e).toFixed(1)}" r="${(z * (.006 + r() * r() * .03)).toFixed(2)}"/>`); }
  return `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="${z * .17}" d="${d(0)}"/><path stroke-width="${z * .06}" d="${d(z * .07, z * .02)}"/><path stroke-width="${z * .05}" d="${d(-z * .08, z * .03)}"/>${[[-.62, .3, .42], [-.3, .62, .3], [0, .95, .36], [.22, .72, .4], [.6, .22, .3], [-.8, -.1, .2]].map(([a, b, l]) => `<path stroke-width="${z * .045}" d="M${(cx + a * z).toFixed(1)} ${(cy + b * z).toFixed(1)}v${(l * z).toFixed(1)}"/>`).join('')}</g><g fill="${c}">${dots.join('')}</g>`; };
BANNERS.sheart = wideArt('<path fill="#150c14" d="M0 0h480v120H0z"/><path fill="#22121f" d="M0 84l90-20 120 26 130-34 140 22v42H0z"/>' + [[18, 128, 74, 8], [74, 134, 50, -6], [212, 134, 64, 8], [250, 130, 40, -6], [440, 130, 84, -10], [470, 126, 56, 4]].map(p => palmTree(p[0], p[1], p[2], '#a03a68', p[3], .5)).join('') + paintHeart(346, 52, 42, '#f0609c', 46));
BANNERS.ssun = wideArt('<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#4b1f56"/><stop offset=".55" stop-color="#e0508c"/><stop offset="1" stop-color="#ffb09a"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="#f0709a"/><stop offset="1" stop-color="#5a2360"/></linearGradient></defs><path fill="url(#a)" d="M0 0h480v80H0z"/><circle cx="300" cy="62" r="27" fill="#ffe3c0"/><path fill="#7a2f6c" d="M0 80V66l40-8 44 10 50-14 60 26zM480 80V62l-46-6-40 12-40 12z"/><path fill="url(#b)" d="M0 80h480v40H0z"/><g fill="#ffd9c4"><path d="M268 83h64l-8 4h-48zM278 91h50l-10 4h-30zM264 99h58l-14 4h-32zM284 108h34l-8 4h-20z"/></g><g fill="#3a1748"><path d="M60 88h90l-24 4H80zM360 92h84l-20 5h-50zM170 104h70l-20 4h-34zM0 120v-12l70-6 60 18zM480 120v-20l-60 4-60 16z"/></g>' + palmTree(66, 112, 92, '#2a1038', 18) + palmTree(124, 116, 58, '#2a1038', -8) + palmTree(436, 108, 88, '#2a1038', -16));
const SPRAYS = { tagheart: svgURI(`viewBox="0 0 256 256">${paintHeart(128, 104, 88, '#ef5f9b', 150)}`) }, sprayPic = id => svgURI(`viewBox="0 0 160 160" ><path fill="#1d1219" d="M0 0h160v160H0z"/><path fill="#281822" d="M0 40h160v4H0zM0 84h160v4H0zM0 128h160v4H0zM50 0h4v40h-4zM110 44h4v40h-4zM36 88h4v40h-4z"/>${id === 'tagheart' ? paintHeart(80, 66, 50, '#ef5f9b', 110) : `<svg x="14" y="14" width="132" height="132" viewBox="0 0 256 256">${SPRAYART[id]}</svg>`}`), SPRAYART = {};

const Sprays = {
  on: {}, wait: 0, mats: {},
  mat(id) { return this.mats[id] ||= (() => { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), im = new Image(); c.width = c.height = 512; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, 512, 512); t.needsUpdate = true; }; im.src = SPRAYS[id].replace('%3Csvg%20', '%3Csvg%20width%3D%22512%22%20height%3D%22512%22%20'); return new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); })(); },
  fit(p, n, u) { // largest size whose corners all lie on the same flat surface
    const r = new THREE.Vector3().crossVectors(u, n); for (const s of [1.5, 1.1, .8, .55]) { let ok = true; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const q = p.clone().addScaledVector(r, a * s * .42).addScaledVector(u, b * s * .42).addScaledVector(n, .2), d = rayWorld(q.x, q.y, q.z, -n.x, -n.y, -n.z, .4); if (Math.abs(d - .2) > .02) { ok = false; break; } } if (ok) return s; } return 0;
  },
  put(e, id, p, n, yaw) {
    const u = n.y ? new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)) : new THREE.Vector3(0, 1, 0), s = this.fit(p, n, u); if (!s) return false; const old = this.on[e.id]; if (old) old.removeFromParent();
    const m = this.on[e.id] = new THREE.Mesh(this.geo ||= new THREE.PlaneGeometry(1, 1), this.mat(id)); m.receiveShadow = true; m.scale.setScalar(s); m.position.copy(p).addScaledVector(n, .014); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, n), u, n)); Game.scene.add(m);
    Snd.noise(p, .22, .5, 5200, 1.2, 'bandpass', 3800); for (let i = 0; i < 8; i++) Game.cube(p.x + n.x * .1, p.y + n.y * .1, p.z + n.z * .1, n.x + rand(-1, 1), rand(-.2, 1.2), n.z + rand(-1, 1), rand(.01, .025), '#ef5f9b', rand(.2, .5)); return true;
  },
  use() {
    const e = Game.me, id = Packs.eq.spray; if (!e || !e.alive || Game.state !== 'play' || Game.t < this.wait) return; if (!id) return UI.toast('Equip a spray in your Profile first'); const o = Game.eye(e), d = Game.dir(e.yaw, e.pitch), t = rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, 3.5); if (t >= 3.5) return UI.toast('Get closer to a wall to spray');
    const n = new THREE.Vector3(RH.nx, RH.ny, RH.nz), p = new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (!n.lengthSq() || !this.put(e, id, p, n, e.yaw)) return UI.toast('There is not enough flat space here'); this.wait = Game.t + 2; if (Net.on === true) Net.act('y', id, r2(p.x), r2(p.y), r2(p.z), n.x, n.y, n.z);
  },
  from(e, a) { // another player's spray: check everything, then paint it
    const id = a[2], v = a.slice(3, 9); if (typeof id !== 'string' || !Object.hasOwn(SPRAYS, id) || v.length !== 6 || !v.every(q => typeof q === 'number' && isFinite(q)) || e.sprT > Game.t) return; const n = v.slice(3); if (n.some(q => ![-1, 0, 1].includes(q)) || Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) !== 1) return; const p = new THREE.Vector3(...v), q = Net.room && Net.room.peers().find(o => o.peer === e.peer); if (dist2(p, e.pos) > 7 || q && Net.muted.has(Net.idOf(q))) return; e.sprT = Game.t + 1.5; this.put(e, id, p, new THREE.Vector3(...n), e.yaw);
  },
  clear() { for (const k in this.on) this.on[k].removeFromParent(); this.on = {}; this.wait = 0; },
};
for (const k of ['start', 'leave']) { const f = Game[k]; Game[k] = function (...a) { Sprays.clear(); return f.apply(this, a); }; }
