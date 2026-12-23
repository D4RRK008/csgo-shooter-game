/* Christmas set: Tinsel, an elf, and the Silent Night Rook 74. */
const ELF = { fur: '#f6f2ea', gold: '#e6b341', red: '#c4202c' };
function furEdge(x, y, h, seed = 1) { // a band of white fur with a soft, uneven edge
  let s = seed * 7919 + 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = ELF.fur; x.fillRect(0, y, 128, h); for (let i = -2; i < 132; i += 7) { x.beginPath(); x.arc(i + r() * 3, y + 1, 4 + r() * 2, 0, TAU); x.arc(i + r() * 3, y + h - 1, 4 + r() * 2, 0, TAU); x.fill(); } x.fillStyle = 'rgba(120,130,160,.22)'; for (let i = 0; i < 26; i++) x.fillRect(r() * 128, y + r() * h, 5, 1.6);
}
function elfTorso(x, c, side) { // laced green tunic with a red front
  const A = c.shirtC, R = c.shirtC2, k = shade(A, .66); x.fillStyle = A; x.fillRect(0, 0, 128, 128); x.strokeStyle = shade(A, 1.13); x.lineWidth = 1.4; for (let i = -128; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.moveTo(i, 0); x.lineTo(i - 128, 128); x.stroke(); } // quilting
  if (side === 'side') { x.fillStyle = k; x.fillRect(62, 0, 4, 128); return; }
  if (side === 'front') {
    const P = o => [[36 - o, 0], [44 - o, 70], [48 - o, 128], [80 + o, 128], [84 + o, 70], [92 + o, 0]]; inside(x, P(5), () => { x.fillStyle = ELF.gold; x.fillRect(0, 0, 128, 128); }); inside(x, P(1), () => { x.fillStyle = R; x.fillRect(0, 0, 128, 128); x.fillStyle = shade(R, .8); x.fillRect(62, 0, 3, 128); });
    for (const y of [30, 50, 70, 90, 110]) { cord(x, ELF.gold, 3, [[50, y - 5], [78, y + 5]]); cord(x, ELF.gold, 3, [[78, y - 5], [50, y + 5]]); x.fillStyle = shade(ELF.gold, .6); x.beginPath(); x.arc(64, y, 5.2, 0, TAU); x.fill(); x.fillStyle = shade(ELF.gold, 1.35); x.beginPath(); x.arc(64, y - .8, 3.8, 0, TAU); x.fill(); }
    for (const s of [-1, 1]) cord(x, k, 2, [[64 + s * 46, 20], [64 + s * 36, 70, 64 + s * 40, 128]]);
  } else { x.fillStyle = k; x.fillRect(62, 0, 4, 128); for (const s of [-1, 1]) cord(x, k, 2, [[64 + s * 42, 10], [64 + s * 28, 70, 64 + s * 32, 128]]); }
}
function elfArm(x, c) { // full sleeve, candy band at the elbow and a fur cuff over the glove
  x.fillStyle = c.shirtC; x.fillRect(0, 0, 128, 128); x.strokeStyle = shade(c.shirtC, 1.13); x.lineWidth = 1.4; for (let i = -128; i < 256; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.moveTo(i, 0); x.lineTo(i - 128, 128); x.stroke(); }
  x.fillStyle = c.gloves === 'none' ? c.skin : c.gloves; x.fillRect(0, 100, 128, 28); candy(x, 26, 38, 10); x.fillStyle = ELF.gold; x.fillRect(0, 24, 128, 2.5); x.fillRect(0, 38, 128, 2.5); furEdge(x, 90, 10, 3);
}
function candy(x, y0, y1, n, lean = .35) { // red and white stripes
  x.save(); x.beginPath(); x.rect(0, y0, 128, y1 - y0); x.clip(); x.fillStyle = ELF.fur; x.fillRect(0, y0, 128, y1 - y0); x.fillStyle = ELF.red; for (let y = y0 - 48; y < y1 + 8; y += n * 1.7) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y + 128 * lean); x.lineTo(128, y + 128 * lean + n * .85); x.lineTo(0, y + n * .85); x.fill(); } x.restore();
}
function elfLeg(x, c) { // thick striped tights in tall boots
  candy(x, 0, 128, 9, .12); x.fillStyle = 'rgba(40,0,10,.14)'; x.fillRect(0, 0, 128, 20); x.fillStyle = c.shoesC; x.fillRect(0, 80, 128, 48); x.fillStyle = shade(c.shoesC, 1.22); x.fillRect(0, 86, 128, 2); x.fillStyle = shade(c.shoesC, .55); x.fillRect(0, 121, 128, 7); x.fillStyle = '#3a2417'; x.fillRect(0, 99, 128, 5); x.fillStyle = ELF.gold; x.fillRect(57, 97.500, 14, 8); x.fillStyle = '#3a2417'; x.fillRect(61, 99.500, 6, 4);
}
function elfFace(x, c) { // bright eyes, freckles, rosy cheeks and a sly smile
  const K = c.skin, ink = '#2a1512', glow = (X, Y, r, col) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); };
  glow(64, 78, 11, 'rgba(214,74,66,.4)');
  for (const s of [-1, 1]) {
    const X = v => 64 + s * v; glow(X(37), 78, 21, 'rgba(222,70,70,.5)'); glow(X(28), 52, 19, 'rgba(196,142,40,.42)');
    const eye = [[X(13), 60], [X(18), 49, X(28), 48.5], [X(38), 49, X(42), 56], [X(37), 65, X(27), 65.5], [X(17), 65, X(13), 60]];
    inside(x, eye, () => { x.fillStyle = '#fbf8f2'; x.fillRect(0, 40, 128, 40); x.fillStyle = shade(c.eyes, .5); x.beginPath(); x.arc(X(27), 57, 8.2, 0, TAU); x.fill(); x.fillStyle = c.eyes; x.beginPath(); x.arc(X(27), 57.6, 6.8, 0, TAU); x.fill(); x.fillStyle = shade(c.eyes, 1.45); x.beginPath(); x.arc(X(27), 60.6, 3.8, 0, TAU); x.fill(); x.fillStyle = '#140c0a'; x.beginPath(); x.arc(X(27), 57, 3.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(40,14,14,.28)'; x.fillRect(0, 46, 128, 6); x.fillStyle = '#fff'; x.beginPath(); x.arc(X(27) + 2.6, 54.4, 1.9, 0, TAU); x.fill(); });
    cord(x, ink, 3.4, [[X(12.5), 60.5], [X(17), 49, X(28), 48], [X(39), 48, X(47), 52]]); cord(x, ink, 2, [[X(40), 50], [X(47), 45.5]]); cord(x, shade(K, .6), 1.2, [[X(17), 64.5], [X(27), 68, X(38), 63]]);
    cord(x, shade(c.hairC, .72), 4, [[X(13), 41 - (s > 0 ? 3 : 0)], [X(28), 33 - (s > 0 ? 4 : 0), X(43), 38 - (s > 0 ? 3 : 0)]]); x.fillStyle = shade(K, .66); for (const [a, b] of [[14, 74], [20, 78], [26, 73], [31, 79], [37, 74], [10, 80], [42, 80]]) { x.beginPath(); x.arc(X(a), b, 1.15, 0, TAU); x.fill(); }
    x.fillStyle = shade(K, .5); x.beginPath(); x.ellipse(X(4.4), 80, 2, 1.2, 0, 0, TAU); x.fill();
  }
  inside(x, [[43, 94], [54, 90.500, 60, 90], [64, 91.500, 68, 90], [76, 89.500, 88, 90], [78, 104, 64, 104], [50, 103, 43, 94]], () => { x.fillStyle = '#c22f3d'; x.fillRect(0, 80, 128, 40); x.fillStyle = '#d9525c'; x.fillRect(0, 97, 128, 20); }); cord(x, '#6c1a20', 1.8, [[41, 93], [64, 99.500, 90, 88.500]]);
}
function elfHat(c) { // a long bent point with a bell
  const L = [], hc = c.hatC, S = [[0, .365, .01, .236], [.012, .53, .02, .2], [.05, .66, .035, .155], [.115, .75, .055, .115], [.2, .79, .08, .08], [.285, .765, .1, .05], [.335, .69, .115, .024]];
  for (let i = 0; i < 6; i++) { const [x, y, z, r] = S[i], [X, Y, Z, R] = S[i + 1], v = new THREE.Vector3(X - x, Y - y, Z - z), l = v.length(), g = new THREE.CylinderGeometry(R, r, l * 1.12, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); L.push(tint(g.translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2), i === 1 ? c.shirtC2 : i % 2 ? shade(hc, .86) : hc)); }
  L.push(Cy(.212, .218, .02, .01, .515, .018, ELF.gold, 0, 0, 0, 12), Sp(.05, .34, .645, .118, ELF.gold), Bx(.075, .012, .02, .34, .625, .075, '#5a3a10', 0, 0, 0, .004), Bx(.1, .055, .03, .055, .49, -.2, '#2f9a48', 0, 0, .5, .015), Bx(.1, .055, .03, -.055, .49, -.2, '#2f9a48', 0, 0, -.5, .015), Sp(.024, 0, .48, -.215, '#d8202c'), Sp(.022, .034, .505, -.213, '#d8202c'), Sp(.022, -.03, .51, -.213, '#d8202c')); // bell, holly
  return L;
}
function elfEars(skin) { // pointed ears and the hat's fur band, in head space so they keep their shape
  const L = [tint(new THREE.TorusGeometry(.117, .023, 6, 14).rotateX(Math.PI / 2).scale(1, 1.35, 1.22).translate(0, .29, .012), ELF.fur)]; for (const s of [-1, 1]) for (const [w, h, d, c, o] of [[.036, .15, .016, skin, 0], [.02, .1, .017, shade(skin, .78), -.004]]) { const g = new THREE.ConeGeometry(w, h, 6).scale(1, 1, d / w).translate(0, h * .32, 0); L.push(tint(place(g, s * .092, .172, .012 + o, 0, s * -.35, s * -1.02), c)); } return L;
}
function elfGear(c, D) { // skirt with a fur hem, buckle, collar with a bow and bell
  const w = D.tw, d = D.td, F = -d / 2 - .03, G = ELF.gold;
  return [Bx(.13, .1, .022, 0, .03, F - .004, G, 0, 0, 0, .012), Bx(.075, .052, .026, 0, .03, F - .006, '#2a1d16', 0, 0, 0, .006), Bx(w * .74, .1, d * 1.12, 0, .675, .0, ELF.fur, 0, 0, 0, .045), Bx(.12, .075, .035, .066, .6, F + .008, c.shirtC2, 0, 0, .28, .015), Bx(.12, .075, .035, -.066, .6, F + .008, c.shirtC2, 0, 0, -.28, .015), Sp(.036, 0, .59, F - .012, G), Bx(.05, .01, .012, 0, .578, F - .045, '#5a3a10', 0, 0, 0, .003)];
}
function elfCanes(c, z) { // two giant candy canes crossed on the back
  const L = []; for (const s of [-1, 1]) { const P = [[0, -.42], [0, .3]], n = 9; for (let i = 0; i <= 7; i++) { const a = Math.PI - i / 7 * Math.PI; P.push([.095 + Math.cos(a) * .095, .3 + Math.sin(a) * .1]); } let k = 0; const seg = (a, b) => { const X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.CylinderGeometry(.031, .031, l * 1.08, 8).rotateZ(-Math.atan2(b[0] - a[0], b[1] - a[1])).translate(X, Y, 0); if (s > 0) g.scale(-1, 1, 1), g.index.array.reverse(); L.push(tint(place(g, 0, .36, z + (s > 0 ? .075 : .035), 0, 0, s * .62), k++ % 2 ? ELF.red : ELF.fur)); };
    for (let i = 0; i < n; i++) seg([0, -.42 + i * .08], [0, -.34 + i * .08]); for (let i = 1; i < P.length - 1; i++) seg(P[i], P[i + 1]); } L.push(Bx(.15, .06, .13, 0, .36, z + .055, c.hatC, 0, 0, 0, .02), Bx(.08, .08, .02, 0, .36, z + .125, ELF.gold, 0, 0, 0, .01)); return L;
}
function elfToe(c, m) { // the curl at the front of each boot, and its bell
  const P = [[-.066, -.145], [-.062, -.185], [-.036, -.206], [-.008, -.196], [.004, -.172]], R = [.034, .026, .019, .014, .009], L = []; for (let i = 0; i < 4; i++) { const v = new THREE.Vector3(0, P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), l = v.length(); L.push(tint(new THREE.CylinderGeometry(R[i + 1], R[i], l * 1.2, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(0, (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2), c.shoesC)); }
  L.push(tint(new THREE.SphereGeometry(.016, 10, 8).translate(0, .01, -.166), ELF.gold)); return facet(crisp(mergeGeo(L).scale(m, m, m)), .1);
}
outfit('elf', 'Tinsel', { female: 1, torso: elfTorso, arm: elfArm, leg: elfLeg, face: elfFace, hat: elfHat, head: c => elfEars(c.skin), gear: elfGear, foot: elfToe, skirt: c => [[.27, 1, c.pantsC, 0], [.06, 1.02, ELF.fur, -.235]] }, .78); outfit('canes', 'Crossed candy canes', { back: elfCanes });
const TINSEL = () => Object.assign(cloneCfg(DEFAULTS.female), { height: .98, skin: '#f0c3a4', face: 'elf', eyes: '#2f9e5b', hair: 'braids', hairC: '#c4622d', shirt: 'elf', shirtC: '#1f6b3c', shirtC2: '#c4202c', pants: 'elf', pantsC: '#1f6b3c', shoesC: '#1b5a34', gloves: '#b81e2a', hat: 'elf', hatC: '#1f6b3c', back: 'canes', backC: '#c4202c', gun: '#c4202c', blocks: [
  ...[-1, 1].map(s => ['cube', s > 0 ? 'legR' : 'legL', [0, -.462, 0], [0, 0, 0], [.285, .06, .305], ELF.fur])].map(([s, at, p, r, z, c]) => ({ s, at, p, r, z, c, m: 'plastic', k: 1 })) });
CHARS.tinsel = { make: TINSEL, bg: '#14283a' };

/* the rifle: candy cane stripes, evergreen lacquer with gold snowflakes, a snow globe magazine and fairy lights */
FX.silent = (() => {
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#8a9096', shininess: 90 }), C = s => s.replace(/#[0-9a-f]{6}/g, c => { const q = new THREE.Color(c); return `vec3(${[q.r, q.g, q.b].map(n => n.toFixed(4)).join()})`; }); mat.customProgramCacheKey = () => 'silent';
  mat.onBeforeCompile = s => {
    s.uniforms.uT = Fx.time; s.uniforms.uF = Carol.flow; s.uniforms.uS = Carol.storm; s.uniforms.uN = Carol.flash; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP; uniform float uT, uF, uS; uniform vec4 uN; vec3 sGlow;
float h2(vec2 p) { p = fract(p * vec2(.3183, .3679) + .1); p *= 17.; return fract(p.x * p.y * (p.x + p.y) * 7.); }
float flake(vec2 p, float r) { float l = length(p), a = atan(p.y, p.x); a = abs(mod(a + .5236, 1.0472) - .5236); vec2 q = l * vec2(cos(a), sin(a)); float w = r * .1, d = step(q.x, r) * step(q.y, w); for (int i = 1; i <= 2; i++) { vec2 b = q - vec2(r * (.3 + .27 * float(i - 1)), 0.); d = max(d, step(abs(b.x - b.y), w * 1.3) * step(b.y, r * .3) * step(0., b.y)); } return d; }`).replace('#include <color_fragment>', C(`#include <color_fragment>
sGlow = vec3(0.); vec3 sN = normalize(cross(dFdx(vP), dFdy(vP))); vec2 u = vec2(vP.z + 1., vP.y + 1. - abs(vP.x) * .8);
if (vColor.r < .004 && vColor.g > .1) { // fairy lights: each twinkles in its own time
  float i = floor(vP.z * 26. + 40.), m = mod(i, 4.); vec3 c = m < 1. ? #ff2a2a : m < 2. ? #ffc02a : m < 3. ? #2aff6a : #3aa0ff; diffuseColor.rgb = c * .5; float n = m < 1. ? uN.x : m < 2. ? uN.y : m < 3. ? uN.z : uN.w; sGlow = c * (.45 + .55 * pow(.5 + .5 * sin(uT * 3. + i * 1.7), 2.) + n * 2.6) * 1.3;
} else if (vColor.g < .004 && vColor.b > .02) {
  float k = vColor.r / vColor.b, l = min(1.1, sqrt(max(vColor.r, vColor.b))); vec3 c;
  if (k < .6) { // snow globe
    float f = 0.; for (int j = 0; j < 3; j++) { float z = 70. + float(j) * 34.; vec2 q = vec2(vP.z + sin(uF * .7 + vP.y * 30. + float(j)) * (.004 + uS * .012) + (vP.x > 0. ? .3 : 0.), vP.y + uF * (.035 - float(j) * .008)) * z, g = floor(q); float r = h2(g + float(j) * 19.); f = max(f, step(.55 - uS * .4, r) * smoothstep(.26 + uS * .1, .12, length(fract(q) - .5 - (r - .75) * .5))); }
    c = mix(#1c5fae, #7fd0ff, smoothstep(-.21, .0, vP.y)); c = mix(c, #ffffff, f); sGlow = mix(#0c3a80 * .5, #bfe6ff, f) * (.55 + .12 * sin(uT * 1.6) + uS * .4);
  } else if (k > 1.5) { // evergreen with gold snowflakes
    c = mix(#0f4a2a, #1d6e40, smoothstep(-.02, .1, vP.y)); vec2 q = vec2(vP.z, vP.y) * 21. + vec2(0., .06); q.x += mod(floor(q.y), 2.) * .5; vec2 g = floor(q); float r = h2(g + 3.), a = r * 1.; vec2 e = fract(q) - .5; e = mat2(cos(a), -sin(a), sin(a), cos(a)) * e; float d = flake(e, .3 + r * .13) * step(.45, abs(sN.x)); c = mix(c, #f2c65a, d); float w = pow(max(0., 1. - abs(fract(uT * .22) * 1.6 - .55 - vP.z - vP.y * .4) * 9.), 2.); sGlow = #ffcf5a * d * (.12 + w * .9);
  } else { // candy cane
    float t = fract(u.x * 13. + u.y * 9.), a = smoothstep(.0, .03, t) - smoothstep(.46, .49, t), b = smoothstep(.66, .68, t) - smoothstep(.76, .78, t); c = mix(#f7f3ec, #c8101e, max(a, b)); float w = pow(max(0., 1. - abs(fract(uT * .22) * 1.6 - .55 - vP.z) * 9.), 2.); sGlow = c * w * .3;
  }
  diffuseColor.rgb = c * l;
}`)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += sGlow;');
  };
  const P = (w, pts, c, x = 0, b = .003) => ({ t: 'p', w, pts, c, x, b }), Z = (r0, r1, z0, z1, y, c, x = 0) => ({ t: 'z', r0, r1, z0, z1, y, c, x }), O = (r, x, y, z, c, sy = 1) => ({ t: 'o', r, x, y, z, sy, c });
  const parts = MODELS.ak.map(p => { const k = p.c[0]; if (magPart('ak', p)) return { ...p, c: p.w === .034 ? 'i' : 's' }; if (k === 'd') return { ...p, c: 'v' }; if (k === 'a') return { ...p, c: p.c === 'a:.5' ? 's' : p.pts && p.pts[0][0] > 0 ? 'v' : 'c' }; if (k === 't') return { ...p, c: p.w === .038 ? 'r' : 'r:.6' }; if (p.t === 'z' && p.z1 === -.45) return { ...p, c: 'c' }; return p; });
  const snow = (z0, z1, y, w, slope = 0) => row(Math.round((z1 - z0) / .017), i => { const z = z0 + i * .017, h = .5 + .5 * Math.sin(i * 2.3); return P(w * (.9 + h * .12), [[z - .003, y + slope * i - .004], [z + .02, y + slope * i - .004], [z + .017, y + slope * i + .006 + h * .003], [z + .006, y + slope * i + .009 + h * .004]], 'w', 0, .003); }); // drifts along the top
  const wire = s => row(22, i => { const z = .07 - i * .0245, q = Math.abs(Math.sin(i * Math.PI / 5.5)); return [O(.0056, s * (z > -.255 ? .0275 : .0315), .046 - q * .024, z, 'y', 1.25), ...(i < 21 ? [P(.0022, (() => { const Z1 = z - .0245, q1 = Math.abs(Math.sin((i + 1) * Math.PI / 5.5)), a = .046 - q * .024, b = .046 - q1 * .024; return [[z, a - .0012], [z, a + .0012], [Z1, b + .0012], [Z1, b - .0012]]; })(), 'g', s * (z > -.255 ? .0265 : .0305), 0)] : [])]; }).flat();
  const ice = (z, y, l, x) => P(.007, [[z - .006, y], [z + .006, y], [z + .001, y - l]], 'e', x, .001);
  parts.push(...snow(-.43, -.262, .0935, .038), ...snow(-.165, .07, .0935, .04, -.0004), ...snow(.115, .3, .0485, .036, -.0012), ...wire(1), ...wire(-1),
    ...[[-.28, .02], [-.3, .034], [-.325, .024], [-.35, .04], [-.372, .022], [-.4, .032], [-.425, .02]].flatMap(([z, l], i) => [ice(z, .0075, l, i % 2 ? .016 : -.016)]), ...[[.2, .02], [.225, .03], [.25, .02]].map(([z, l]) => ice(z, -.03 - (z - .2) * .55, l, 0)),
    P(.05, [[.322, .046], [.342, .042], [.346, -.104], [.322, -.098]], 'w', 0, .008), Z(.021, .021, -.735, -.715, .045, 's'), Z(.021, .021, -.7, -.688, .045, 's'), Z(.0175, .0175, -.6, -.59, .045, 's'), Z(.0175, .0175, -.49, -.48, .045, 's'),
    ...[-1, 1].flatMap(s => [P(.006, [[.115, .032], [.085, .044], [.082, .018]], 'r', s * .029, .001), P(.006, [[.115, .032], [.145, .044], [.148, .02]], 'r', s * .029, .001), P(.006, [[.113, .03], [.096, -.004], [.106, .0]], 'r:.75', s * .028, .001), P(.006, [[.117, .03], [.134, -.004], [.124, .0]], 'r:.75', s * .028, .001), O(.0085, s * .031, .031, .115, 's')]), // bow
    { t: 'r', r: .006, x: 0, y: -.01, z: -.462, c: 's' }, ...[{ t: 'r', r: .006, x: 0, y: -.02, z: -.462, c: 's:.75' }, O(.0135, 0, -.038, -.462, 's'), { t: 'y', r: .0165, h: .006, x: 0, y: -.049, z: -.462, c: 's:.85' }, O(.0055, 0, -.054, -.462, 's:.5')].map(p => ({ ...p, sw: 1 }))); // hanging bell, which swings in your own hands
  return { gun: 'ak', name: 'Silent Night Rook 74', parts, mat, swing: [0, -.014, -.462], C: { k: '#33383d', d: '#ff0080', a: '#ff00ff', c: '#ff00ff', v: '#ff0080', i: '#8000ff', y: '#00ffff', t: '#a3141f', r: '#c2182a', s: '#e8b441', g: '#1c3a26', w: '#f4f8fc', e: '#bfe6fb', l: '#ffd34d', b: '#e8b441', n: '#17181a' }, trace: ['#ffffff', '#5cc4ff', .04, .28], embers: ['#ffffff', '#bfe6ff', '#8fd0ff'], fall: true, holo: { fill: 'rgba(10,50,96,.46)', line: '#8fd8ff', scan: 'rgba(150,215,255,.13)', glow: '#3aa8ff', num: '#f2fbff', word: '#ff7a80' }, bg: '#14283a' };
})();
