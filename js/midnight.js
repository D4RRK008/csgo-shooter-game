/* Midnight Tide: the shotgun skin that goes with Beachside Babe. A violet moonlit sea on black, corset lacing on the stock,
   a pump striped like her arm warmers, silver bats and moons, and a small moon charm. */
finish('tide', 'breach', 'Midnight Tide', '#2b1c3f', 70, { k: '#1d1924', s: '#c4c1d0', d: '#1b1622', a: '#1b1622', t: '#1b1622' }, p => isC(p, 'd') || isC(p, 't') && p.w > .04 ? 'c' : isC(p, 'a') && p.t === 'p' && p.w === .058 ? 'v' : isC(p, 'a') ? 'r' : '', `
if (two) { float s = step(.5, fract(u.x * 21.)), e = abs(fract(u.x * 42.) - .5); c = mix(#1b1622, #7a35c0, s) * (.92 + .16 * vn(p * 120.)); c = mix(c, #b88af0, smoothstep(.455, .48, e) * .7); }
else { float y0 = .985 - max(0., vP.z - .05) * .3, y = u.y - y0, t = uT * .5; c = mix(#241a33, #100c17, smoothstep(-.02, .07, y));
vec2 g = floor(u * 170.); float st = step(.972, h2(g)) * step(length(fract(u * 170.) - .5), .34) * (.55 + .45 * sin(uT * 2.2 + h2(g + 9.) * 40.)); c = mix(c, #e6dcff, st); fGlow = #a88aff * st * .5;
for (int i = 0; i < 3; i++) { float k = float(i), h = .016 - k * .013 + .0052 * sin(u.x * (62. + k * 17.) + t * (1.6 + k * .5) + k * 2.) + .003 * sin(u.x * 131. - t * 2. + k); vec3 w = i == 0 ? #3b1c63 : i == 1 ? #5e2396 : #7a35c0; float on = smoothstep(.0008, -.0008, y - h), foam = smoothstep(.0022, .0008, abs(y - h)); c = mix(c, w, on); fGlow *= 1. - on; c = mix(c, #d9b8ff, foam); fGlow += #7a35c0 * foam * .55; } }`);
{ // raised pieces. Points are [along the gun, height]; each one shows on both sides
  const bat = (z, y, k, w, c) => { const h = [[0, .012], [.006, .02], [.009, .011], [.024, .02], [.046, .017], [.038, .004], [.03, -.004], [.024, .001], [.016, -.009], [.009, -.004]], all = [...h, [0, -.017], ...h.slice(1).reverse().map(([a, b]) => [-a, b])]; return oP(w, all.map(([a, b]) => [z + a * k, y + b * k]), c, 0, .001); };
  const moon = (z, y, r, w, c, x = 0) => { const o = [], n = []; for (let i = 0; i <= 14; i++) { const a = (50 + i * 260 / 14) * Math.PI / 180; o.push([z + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 1; i < 12; i++) { const a = (292 - i * 224 / 12) * Math.PI / 180; n.push([z + r * .36 + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78]); } return oP(w, [...o, ...n], c, x, .001); };
  const bar = (z0, y0, z1, y1, t, w, c) => { const l = Math.hypot(z1 - z0, y1 - y0), a = -(y1 - y0) / l * t, b = (z1 - z0) / l * t; return oP(w, [[z0 + a, y0 + b], [z1 + a, y1 + b], [z1 - a, y1 - b], [z0 - a, y0 - b]], c, 0, .0006); };
  const top = z => .012 - (z - .15) * .1, low = z => top(z) - .034, L = []; // corset lacing along the stock
  for (let i = 0; i < 5; i++) { const a = .152 + i * .022, b = a + .022; L.push(bar(a, low(a), b, top(b), .0016, .0475, 'l'), bar(a, top(a), b, low(b), .0016, .0475, 'l')); }
  for (let i = 0; i < 6; i++) { const a = .152 + i * .022; for (const f of [top, low]) L.push(oP(.05, Array.from({ length: 6 }, (_, j) => [a + Math.cos(j / 6 * TAU) * .0036, f(a) + Math.sin(j / 6 * TAU) * .0036]), 's', 0, .0008)); }
  extra('tide', { trace: ['#ead9ff', '#8a35e0', .035, .22], embers: ['#8a35e0', '#c79aff', '#5e2396'], C: { ...FX.tide.C, r: '#7a35c0', l: '#a864ec' } }, [
    ...L, bat(-.112, .049, 1.1, .0545, 's'), moon(.062, .043, .013, .053, 's'), { ...bat(-.352, .013, .62, .0625, 's'), mv: 1 },
    oP(.047, [[.294, .04], [.3, .04], [.302, -.082], [.296, -.08]], 'r', 0, .002),
    // moon charm on a short chain
    ...row(4, i => oP(.005, Array.from({ length: 6 }, (_, j) => [-.15 + Math.cos(j / 6 * TAU) * .0034, -.006 - i * .0075 + Math.sin(j / 6 * TAU) * .0034]), i % 2 ? 's:.75' : 's', .0285, .0008)), moon(-.153, -.048, .014, .005, 's', .0285), oO(.0046, .0285, -.048, -.147, 'l') ]);
}
