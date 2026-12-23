/* Shapes: blocks stuck to body parts in looks, shop skins and pack items. */
const SHAPES = [['cube', 'Block', '<path d="M4 9l10-5 10 5v11l-10 5L4 20z"/><path d="M4 9l10 5 10-5M14 14v11" class="l"/>'], ['ball', 'Ball', '<circle cx="14" cy="14" r="10"/>'], ['cyl', 'Cylinder', '<path d="M5 7v14c0 5 18 5 18 0V7z"/><ellipse cx="14" cy="7" rx="9" ry="3.5" class="l"/>'], ['wedge', 'Wedge', '<path d="M3 23h22V6z"/>'], ['corner', 'Corner wedge', '<path d="M3 21l13 4 9-6L16 4z"/><path d="M16 4v21" class="l"/>'], ['cone', 'Cone', '<path d="M14 3L4 21c2 5 18 5 20 0z"/>'], ['pyr', 'Pyramid', '<path d="M14 3L3 20l12 5 10-6z"/><path d="M14 3l1 22" class="l"/>'], ['ring', 'Ring', '<path fill-rule="evenodd" d="M14 4a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/>'], ['dome', 'Dome', '<path d="M4 20a10 11 0 0 1 20 0z"/>'], ['caps', 'Capsule', '<rect x="8" y="3" width="12" height="22" rx="6"/>']];
const BPARTS = { head: 'Head', torso: 'Torso', armR: 'Right arm', armL: 'Left arm', legR: 'Right leg', legL: 'Left leg' };
const BSTART = { head: [0, .55, 0], torso: [0, .4, -.32], armR: [.1, -.1, 0], armL: [-.1, -.1, 0], legR: [.05, -.4, -.22], legL: [-.05, -.4, -.22] };
const BMAX = 60, BMAT = { plastic: VC, metal: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#cfc6b8' }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42 }) };
const solid = (pts, tris) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(t => t.flatMap(i => pts[i])), 3)); g.computeVertexNormals(); return g; };
function shapeGeo(s) { // every shape fills a 1 x 1 x 1 box, centred
  const h = .5; switch (s) {
    case 'ball': return [new THREE.SphereGeometry(h, 20, 14)]; case 'cyl': return [new THREE.CylinderGeometry(h, h, 1, 22)]; case 'cone': return [new THREE.ConeGeometry(h, 1, 22)];
    case 'ring': return [new THREE.TorusGeometry(.37, .13, 10, 26).scale(1, 1, 1 / .26)];
    case 'dome': return [new THREE.SphereGeometry(h, 20, 8, 0, TAU, 0, Math.PI / 2).scale(1, 2, 1).translate(0, -h, 0), new THREE.CircleGeometry(h, 20).rotateX(Math.PI / 2).translate(0, -h, 0)];
    case 'caps': return [new THREE.CapsuleGeometry(.25, .5, 6, 16).scale(2, 1, 2)];
    case 'wedge': return [solid([[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], [-h, h, h], [h, h, h]], [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4], [0, 4, 5], [0, 5, 1], [0, 3, 4], [1, 5, 2]])];
    case 'corner': return [solid([[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], [h, h, h]], [[0, 1, 2], [0, 2, 3], [3, 2, 4], [1, 4, 2], [0, 4, 1], [0, 3, 4]])];
    case 'pyr': return [solid([[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], [0, h, 0]], [[0, 1, 2], [0, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]])];
    default: return [rbox(1, 1, 1, .05)];
  }
}
const _bq = new THREE.Quaternion(), _be = new THREE.Euler();
const blockPose = (o, b) => { o.position.fromArray(b.p); o.rotation.set(...b.r.map(v => v * Math.PI / 180)); o.scale.fromArray(b.z); };
/* Each shape belongs to the body part it is stuck in, so it moves with that part and never drifts away in a match.
   k = 1 means its part has been worked out. A shape that touches no body part goes with the shape it is joined to, or else the nearest part. */
