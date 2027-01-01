/* Weapon finish. Plain guns are blued steel, brushed steel, oiled wood and painted metal, each with its own grain, scratches and shine; edges are softly rounded
   and worn down to bare metal. Skins keep their pattern and get the rounded edges, light wear and reflections. How much a skin mirrors depends on how shiny
   it already is, so plush and cloth stay soft. All of it is added to the materials the guns already have. */
const Gloss = {
  W: .0062, // how wide a rounded edge is
  PLAIN: { ak: '#74441f', stg: '#6d4122', breach: '#6a3e20', long: '#4b5039', hog: '#474c38', kite: '#3b3a34', wasp: '#2f3237', ppsh: '#7b4420', p9: '#2b2d31', mag44: '#8b8f94', shiv: '#25262a' }, // what plain guns are fitted with
  GLSL: `varying vec3 vGP, vGE; varying mat3 vGN;
    float gh( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
    float gn3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( gh( i ), gh( i + vec3( 1., 0., 0. ) ), f.x ), mix( gh( i + vec3( 0., 1., 0. ) ), gh( i + vec3( 1., 1., 0. ) ), f.x ), f.y ), mix( mix( gh( i + vec3( 0., 0., 1. ) ), gh( i + vec3( 1., 0., 1. ) ), f.x ), mix( gh( i + vec3( 0., 1., 1. ) ), gh( i + 1. ), f.x ), f.y ), f.z ); }\n`,
  edges(g) { // how close every spot is to a sharp outer edge
    if (g.userData.ge || g.index || !g.attributes.position || !g.attributes.position.count) return; g.userData.ge = 1; const p = g.attributes.position, n = p.count, W = this.W, out = new Float32Array(n * 3), id = new Uint32Array(n), map = new Map(), E = new Map(), a = new THREE.Vector3(), b = a.clone(), c = a.clone(), F = [], C = []; if (n > 240000) return;
    for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4); let q = map.get(k); if (q === undefined) map.set(k, q = map.size); id[i] = q; }
    for (let t = 0; t < n / 3; t++) { a.fromBufferAttribute(p, t * 3); b.fromBufferAttribute(p, t * 3 + 1); c.fromBufferAttribute(p, t * 3 + 2); C.push(a.clone().add(b).add(c).divideScalar(3)); F.push(b.clone().sub(a).cross(c.clone().sub(a)).normalize()); for (let q = 0; q < 3; q++) { const u = id[t * 3 + q], v = id[t * 3 + (q + 1) % 3], k = u < v ? u * 4e5 + v : v * 4e5 + u; E.has(k) ? E.get(k).push(t) : E.set(k, [t]); } }
    for (let t = 0; t < F.length; t++) for (let q = 0; q < 3; q++) { const i = t * 3 + q, j = t * 3 + (q + 1) % 3, o = t * 3 + (q + 2) % 3, u = id[i], v = id[j], N = E.get(u < v ? u * 4e5 + v : v * 4e5 + u); if (!N.some(s => s !== t && F[s].dot(F[t]) < .9 && b.copy(C[s]).sub(a.fromBufferAttribute(p, i)).dot(F[t]) < 1e-6)) continue; a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j).sub(a); c.fromBufferAttribute(p, o).sub(a); const l = b.length() || 1, h = c.cross(b).length() / l; out[i * 3 + q] = out[j * 3 + q] = 1; out[o * 3 + q] = 1 - h / W; }
    g.setAttribute('ge', new THREE.BufferAttribute(out, 3));
  },
  on(m) {
    if (m.userData.gloss || !m.isMeshPhongMaterial || m.transparent) return; m.userData.gloss = true; const old = m.onBeforeCompile, key = m.customProgramCacheKey(), plain = m === GUNMAT || key.startsWith('finish-');
    m.onBeforeCompile = function (s, r) {
      old.call(m, s, r); s.vertexShader = 'attribute vec3 ge; varying vec3 vGP, vGE; varying mat3 vGN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = position; vGE = ge; vGN = normalMatrix;');
      s.fragmentShader = Gloss.GLSL + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 fn = normal; float shy = clamp( dot( specular, vec3( .333 ) ) * 6., 0., 1. ) * clamp( shininess / 40., .25, 1.2 ), gpx = length( fwidth( vGP ) ), near = 1. - smoothstep( .0006, .0026, gpx ), edge = clamp( max( vGE.x, max( vGE.y, vGE.z ) ), 0., 1. ), bump = - edge * edge * .0017, wood = 0., bare = 0.;
      { float mott = gn3( vGP * 26. ), fine = gn3( vGP * vec3( 520., 520., 60. ) ), wear = smoothstep( .5, .85, edge * ( .55 + .9 * gn3( vGP * vec3( 95., 95., 48. ) ) ) );
        ${plain ? `vec3 k = vColor.rgb; float hi = max( k.r, max( k.g, k.b ) ), sat = ( hi - min( k.r, min( k.g, k.b ) ) ) / max( hi, 1e-3 ); wood = step( k.g * 1.75, k.r ) * step( k.b * 1.35, k.g ) * step( .03, k.r ) * step( k.r, .42 );
        if ( wood > .5 ) { // rings and pores that run along the piece
          float ring = gn3( vec3( vGP.x * 70., vGP.y * 120. + sin( vGP.z * 9. ) * 1.6, vGP.z * 5. ) ), rg = abs( fract( ring * 4.2 ) - .5 ) * 2., pore = smoothstep( .66, .84, gn3( vGP * vec3( 620., 620., 38. ) ) ) * near;
          diffuseColor.rgb *= mix( vec3( .7, .63, .56 ), vec3( 1.14, 1.09, 1.03 ), smoothstep( .0, .85, rg ) ) * ( .84 + .32 * mott ) * ( 1. - pore * .4 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.7 + vec3( .03, .018, .008 ), wear * .5 ); bump -= pore * .00012;
        } else if ( sat < .3 && hi > .3 ) { bare = 1.; diffuseColor.rgb *= .5 + .2 * gn3( vGP * vec3( 1100., 1100., 45. ) ) * near + .1 * mott; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .62 ), wear * .6 ); } // brushed steel
        else if ( sat < .3 ) { // blued steel: fine grain, long scratches, silver where hands and holsters rub it
          float scr = smoothstep( .8, .93, gn3( vec3( vGP.x * 40., vGP.y * 760. + vGP.z * 60., vGP.z * 9. ) ) ) * near; diffuseColor.rgb *= .8 + .4 * mott; diffuseColor.rgb += vec3( .1, .105, .115 ) * scr * .55; bare = max( wear * .85, scr * .25 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .42, .43, .45 ), wear * .85 ); bump += fine * near * .00005;
        } else { diffuseColor.rgb *= .86 + .26 * mott; bare = wear * .8; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .28, .285, .295 ), smoothstep( .3, .6, wear ) * .9 ); bump += fine * near * .00005; }` : `diffuseColor.rgb *= 1. + ( mott - .5 ) * .16 * shy; diffuseColor.rgb += ( diffuseColor.rgb * .6 + .05 ) * wear * .5 * shy;`}
        vec3 vx = dFdx( - vViewPosition ), vy = dFdy( - vViewPosition ), r1 = cross( vy, normal ), r2 = cross( normal, vx ); float det = dot( vx, r1 ); vec3 gd = sign( det ) * ( dFdx( bump ) * r1 + dFdy( bump ) * r2 ); if ( abs( det ) > 1e-14 ) normal = normalize( abs( det ) * normal - gd * ( 1. - smoothstep( .0014, .004, gpx ) ) );
      }`).replace('#include <opaque_fragment>', `{
      vec3 gv = normalize( vViewPosition ), gn = normalize( normal + vGN[ 1 ] * clamp( vGP.y * 7., -.6, .6 ) + vGN[ 2 ] * sin( vGP.z * 9. ) * .16 ), gr = ( vec4( reflect( - gv, gn ), 0. ) * viewMatrix ).xyz; float nv = clamp( dot( gn, gv ), 0., 1. ), sh = mix( shy, shy * .5, wood );
      float sky = smoothstep( -.06, .1, gr.y ) * ( .95 - .7 * smoothstep( .12, .5, gr.y ) ) + smoothstep( .6, .8, gr.y ) * .8, lamp = smoothstep( .86, .97, dot( gr, normalize( vec3( -.55, .42, .72 ) ) ) ) + smoothstep( .9, .98, dot( gr, normalize( vec3( .7, .3, -.62 ) ) ) ) * .7, fr = .42 + .58 * pow( 1. - nv, 3. );
      vec3 tone = mix( vec3( .8, .88, 1. ) * ( .07 + .3 * dot( diffuseColor.rgb, vec3( .333 ) ) ), diffuseColor.rgb * 1.6 + .02, .6 ) * ( 1. + bare * .7 ); outgoingLight += tone * ( sky + lamp ) * fr * sh * 1.5 + vec3( .75, .86, 1. ) * pow( 1. - nv, 4. ) * sh * .14 * ( .4 + .6 * smoothstep( -.2, .6, gr.y ) );
      outgoingLight *= mix( 1., .8 + .2 * smoothstep( -.8, .1, ( vec4( fn, 0. ) * viewMatrix ).y ) - .12 * smoothstep( .02, -.25, gr.y ), sh );
    }
    #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => key + 'gloss2'; m.needsUpdate = true;
  },
  all(g) { g.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.isMeshPhongMaterial || o.material.transparent) return; this.on(o.material); this.edges(o.geometry); }); return g; },
};
{ const make = gunMesh; gunMesh = function (id, accent, skin, ...a) { return Gloss.all(make.call(this, id, Gloss.PLAIN[id] && !(skin && (skin.kn || skin.my)) ? Gloss.PLAIN[id] : accent, skin, ...a)); }; }
