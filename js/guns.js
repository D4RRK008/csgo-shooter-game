/* Gun skins. cfg.guns[id] = { c: part colours, p: side-view paint grid }. Paint is projected onto the model from the side. */
const GW = 48, GH = 18, GPART = { a: 'Accent', d: 'Body', k: 'Metal', t: 'Grip', s: 'Steel' }, GBASE = { k: '#1c1d20', d: '#3a3c42', t: '#7a4a28', s: '#b8bcc0' }, SKINNABLE = ['ak', 'kite', 'stg', 'hog', 'long', 'wasp', 'ppsh', 'breach', 'p9', 'mag44', 'shiv'];
const gunBox = id => { const B = GUNS[id], f = (i, s, m) => Math[m](...B.map(b => b[i] + s * b[i - 3] / 2)); return { z0: f(5, -1, 'min'), z1: f(5, 1, 'max'), y0: f(4, -1, 'min'), y1: f(4, 1, 'max') }; };
const gunTexes = new WeakMap();
function gunTex(p) { let t = gunTexes.get(p); if (!t) { const c = document.createElement('canvas'); c.width = GW * 4; c.height = GH * 4; t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; gunTexes.set(p, t); drawGunTex(p); } return t; }
function drawGunTex(p) { const t = gunTexes.get(p); if (!t) return; const x = t.image.getContext('2d'); x.clearRect(0, 0, GW * 4, GH * 4); p.forEach((c, i) => { if (c) { x.fillStyle = c; x.fillRect(i % GW * 4, Math.floor(i / GW) * 4, 4, 4); } }); t.needsUpdate = true; }
function gunPaintMesh(geo, id, p) { // a second skin over the model that only shows painted cells
  if (!geo.attributes.uv) { const b = gunBox(id), q = geo.attributes.position, uv = []; for (let i = 0; i < q.count; i++) uv.push(clamp((b.z1 - q.getZ(i)) / (b.z1 - b.z0), .002, .998), clamp((q.getY(i) - b.y0) / (b.y1 - b.y0), .002, .998)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
  return new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ specular: '#4a4c50', shininess: 42, map: gunTex(p), alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
}