function settle(blocks, D) {
  if (!blocks || !blocks.some(b => !b.k)) return; const X = D.tw / 2 * D.sh + D.aw / 2 + .004, Y = D.lw / 2 + .004;
  const P = { head: [0, TOR, 0, .215, .21, .21, .2], torso: [0, 0, 0, TOR / 2, D.tw / 2, TOR / 2, D.td / 2], armR: [X, TOR - .05, 0, -.29, D.aw / 2, .34, D.aw * .53], armL: [-X, TOR - .05, 0, -.29, D.aw / 2, .34, D.aw * .53], legR: [Y, 0, 0, -LEG / 2, D.lw / 2, LEG / 2, D.td * .47], legL: [-Y, 0, 0, -LEG / 2, D.lw / 2, LEG / 2, D.td * .47] }; // origin, middle height, half sizes
  const o = new THREE.Object3D(), pts = b => { blockPose(o, b); o.updateMatrix(); const L = [], a = P[b.at]; for (let i = 0; i < 125; i++) { const v = new THREE.Vector3(i % 5 / 4 - .5, (Math.floor(i / 5) % 5) / 4 - .5, Math.floor(i / 25) / 4 - .5).applyMatrix4(o.matrix); v.x += a[0]; v.y += a[1]; v.z += a[2]; L.push(v); } return L; };
  const gap = (v, k) => { const a = P[k], z = a[6] + (D.curve && k !== 'head' && k[0] !== 'a' ? v.z < 0 ? k === 'torso' ? chestAt(v.x, v.y) : 0 : seatAt(v.x, v.y) : 0), x = Math.max(0, Math.abs(v.x - a[0]) - a[4]), y = Math.max(0, Math.abs(v.y - a[1] - a[3]) - a[5]), q = Math.max(0, Math.abs(v.z) - z); return Math.hypot(x, y, q); };
  const go = (b, k) => { if (k !== b.at) { const a = P[b.at], c = P[k]; b.p = b.p.map((v, i) => +(v + a[i] - c[i]).toFixed(3)); b.at = k; } b.k = 1; }, near = L => Object.keys(P).map(k => { let n = 0, g = 9; for (const v of L) { const d = gap(v, k); if (d < 1e-6) n++; g = Math.min(g, d); } return { k, n, g }; }), loose = [];
  for (const b of blocks) if (!b.k && P[b.at]) { const N = near(pts(b)), own = N.find(n => n.k === b.at), top = N.slice().sort((a, c) => c.n - a.n || a.g - c.g)[0]; if (top.g > .03) loose.push([b, top.k]); else go(b, own.n === top.n && own.g < .03 ? b.at : top.k); }
  const inv = new THREE.Matrix4(), touch = (a, b) => { blockPose(o, b); o.updateMatrix(); inv.copy(o.matrix).invert(); const q = P[b.at]; return pts(a).some(v => { v.x -= q[0]; v.y -= q[1]; v.z -= q[2]; v.applyMatrix4(inv); return Math.abs(v.x) * b.z[0] < b.z[0] / 2 + .02 && Math.abs(v.y) * b.z[1] < b.z[1] / 2 + .02 && Math.abs(v.z) * b.z[2] < b.z[2] / 2 + .02; }); };
  for (let more = true; more;) { more = false; for (const q of loose) if (!q[0].k) { const hit = blocks.filter(b => b.k && P[b.at] && (touch(q[0], b) || touch(b, q[0]))), h = hit.find(b => b.at === q[0].at) || hit[0]; if (h) { go(q[0], h.at); more = true; } } } for (const q of loose) if (!q[0].k) go(q[0], q[1]);
}
function addBlocks(parts, blocks, joints, F, D) { // one merged mesh per bone and material, shaped to the body
  const groups = {}, low = { armR: ['foreR', -.25, SK.UA], armL: ['foreL', -.25, SK.UA], legR: ['shinR', -.4, SK.TH], legL: ['shinL', -.4, SK.TH] }; for (const b of blocks || []) {
    if (!parts[b.at]) continue; const mat = BMAT[b.m] ? b.m : 'plastic', o = new THREE.Object3D(), J = low[b.at], down = J && b.p[1] < J[1]; blockPose(o, b); o.updateMatrix(); (groups[(down ? J[0] : b.at) + ':' + mat] ||= []).push(...shapeGeo(b.s).map(g => { g = wear(tint(g, b.c).applyMatrix4(o.matrix), F, D, b.at, {}); return down ? g.translate(0, J[2], 0) : g; }));
  }
  for (const k in groups) { const [at, mat] = k.split(':'), m = new THREE.Mesh(crisp(mergeGeo(groups[k])), BMAT[mat]); m.castShadow = mat !== 'glass'; (parts[at] || joints[at]).add(m); } return [];
}
