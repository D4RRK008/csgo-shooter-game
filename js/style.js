/* The look every character shares: rounded surfaces, soft painted shading in the folds, and a rim of light around the outline.
   Shapes come from sculpt.js and the look files; this smooths, rounds and shades them once when a character is first built. */
const Style = (() => {
  const crease = { head: 84, skirt: 58 }, big = 2e5;
  /* corners that share a place get one id */
  function weld(P, n) {
    const map = new Map(), id = new Uint32Array(n); let c = 0; for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 8e3) + 4e4, y = Math.round(P[i * 3 + 1] * 8e3) + 4e4, z = Math.round(P[i * 3 + 2] * 8e3) + 4e4, k = (x * 131071 + y) * 131071 + z; let q = map.get(k); if (q === undefined) map.set(k, q = c++); id[i] = q; } return [id, c];
  }
  function round(g, part) {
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
    for (let i = 0; i < n; i++) { const v = id[i], h = soft[v] / sc[v] * .5 + hol[v] * .5, k = h > 0 ? 1 - Math.min(.42, h * 1.5) : 1 + Math.min(.12, -h * .22); K[i * 3] *= k; K[i * 3 + 1] *= k; K[i * 3 + 2] *= k; }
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
  /* the top of the arm rolls over into the shoulder line instead of ending in a ball */
  function shoulder(g, s) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -.1) continue; const k = clamp((y + .1) / .13, 0, 1), e = k * k * (3 - 2 * k), x = p.getX(i), out = clamp(.5 + x * s / .09, 0, 1); p.setX(i, x - s * .018 * e); p.setY(i, (y > 0 ? y * .72 : y) - .02 * e * (.35 + out)); } }
  /* cloth that moves every frame keeps its smoothing: which corners share a normal is worked out once, from the shape at rest */
  function groups(rest, normals) { const map = new Map(), out = new Uint32Array(rest.length / 3); let c = 0; for (let i = 0; i < out.length; i++) { const k = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]].map(v => Math.round(v * 8e3)) + ',' + [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]].map(v => Math.round(v * 30)); if (!map.has(k)) map.set(k, c++); out[i] = map.get(k); } out.size = c; return out; }
  function relight(g) { const p = g.attributes.position.array, N = g.attributes.normal, G = g.userData.join, S = g.userData.sum ||= new Float32Array(G.size * 3); S.fill(0); for (let i = 0; i < p.length; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let q = 0; q < 3; q++) { const k = G[i / 3 + q] * 3; S[k] += x; S[k + 1] += y; S[k + 2] += z; } }
    for (let i = 0; i < G.length; i++) { const k = G[i] * 3, l = Math.hypot(S[k], S[k + 1], S[k + 2]) || 1; N.array[i * 3] = S[k] / l; N.array[i * 3 + 1] = S[k + 1] / l; N.array[i * 3 + 2] = S[k + 2] / l; } N.needsUpdate = true; }
  /* the light: warm soft shadows, a gentle sheen, and a cool rim that is strongest from above */
  const stage = { value: .22 }; // extra light that only characters get: strong in the lobby, faint in a match
  function paintLight(m) {
    const old = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = s => { old && old.call(m, s); s.uniforms.stage = stage; s.fragmentShader = 'uniform float stage;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{
      vec3 sv = normalize( vViewPosition ), sn = normalize( normal ); float nv = clamp( dot( sn, sv ), 0., 1. ), up = clamp( ( vec4( sn, 0. ) * viewMatrix ).y * .5 + .5, 0., 1. ), lum = dot( diffuseColor.rgb, vec3( .3, .59, .11 ) );
      float warm = smoothstep( .02, .2, diffuseColor.r - diffuseColor.b ) * smoothstep( .1, .4, diffuseColor.r );
      outgoingLight += diffuseColor.rgb * diffuseColor.rgb * mix( .06, .16, warm ) * ( 1. - up * .6 );
      outgoingLight += diffuseColor.rgb * vec3( 1., .93, .84 ) * stage * ( .18 + .62 * max( dot( sn, normalize( vec3( -.45, .55, .75 ) ) ), 0. ) );
      float sheen = pow( clamp( dot( sn, normalize( sv + normalize( ( viewMatrix * vec4( -.35, .85, .4, 0. ) ).xyz ) ) ), 0., 1. ), 22. );
      outgoingLight += mix( vec3( 1. ), diffuseColor.rgb * 1.6, .55 ) * sheen * ( .05 + lum * .1 );
      float rim = pow( 1. - nv, 3.2 ) * ( .22 + .78 * up * up );
      outgoingLight += mix( vec3( .62, .78, 1. ), diffuseColor.rgb * 2.2, .5 ) * rim * ( .3 + lum * .3 ) * ( 1. + stage * .8 );
    }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'style' + key; return m;
  }
  return { stage, round, groups, relight, paintLight, finish(e) { for (const k of ['armR', 'armL']) if (e[k]) shoulder(e[k], k === 'armR' ? 1 : -1); for (const k in e) { if (k === 'glow' || k.startsWith('lit_')) continue; const g = round(e[k], k); e[k].dispose(); e[k] = g; } return e; } };
})();
const SKINMAT = Style.paintLight(new THREE.MeshLambertMaterial({ vertexColors: true }));
