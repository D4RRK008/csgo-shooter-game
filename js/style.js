/* The look every character shares: rounded surfaces, soft shadows, a rim of light around the outline, and cloth, skin, hair, leather and metal that each catch the light their own way.
   Shapes come from sculpt.js and the look files; this smooths, rounds and shades them once when a character is first built. */
const Style = (() => {
  const crease = { head: 84, skirt: 58 }, big = 2e5;
  /* corners that share a place get one id */
  function weld(P, n) {
    const map = new Map(), id = new Uint32Array(n); let c = 0; for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 8e3) + 4e4, y = Math.round(P[i * 3 + 1] * 8e3) + 4e4, z = Math.round(P[i * 3 + 2] * 8e3) + 4e4, k = (x * 131071 + y) * 131071 + z; let q = map.get(k); if (q === undefined) map.set(k, q = c++); id[i] = q; } return [id, c];
  }
  function round(g, part, c = {}) {
    const q = new THREE.Color(c.skin || '#c08a68'), qs = q.r + q.g + q.b + 1e-4, S = [q.r / qs, q.g / qs, q.r];
    const P = g.attributes.position.array, C = g.attributes.color.array, n = P.length / 3, T = n / 3, [id, m] = weld(P, n), F = new Float32Array(n), cosA = Math.cos((crease[part] || 60) * Math.PI / 180);
    for (let t = 0; t < T; t++) { const a = t * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; F[t * 3] = x; F[t * 3 + 1] = y; F[t * 3 + 2] = z; }
    const L = new Float32Array(T); for (let t = 0; t < T; t++) L[t] = Math.hypot(F[t * 3], F[t * 3 + 1], F[t * 3 + 2]) || 1e-12;
    const head = new Int32Array(m).fill(-1), next = new Int32Array(n); for (let i = 0; i < n; i++) { next[i] = head[id[i]]; head[id[i]] = i; }
    const N = new Float32Array(n * 3), K = new Float32Array(n * 3), hard = new Uint8Array(m), hol = new Float32Array(m), all = new Float32Array(m * 3);
    for (let v = 0; v < m; v++) { let x = 0, y = 0, z = 0; for (let j = head[v]; j >= 0; j = next[j]) { const t = (j / 3 | 0) * 3; x += F[t]; y += F[t + 1]; z += F[t + 2]; } const l = Math.hypot(x, y, z) || 1; all[v * 3] = x / l; all[v * 3 + 1] = y / l; all[v * 3 + 2] = z / l; }
    for (let i = 0; i < n; i++) {
      const t = i / 3 | 0, fx = F[t * 3] / L[t], fy = F[t * 3 + 1] / L[t], fz = F[t * 3 + 2] / L[t], r = C[i * 3], gg = C[i * 3 + 1], b = C[i * 3 + 2], lim = .3 * Math.max(r, gg, b) + .006; let x = 0, y = 0, z = 0, R = 0, G = 0, B = 0, w = 0, off = 0;
      for (let j = head[id[i]]; j >= 0; j = next[j]) { const u = j / 3 | 0, d = (F[u * 3] * fx + F[u * 3 + 1] * fy + F[u * 3 + 2] * fz) / L[u]; if (d > cosA) { x += F[u * 3]; y += F[u * 3 + 1]; z += F[u * 3 + 2]; const cr = C[j * 3], cg = C[j * 3 + 1], cb = C[j * 3 + 2]; if (Math.abs(cr - r) < lim && Math.abs(cg - gg) < lim && Math.abs(cb - b) < lim) { R += cr; G += cg; B += cb; w++; } } else if (L[u] > 1e-9) off = 1; }
      const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; K[i * 3] = R / w; K[i * 3 + 1] = G / w; K[i * 3 + 2] = B / w; if (off) hard[id[i]] = 1;
    }
    /* how hollow each spot is: folds go darker, edges catch a little light */
    const cnt = new Float32Array(m); for (let i = 0; i < n; i++) { const t = (i / 3 | 0) * 3, v = id[i]; for (let q = 0; q < 3; q++) { const j = t + q; if (j === i) continue; const dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], dz = P[j * 3 + 2] - P[i * 3 + 2], l = Math.hypot(dx, dy, dz); if (l < 1e-6) continue; hol[v] += (dx * all[v * 3] + dy * all[v * 3 + 1] + dz * all[v * 3 + 2]) / l; cnt[v]++; } }
    for (let v = 0; v < m; v++) hol[v] /= cnt[v] || 1; const soft = new Float32Array(m), sc = new Float32Array(m); for (let i = 0; i < n; i++) { const t = (i / 3 | 0) * 3, v = id[i]; for (let q = 0; q < 3; q++) { soft[v] += hol[id[t + q]]; sc[v]++; } }
    for (let i = 0; i < n; i++) { const v = id[i], h = soft[v] / sc[v] * .5 + hol[v] * .5, j = i * 3, face = part === 'head' && S && Math.abs(C[j] / (C[j] + C[j + 1] + C[j + 2] + 1e-4) - S[0]) + Math.abs(C[j + 1] / (C[j] + C[j + 1] + C[j + 2] + 1e-4) - S[1]) < .07 && C[j] > S[2] * .35, k = face ? 1 - Math.min(.1, Math.max(0, h) * .4) : h > 0 ? 1 - Math.min(.42, h * 1.5) : 1 + Math.min(.12, -h * .22); K[i * 3] *= k; K[i * 3 + 1] *= k; K[i * 3 + 2] *= k; }
    return split({ P, N, K, id, hard, n });
  }
  /* long curved edges get one extra point, pushed out to follow the curve, so outlines are round without spending triangles on flat parts */
  function split({ P, N, K, id, hard, n }) {
    const oP = [], oN = [], oK = [], T = n / 3, mid = [null, null, null], A = [0, 0, 0], v3 = (S, i) => [S[i * 3], S[i * 3 + 1], S[i * 3 + 2]];
    const push = q => { oP.push(q[0], q[1], q[2]); oN.push(q[3], q[4], q[5]); oK.push(q[6], q[7], q[8]); }, corner = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], K[i * 3], K[i * 3 + 1], K[i * 3 + 2]];
    const edge = (a, b) => { const p = v3(P, a), q = v3(P, b), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l2 = dx * dx + dy * dy + dz * dz; if (l2 < 7e-5 || hard[id[a]] || hard[id[b]]) return null; const na = v3(N, a), nb = v3(N, b), d = na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2]; if (d > .972 || l2 * (1 - d) < 8e-6) return null;
      const ha = -(dx * na[0] + dy * na[1] + dz * na[2]), hb = dx * nb[0] + dy * nb[1] + dz * nb[2], k = .125; let x = na[0] + nb[0], y = na[1] + nb[1], z = na[2] + nb[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      return [(p[0] + q[0]) / 2 + (ha * na[0] + hb * nb[0]) * k, (p[1] + q[1]) / 2 + (ha * na[1] + hb * nb[1]) * k, (p[2] + q[2]) / 2 + (ha * na[2] + hb * nb[2]) * k, x, y, z, ...[0, 1, 2].map(c => (K[a * 3 + c] + K[b * 3 + c]) / 2)]; };
    for (let t = 0; t < T; t++) {
      const i = t * 3; let s = 0; for (let q = 0; q < 3; q++) { A[q] = corner(i + q); if (mid[q] = !Style.lite && oP.length < big * 9 ? edge(i + q, i + (q + 1) % 3) : null) s++; }
      if (!s) { A.forEach(push); continue; } const [a, b, c] = A, [x, y, z] = mid, tri = (p, q, r) => { push(p); push(q); push(r); };
      if (s === 3) { tri(a, x, z); tri(x, b, y); tri(z, y, c); tri(x, y, z); } else { let o = [a, b, c], e = [x, y, z]; if (s === 1) { while (!e[0]) { o = [o[1], o[2], o[0]]; e = [e[1], e[2], e[0]]; } tri(o[0], e[0], o[2]); tri(e[0], o[1], o[2]); } else { while (e[2]) { o = [o[1], o[2], o[0]]; e = [e[1], e[2], e[0]]; } tri(e[0], o[1], e[1]); tri(o[0], e[0], e[1]); tri(o[0], e[1], o[2]); } }
    }
    const g = new THREE.BufferGeometry(); for (const [k, q] of [['position', oP], ['normal', oN], ['color', oK]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, 3)); return g;
  }
  /* what each piece is made of, worked out from its color, size and place. The light below treats each one differently: 0 plain, 1 skin, 2 hair, 3 metal, 4 leather, 5 cloth */
  function stuff(g, part, c) {
    const P = g.attributes.position.array, C = g.attributes.color.array, n = P.length / 3, [id, m] = weld(P, n), up = new Int32Array(m).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < n; i += 3) { const a = top(id[i]); up[top(id[i + 1])] = a; up[top(id[i + 2])] = a; } const box = []; for (let i = 0; i < n; i++) { const k = top(id[i]), b = box[k] ||= [9, 9, 9, -9, -9, -9]; for (let q = 0; q < 3; q++) { const v = P[i * 3 + q]; if (v < b[q]) b[q] = v; if (v > b[q + 3]) b[q + 3] = v; } }
    const tone = h => { const q = new THREE.Color(h || '#888888'), l = Math.hypot(q.r, q.g, q.b) || 1; return [q.r / l, q.g / l, q.b / l, l]; }, S = tone(c.skin), H = tone(c.hairC), near = (x, y, z, l, T, d, k) => Math.hypot(x / l - T[0], y / l - T[1], z / l - T[2]) < d && l > T[3] * (1 - k) && l < T[3] * (1 + k) + .05, out = new Float32Array(n), foot = part.startsWith('foot');
    for (let i = 0; i < n; i += 3) {
      const j = i * 3, x = (C[j] + C[j + 3] + C[j + 6]) / 3, y = (C[j + 1] + C[j + 4] + C[j + 7]) / 3, z = (C[j + 2] + C[j + 5] + C[j + 8]) / 3, l = Math.hypot(x, y, z) || 1e-4, hi = Math.max(x, y, z), lo = Math.min(x, y, z), b = box[top(id[i])], size = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), sat = (hi - lo) / (hi || 1);
      const silver = sat < .22 && hi > .2 && size < .075, gold = x > .32 && x > y * 1.15 && y > z * 2.2 && y > x * .3 && size < .085; let k = foot ? 4 : 5;
      if (near(x, y, z, l, S, .16, .62)) k = 1; else if (part === 'head') k = near(x, y, z, l, H, .2, .85) ? 2 : (silver || gold) && P[j + 1] < .06 ? 3 : 0; else if (silver || gold) k = 3; out[i] = out[i + 1] = out[i + 2] = k;
    } g.setAttribute('mt', new THREE.Float32BufferAttribute(out, 1)); return id;
  }
  /* soft shadows where one thing sits on another: under straps, hair, collars and hems. Baked into the colors, so it costs nothing in a match */
  function contact(g, part, id) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, n = P.length / 3, T = g.attributes.mt.array, B = [9, 9, 9], X = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { const q = i % 3, v = P[i]; if (v < B[q]) B[q] = v; if (v > X[q]) X[q] = v; }
    const h = Math.max(.0085, Math.max(X[0] - B[0], X[1] - B[1], X[2] - B[2]) / 150), W = B.map((b, q) => Math.ceil((X[q] - b) / h) + 16), full = new Uint8Array(W[0] * W[1] * W[2]), key = (x, y, z) => (((x - B[0]) / h + 8 | 0) * W[1] + ((y - B[1]) / h + 8 | 0)) * W[2] + ((z - B[2]) / h + 8 | 0); // a coarse grid of what is where: 1 anything, 2 something that throws a shadow on skin
    for (let i = 0; i < n; i += 3) { const a = i * 3, e = Math.max(Math.hypot(P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]), Math.hypot(P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2])), k = Math.min(14, Math.ceil(e / h)); for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const s = u / k, t = v / k, w = 1 - s - t; const q = key(P[a] * w + P[a + 3] * s + P[a + 6] * t, P[a + 1] * w + P[a + 4] * s + P[a + 7] * t, P[a + 2] * w + P[a + 5] * s + P[a + 8] * t); full[q] |= T[i] !== 1 && (part !== 'head' || T[i] === 2) ? 3 : 1; } }
    const seen = new Map(), D = [[0, 0, 1], [.75, 0, .66], [-.75, 0, .66], [0, .75, .66], [0, -.75, .66]]; for (let i = 0; i < n; i++) {
      const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], a = N[j], b = N[j + 1], c = N[j + 2], q = id[i] * 1458 + (Math.round(a * 4) + 4) * 162 + (Math.round(b * 4) + 4) * 18 + (Math.round(c * 4) + 4) * 2 + (T[i] === 1), F = T[i] === 1 ? 2 : 1; let k = T[i] === 0 ? 1 : seen.get(q);
      if (k === undefined) { let tx = c, ty = 0, tz = -a, l = Math.hypot(tx, tz); if (l < .1) { tx = 1; tz = 0; l = 1; } tx /= l; tz /= l; const bx = b * tz - c * ty, by = c * tx - a * tz, bz = a * ty - b * tx; let sum = 0;
        for (const [u, v, w] of D) { const dx = tx * u + bx * v + a * w, dy = ty * u + by * v + b * w, dz = tz * u + bz * v + c * w; for (let s = 2; s < 7; s++) if (full[key(x + dx * h * s, y + dy * h * s, z + dz * h * s)] & F) { sum += (8 - s) / 6; break; } } k = 1 - Math.min(.44, sum / D.length * .85); seen.set(q, k); }
      if (part === 'neck') k *= 1 - .3 * clamp((y - (g.userData.lo ??= (() => { let v = 9; for (let i = 1; i < P.length; i += 3) v = Math.min(v, P[i]); return v; })())) / .09, 0, 1); C[j] *= 1 - (1 - k) * .86; C[j + 1] *= k; C[j + 2] *= 1 - (1 - k) * .96;
    }
  }
  /* the top of the arm rolls over into the shoulder line instead of ending in a ball */
  function shoulder(g, s) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -.1) continue; const k = clamp((y + .1) / .13, 0, 1), e = k * k * (3 - 2 * k), x = p.getX(i), out = clamp(.5 + x * s / .09, 0, 1); p.setX(i, x - s * .018 * e); p.setY(i, (y > 0 ? y * .72 : y) - .02 * e * (.35 + out)); } }
  /* thigh and shin meet at the same width, with a kneecap in front, and the light runs across the joint without a ring */
  function knee(g, part) { const p = g.attributes.position, leg = part.startsWith('leg'), off = leg ? SK.TH : 0; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + off; if (y > .12 || y < -.14) continue; const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, k = clamp((y + .14) / .12, 0, 1), w = leg || Human.now ? 1 : 1 + .125 * k * k * (3 - 2 * k), front = Math.max(0, -z / l), cap = (.0065 * Math.exp(-((y / .034) ** 2)) - .0035 * Math.exp(-(((y + .062) / .022) ** 2)) - .003 * Math.exp(-(((y - .06) / .024) ** 2))) * front * front; p.setXYZ(i, x * w, p.getY(i), z * w - cap); } }
  function kneeLight(g, part) { const p = g.attributes.position, N = g.attributes.normal, off = part.startsWith('leg') ? SK.TH : 0; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + off, k = 1 - clamp((Math.abs(y) - .012) / .02, 0, 1); if (!k) continue; const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, a = N.getX(i), b = N.getY(i), c = N.getZ(i); if ((a * x + c * z) / l < .35) continue; const X = lerp(a, x / l, k * .8), Y = b * (1 - k * .9), Z = lerp(c, z / l, k * .8), q = Math.hypot(X, Y, Z) || 1; N.setXYZ(i, X / q, Y / q, Z / q); } }
  /* cloth that moves every frame keeps its smoothing: which corners share a normal is worked out once, from the shape at rest */
  function groups(rest, normals) { const map = new Map(), out = new Uint32Array(rest.length / 3); let c = 0; for (let i = 0; i < out.length; i++) { const k = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]].map(v => Math.round(v * 8e3)) + ',' + [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]].map(v => Math.round(v * 30)); if (!map.has(k)) map.set(k, c++); out[i] = map.get(k); } out.size = c; return out; }
  function relight(g) { const p = g.attributes.position.array, N = g.attributes.normal, G = g.userData.join, S = g.userData.sum ||= new Float32Array(G.size * 3); S.fill(0); for (let i = 0; i < p.length; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let q = 0; q < 3; q++) { const k = G[i / 3 + q] * 3; S[k] += x; S[k + 1] += y; S[k + 2] += z; } }
    for (let i = 0; i < G.length; i++) { const k = G[i] * 3, l = Math.hypot(S[k], S[k + 1], S[k + 2]) || 1; N.array[i * 3] = S[k] / l; N.array[i * 3 + 1] = S[k + 1] / l; N.array[i * 3 + 2] = S[k + 2] / l; } N.needsUpdate = true; }
  /* the light: warm soft shadows, a gentle sheen, and a cool rim that is strongest from above */
  const stage = { value: .22 }; // extra light that only characters get: strong in the lobby, faint in a match
  const fine = { value: 1 }; // phones leave out the fine grain in a match
  const GRAIN = `uniform float stage, fine; varying float vMt; varying vec3 vOP, vON; varying mat3 vNM;
    float shs( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
    float sno( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( shs( i ), shs( i + vec3( 1., 0., 0. ) ), f.x ), mix( shs( i + vec3( 0., 1., 0. ) ), shs( i + vec3( 1., 1., 0. ) ), f.x ), f.y ), mix( mix( shs( i + vec3( 0., 0., 1. ) ), shs( i + vec3( 1., 0., 1. ) ), f.x ), mix( shs( i + vec3( 0., 1., 1. ) ), shs( i + 1. ), f.x ), f.y ), f.z ); }\n`;
  function paintLight(m) {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = s => { old && old.call(m, s); s.uniforms.stage = stage; s.uniforms.fine = fine;
    s.vertexShader = 'attribute float mt; varying float vMt; varying vec3 vOP, vON; varying mat3 vNM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = mt; vOP = position; vON = normal; vNM = normalMatrix;');
    s.fragmentShader = GRAIN + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    int mk = int( vMt + .5 ); float px = length( fwidth( vOP ) ), hairS = 0.;
    if ( fine > .5 && mk > 0 ) {
      if ( mk == 5 ) { // cloth: soft wrinkles, uneven dye and a weave you can see up close
        vec3 q = vOP * vec3( 15., 27., 15. ); float w0 = sno( q ); vec3 gr = vec3( sno( q + vec3( .35, 0., 0. ) ), sno( q + vec3( 0., .35, 0. ) ), sno( q + vec3( 0., 0., .35 ) ) ) - w0; normal = normalize( normal - vNM * gr * .7 );
        vec3 an = abs( vON ); vec2 u = ( an.x > an.y && an.x > an.z ? vOP.zy : an.y > an.z ? vOP.xz : vOP.xy ) * 1500.; float wv = sin( u.x + u.y ) * sin( u.x - u.y ); diffuseColor.rgb *= 1. + ( w0 - .5 ) * .2 + wv * .1 * ( 1. - smoothstep( .0007, .0022, px ) );
      } else if ( mk == 2 ) { // hair: strands that run down and around the head
        float an = atan( vOP.x, vOP.z ); hairS = sno( vec3( an * 34., vOP.y * 9., length( vOP.xz ) * 40. ) ) * .6 + sno( vec3( an * 90., vOP.y * 14., 3. ) ) * .4 - .5; hairS *= 1. - smoothstep( .003, .009, px ) * .6; diffuseColor.rgb *= 1. + hairS * 1.1;
      } else if ( mk == 1 ) { diffuseColor.rgb *= 1. + ( sno( vOP * vec3( 22., 22., 22. ) ) - .5 ) * vec3( .05, .085, .085 ); }
      else if ( mk == 4 ) { float w0 = sno( vOP * 60. ); diffuseColor.rgb *= .94 + w0 * .14; }
    }`).replace('#include <opaque_fragment>', `{
      vec3 sv = normalize( vViewPosition ), sn = normalize( normal ); float nv = clamp( dot( sn, sv ), 0., 1. ), up = clamp( ( vec4( sn, 0. ) * viewMatrix ).y * .5 + .5, 0., 1. ), lum = dot( diffuseColor.rgb, vec3( .3, .59, .11 ) );
      float warm = smoothstep( .02, .2, diffuseColor.r - diffuseColor.b ) * smoothstep( .1, .4, diffuseColor.r );
      outgoingLight += diffuseColor.rgb * diffuseColor.rgb * mix( .06, .16, warm ) * ( 1. - up * .6 );
      outgoingLight += diffuseColor.rgb * vec3( 1., .93, .84 ) * stage * ( .18 + .62 * max( dot( sn, normalize( vec3( -.45, .55, .75 ) ) ), 0. ) );
      float sheen = pow( clamp( dot( sn, normalize( sv + normalize( ( viewMatrix * vec4( -.35, .85, .4, 0. ) ).xyz ) ) ), 0., 1. ), 22. );
      outgoingLight += mix( vec3( 1. ), diffuseColor.rgb * 1.6, .55 ) * sheen * ( .05 + lum * .1 );
      if ( mk == 2 ) { vec3 hd = normalize( ( viewMatrix * vec4( -.3, .9, .25, 0. ) ).xyz + sv ), st = normalize( cross( sn, vec3( 1., 0., 0. ) ) + 1e-4 ); float th = dot( st, hd ) + hairS * .22; outgoingLight += mix( vec3( 1. ), diffuseColor.rgb * 4., .6 ) * pow( max( 1. - th * th, 0. ), 26. ) * ( .11 + lum * .26 ) * ( .5 + stage * .5 ); }
      else if ( mk == 3 ) { vec3 rf = reflect( - sv, sn ); float ry = ( vec4( rf, 0. ) * viewMatrix ).y, band = smoothstep( -.1, .12, ry ) * ( 1. - .45 * smoothstep( .3, .6, ry ) ) + smoothstep( .72, .95, ry ) * 1.3; outgoingLight = outgoingLight * .55 + diffuseColor.rgb * band * ( .75 + stage * .35 ) + vec3( 1., .97, .9 ) * pow( clamp( dot( rf, normalize( ( viewMatrix * vec4( -.45, .75, .5, 0. ) ).xyz ) ), 0., 1. ), 40. ) * .9; }
      else if ( mk == 4 ) { outgoingLight += vec3( 1., .96, .9 ) * pow( clamp( dot( sn, normalize( sv + normalize( ( viewMatrix * vec4( -.4, .8, .45, 0. ) ).xyz ) ) ), 0., 1. ), 48. ) * .17; }
      else if ( mk == 1 ) { float wrap = clamp( dot( sn, normalize( ( viewMatrix * vec4( .5, .7, .4, 0. ) ).xyz ) ) + .35, 0., 1. ); outgoingLight += diffuseColor.rgb * vec3( .2, .055, .03 ) * ( wrap * ( 1. - wrap ) * 2.2 ) + vec3( 1., .93, .86 ) * pow( clamp( dot( sn, normalize( sv + normalize( ( viewMatrix * vec4( -.4, .8, .45, 0. ) ).xyz ) ) ), 0., 1. ), 34. ) * .075; }
      else if ( mk == 5 ) { outgoingLight += diffuseColor.rgb * pow( 1. - nv, 2. ) * .2; }
      float rim = pow( 1. - nv, 3.2 ) * ( .22 + .78 * up * up );
      outgoingLight += mix( vec3( .62, .78, 1. ), diffuseColor.rgb * 2.2, .5 ) * rim * ( .3 + lum * .3 ) * ( 1. + stage * .8 );
    }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'style2' + key; return m;
  }
  return { stage, fine, round, groups, relight, paintLight, finish(e, c = {}) { const face = e.face; delete e.face; for (const k of ['armR', 'armL']) if (e[k]) shoulder(e[k], k === 'armR' ? 1 : -1); for (const k in e) if (/^(leg|shin)[RL]$/.test(k)) knee(e[k], k); for (const k in e) { if (k === 'glow' || k.startsWith('lit_')) continue; let g = round(e[k], k, c); e[k].dispose(); if (/^(leg|shin)[RL]$/.test(k)) kneeLight(g, k); let id = stuff(g, k, c); if (k === 'head' && face) { g = Human.pack([g, face]); id = weld(g.attributes.position.array, g.attributes.position.count)[0]; } if (!Style.lite && !k.startsWith('foot')) contact(g, k, id); e[k] = g; } return e; } };
})();
const SKINMAT = Style.paintLight(new THREE.MeshLambertMaterial({ vertexColors: true }));
