/* Painted finishes: rare and uncommon skins. The gun keeps its shape and a pattern is worked out in the shader, so it stays sharp up close.
   Code may set fGlow to make a part shine, and use uT (seconds) to move. Part colours 'c' and 'v' are two painted areas; every other colour is plain. */
const finish = (() => {
  const v = c => { const q = new THREE.Color(c); return `vec3(${[q.r, q.g, q.b].map(n => n.toFixed(4)).join()})`; }, C = s => s.replace(/#[0-9a-f]{6}/g, v);
  const lib = `varying vec3 vP; uniform float uT; vec3 fGlow;
float h2(vec2 p) { p = fract(p * vec2(.3183, .3679) + .1); p *= 17.; return fract(p.x * p.y * (p.x + p.y) * 7.); }
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float spot(vec3 p, float a) { return smoothstep(a - .02, a + .02, vn(p)); }`;
  return (id, gun, name, bg, shine, colours, recolour, code) => {
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: shine > 40 ? '#6a7076' : '#3c3c3c', shininess: shine }); mat.customProgramCacheKey = () => 'finish-' + id;
    mat.onBeforeCompile = s => { s.uniforms.uT = Fx.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + lib).replace('#include <color_fragment>', `#include <color_fragment>
fGlow = vec3(0.); if (vColor.g < .004 && vColor.r > .03 && vColor.b > vColor.r * .1) { bool two = vColor.b < vColor.r * .6; vec3 p = vP + 1., c; vec2 u = vec2(vP.z + 1., vP.y + 1. - abs(vP.x) * .8); // u: along the gun and around it
${C(code)} diffuseColor.rgb = c * min(1.1, sqrt(vColor.r)); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fGlow;');
    };
    FX[id] = { gun, name, mat, bg, parts: MODELS[gun].map(p => { const q = recolour(p); return q ? { ...p, c: p.c.replace(/^\w+/, q) } : p; }), C: { k: '#1f2125', d: '#3a3c42', a: '#3a3c42', t: '#2a2622', s: '#b8bcc0', g: '#26282c', l: '#7dff8a', b: '#caa15a', w: '#e8e4dc', n: '#141517', ...colours, c: '#ff00ff', v: '#ff0080' } };
  };
})();
const isC = (p, k) => p.c[0] === k;

/* rare */
finish('koi', 'mag44', 'Koi Judge', '#10283a', 80, { a: '#d8a33a', t: '#1c2730', s: '#d8a33a' }, p => isC(p, 's') && p.w > .02 ? 'c' : '', `
c = mix(#f4efe6, #f0581e, spot(p * 27. + 4., .5)); c = mix(c, #1b2330, spot(p * 34. + 19., .7));
vec2 q = u * vec2(82., 104.); float r = floor(q.y); vec2 f = vec2(fract(q.x + mod(r, 2.) * .5) - .5, fract(q.y)); float d = length(vec2(f.x, f.y * .8)); c *= d < .52 ? mix(1.06, .8, d / .52) : 1.02; c = mix(c, #7b3a1c, .7 * smoothstep(.07, .02, abs(d - .54)));`);
finish('hazard', 'breach', 'Hazard Breacher', '#2b2410', 34, { t: '#1d1e21', s: '#c9ccd0' }, p => isC(p, 'a') ? 'c' : isC(p, 'd') || isC(p, 't') && p.w > .04 ? 'v' : '', `
float w = vn(p * 90.) * .6 + vn(p * 210.) * .4; float st = smoothstep(.47, .5, abs(fract((u.x + u.y) * (two ? 9. : 17.)) - .5) * 2.); c = mix(#1c1d20, #f7b916, st);
if (two && vP.z > -.02 && vP.z < .13) c = #f7b916; if (two && vP.z > .13 && vP.z < .29) c = #1c1d20;
c *= .9 + .14 * vn(p * 30.); c = mix(c, #8f9499, smoothstep(.68, .72, w) * (two && vP.z > .1 ? 0. : 1.));`);
finish('frost', 'hog', 'Frostbite Hog', '#12283a', 110, { k: '#1b2c3d', s: '#dff4ff' }, p => isC(p, 'd') || isC(p, 'a') ? 'c' : '', `
vec2 q = u * 34., g = floor(q), f = fract(q); float a = 9., b = 9., h = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), k = g + o; vec2 s = o + vec2(h2(k), h2(k + 31.7)) - f; float d = length(s); if (d < a) { b = a; a = d; h = h2(k + 9.1); } else if (d < b) b = d; }
c = mix(#1f6fb0, #9fdcf5, h); c = mix(c, #3c9bd6, .35 * vn(p * 60.)); c = mix(c, #f2fcff, smoothstep(.12, .02, b - a)); c = mix(c, #ffffff, .9 * smoothstep(.055, .09, vP.y + .03 * vn(p * 70.) - .012));`);

/* uncommon */
finish('wood', 'ak', 'Woodland Rook 74', '#1e2a1c', 12, { t: '#3b2c1c' }, p => isC(p, 'd') || isC(p, 'a') ? 'c' : '', `
c = #6f7a45; vec3 q = p * vec3(30., 34., 22.); c = mix(c, #34472a, spot(q + 3., .5)); c = mix(c, #57412a, spot(q * 1.1 + 21., .6)); c = mix(c, #171a14, spot(q * 1.2 + 40., .68));`);
finish('gum', 'wasp', 'Bubblegum Wasp', '#3a1f33', 60, { k: '#4a2f45', s: '#ffffff' }, p => isC(p, 'd') ? 'c' : isC(p, 'a') ? 'v' : '', `
if (two) c = mix(#7fe3cf, #ffffff, step(.5, fract(u.x * 36.))); else { vec2 q = mat2(.707, .707, -.707, .707) * u * 52.; float d = length(fract(q) - .5); c = mix(#ff7fbd, mod(floor(q.x) + floor(q.y), 2.) < .5 ? #ffffff : #7fe3cf, smoothstep(.27, .24, d)); }`);
finish('sand', 'long', 'Sandstorm Longshot', '#33281a', 12, { d: '#6b5636', k: '#2b2620' }, p => isC(p, 'a') || isC(p, 't') && p.w > .03 ? 'c' : '', `
vec3 q = p * vec3(24., 44., 17.); c = #dcc08c; c = mix(c, #b08c58, spot(q + 5., .5)); c = mix(c, #f0dfb6, spot(q * 1.2 + 17., .64)); c = mix(c, #75583a, spot(q * vec3(1.2, 1.5, 1.2) + 33., .66)); c *= .92 + .14 * vn(p * 170.);`);
