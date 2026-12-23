/* Midnight Flutter: Beachside Babe's butterfly knife. The blade folds on two handles: 'blade' parts turn on the lower handle, 'free' parts
   turn on the blade (gunMesh in weapons.js, moved by Knife.frame). Points are [along the knife, height], blade towards the minus side. */
finish('flutter', 'shiv', 'Midnight Flutter', '#2b1c3f', 95, { k: '#1d1924', s: '#c4c1d0', d: '#1b1622', a: '#1b1622', t: '#1b1622' }, () => '', `
float z = -vP.z, y = u.y - .985, t = uT * .6; if (two) { c = mix(#1b1622, #33244a, vn(p * 90.) * .6); }
else { c = mix(#1a1128, #0d0a14, smoothstep(.0, .03, y)); vec2 g = floor(u * 300.); float st = step(.965, h2(g)) * step(length(fract(u * 300.) - .5), .36) * (.55 + .45 * sin(uT * 2.4 + h2(g + 9.) * 40.)); c = mix(c, #e6dcff, st); fGlow = #a88aff * st * .5;
for (int i = 0; i < 3; i++) { float k = float(i), h = .0205 - k * .0055 + .0022 * sin(u.x * (120. + k * 34.) + t * (1.6 + k * .5) + k * 2.) + .0012 * sin(u.x * 260. - t * 2. + k); vec3 w = i == 0 ? #3b1c63 : i == 1 ? #5e2396 : #8a45d0; float on = smoothstep(.0004, -.0004, y - h), foam = smoothstep(.0011, .0004, abs(y - h)); c = mix(c, w, on); fGlow *= 1. - on; c = mix(c, #d9b8ff, foam); fGlow += #7a35c0 * foam * .6; } }`);
{
  const bat = (z, y, k, w, c) => { const h = [[0, .012], [.006, .02], [.009, .011], [.024, .02], [.046, .017], [.038, .004], [.03, -.004], [.024, .001], [.016, -.009], [.009, -.004]]; return oP(w, [...h, [0, -.017], ...h.slice(1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [z + a * k, y + b * k]), c, 0, .0006); };
  const moon = (z, y, r, w, c) => { const o = [], n = []; for (let i = 0; i <= 14; i++) { const a = (50 + i * 260 / 14) * Math.PI / 180; o.push([z + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 1; i < 12; i++) { const a = (292 - i * 224 / 12) * Math.PI / 180; n.push([z + r * .36 + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78]); } return oP(w, [...o, ...n], c, 0, .0006); };
  const bar = (z0, y0, z1, y1, t, w, c) => { const l = Math.hypot(z1 - z0, y1 - y0), a = -(y1 - y0) / l * t, b = (z1 - z0) / l * t; return oP(w, [[z0 + a, y0 + b], [z1 + a, y1 + b], [z1 - a, y1 - b], [z0 - a, y0 - b]], c, 0, .0004); };
  const stud = (z, y, r, w) => oP(w, Array.from({ length: 6 }, (_, i) => [z + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r]), 's', 0, .0005);
  const handle = s => { // two plates with a gap for the blade, joined at the end
    const Y = v => s * v, side = L => s > 0 ? L : L.slice().reverse(), plate = side([[-.05, Y(.004)], [-.053, Y(.012)], [-.046, Y(.0195)], [-.015, Y(.0215)], [.03, Y(.0185)], [.078, Y(.0215)], [.104, Y(.0195)], [.106, Y(.0015)], [-.03, Y(.0012)]]), L = [-1, 1].map(x => oP(.006, plate, 'v', x * .0098, .0016));
    L.push(oP(.0135, side([[.09, Y(.004)], [.09, Y(.018)], [.103, Y(.018)], [.103, Y(.004)]]), 's', 0, .001), oP(.0135, side([[-.03, Y(.0165)], [-.03, Y(.0195)], [.09, Y(.0195)], [.09, Y(.0165)]]), 'r', 0, .0006), oP(.0305, Array.from({ length: 10 }, (_, i) => [-.045 + Math.cos(i / 10 * TAU) * .0062, Y(.0105) + Math.sin(i / 10 * TAU) * .0062]), 's', 0, .0016));
    for (let i = 0; i < 6; i++) { const a = -.026 + i * .018, b = a + .018, p = Y(.0055), q = Y(.0158); L.push(bar(a, p, b, q, .0009, .0272, 'l'), bar(a, q, b, p, .0009, .0272, 'l')); }
    for (let i = 0; i < 7; i++) for (const v of [.0055, .0158]) L.push(stud(-.026 + i * .018, Y(v), .0021, .0282));
    return L;
  };
  const blade = [oP(.0105, [[-.032, -.0085], [-.032, .0085], [-.058, .0145], [-.072, .0225], [-.084, .0155], [-.1, .0235], [-.113, .016], [-.13, .0235], [-.146, .0165], [-.176, .0135], [-.206, .003], [-.216, -.004], [-.19, -.0125], [-.15, -.0165], [-.09, -.0155], [-.058, -.0125]], 'c', 0, .0038), moon(-.158, .003, .0062, .0113, 's'), bat(-.072, .0035, .36, .0113, 's')];
  FX.flutter.parts = [...handle(-1), ...blade.map(p => ({ ...p, fl: 'blade' })), ...handle(1).map(p => ({ ...p, fl: 'free' })),
    ...row(3, i => ({ ...stud(.11 + i * .0055, -.0125 - i * .001, .0028, .0042), c: i % 2 ? 's:.75' : 's' })), moon(.134, -.0165, .0105, .004, 's'), { ...stud(.1375, -.0165, .0036, .006), c: 'l' }]; // a moon charm on the lower handle
  extra('flutter', { flip: [[0, -.0105, -.045], [0, .0105, -.045]], embers: ['#8a35e0', '#c79aff', '#5e2396'], C: { ...FX.flutter.C, r: '#7a35c0', l: '#a864ec' } });
}
