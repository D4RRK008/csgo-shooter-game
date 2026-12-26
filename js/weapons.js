/* Weapon stats, block models and synthesised sound. ap = share of damage that gets through armour. */
const G = {
  shiv: { n: 'Shiv', slot: 3, dmg: 42, rate: .45, melee: 1, ap: .85, spd: 1, kill: 1500 },
  p9: { n: 'P9 Sidearm', slot: 2, price: 200, dmg: 30, rate: .14, mag: 15, res: 60, rel: 1.8, sp: .006, kick: .011, ap: .52, fall: .72, spd: .98, kill: 300, d: 'Reliable starter' },
  mag44: { n: 'Judge .44', slot: 2, price: 700, dmg: 56, rate: .34, mag: 7, res: 35, rel: 2.1, sp: .005, kick: .05, ap: .92, fall: .85, spd: .95, kill: 300, d: 'Slow, punches armour' },
  wasp: { n: 'Wasp SMG', slot: 1, price: 1250, dmg: 25, rate: .072, mag: 30, res: 120, rel: 2.1, auto: 1, sp: .013, kick: .0085, ap: .58, fall: .62, spd: .97, kill: 600, move: .45, d: 'Good on the run' },
  breach: { n: 'Breacher 12', slot: 1, price: 1500, dmg: 19, pel: 9, rate: .82, mag: 7, res: 28, rel: 2.8, sp: .05, kick: .045, ap: .6, fall: .35, spd: .9, kill: 900, d: 'Takes limbs off up close' },
  kite: { n: 'Kite Carbine', slot: 1, price: 2900, dmg: 32, rate: .09, mag: 25, res: 75, rel: 2.6, auto: 1, sp: .0045, kick: .0115, ap: .72, fall: .93, spd: .92, kill: 300, quiet: 1, d: 'Suppressed and steady' },
  ak: { n: 'Rook 74', slot: 1, price: 2700, dmg: 36, rate: .1, mag: 30, res: 90, rel: 2.4, auto: 1, sp: .0055, kick: .0155, ap: .78, fall: .95, spd: .88, kill: 300, d: 'One headshot kills' },
  hog: { n: 'Hog LMG', slot: 1, price: 3700, dmg: 33, rate: .078, mag: 90, res: 180, rel: 4.8, auto: 1, sp: .012, kick: .0135, ap: .75, fall: .9, spd: .76, kill: 300, d: 'Ninety rounds of cover' },
  long: { n: 'Longshot', slot: 1, price: 4750, dmg: 118, rate: 1.35, mag: 5, res: 25, rel: 3.4, sp: .055, scoped: .0004, zoom: 1, kick: .06, ap: .97, fall: .99, spd: .8, kill: 100, d: 'Scoped, one body shot' },
  frag: { n: 'Frag', slot: 4, price: 300, nade: 1, spd: .97 }, flash: { n: 'Flash', slot: 4, price: 200, nade: 1, spd: .97 }, smoke: { n: 'Smoke', slot: 4, price: 300, nade: 1, spd: .97 },
};
const GEAR = { vest: { n: 'Body armour', price: 650, d: 'Cuts torso damage' }, helm: { n: 'Armour and helmet', price: 1000, d: 'Protects the head too' }, kit: { n: 'Defuse kit', price: 400, d: 'Halves defuse time' } };
const GUNS = { // outline of each weapon (the detailed parts are in models.js); saved gun paint is laid over this outline, so keep it as it is
  // [w,h,d,x,y,z,colour]  k black, d dark, a accent, t wood, s steel
  shiv: [[.035, .05, .13, 0, 0, .02, 'a'], [.02, .055, .24, 0, .01, -.16, 's'], [.06, .02, .03, 0, 0, -.045, 'k']],
  p9: [[.045, .14, .07, 0, -.05, .03, 'k'], [.045, .06, .24, 0, .045, -.06, 'd'], [.047, .02, .12, 0, .06, 0, 'a']],
  mag44: [[.045, .15, .07, 0, -.05, .04, 't'], [.04, .05, .32, 0, .055, -.13, 's'], [.075, .075, .09, 0, .045, -.03, 'a'], [.02, .03, .02, 0, .09, -.27, 'k']],
  wasp: [[.045, .13, .06, 0, -.06, .03, 'k'], [.06, .09, .36, 0, .04, -.08, 'd'], [.045, .24, .05, 0, -.1, -.13, 'k'], [.03, .03, .14, 0, .05, -.32, 'k'], [.03, .05, .2, 0, .03, .19, 'a'], [.065, .03, .18, 0, .09, -.08, 'a']],
  breach: [[.05, .13, .07, 0, -.05, .04, 't'], [.06, .08, .28, 0, .035, -.05, 'd'], [.045, .045, .5, 0, .055, -.42, 'k'], [.065, .06, .2, 0, .005, -.36, 'a'], [.055, .1, .26, 0, 0, .2, 't']],
  kite: [[.045, .13, .06, 0, -.06, .03, 'k'], [.055, .085, .32, 0, .04, -.08, 'd'], [.06, .065, .24, 0, .04, -.34, 'a'], [.045, .045, .26, 0, .045, -.56, 'k'], [.045, .2, .07, 0, -.09, -.13, 'k'], [.05, .09, .2, 0, .015, .19, 'k'], [.04, .05, .14, 0, .11, -.08, 'k']],
  ak: [[.045, .13, .06, 0, -.06, .03, 't'], [.055, .085, .34, 0, .04, -.09, 'd'], [.06, .06, .22, 0, .04, -.35, 'a'], [.03, .03, .3, 0, .05, -.58, 'k'], [.045, .13, .075, 0, -.07, -.14, 'k'], [.045, .12, .07, 0, -.16, -.18, 'k'], [.05, .09, .26, 0, 0, .21, 'a'], [.02, .06, .02, 0, .09, -.66, 'k']],
  hog: [[.05, .13, .07, 0, -.06, .03, 'k'], [.08, .11, .44, 0, .04, -.12, 'd'], [.04, .04, .46, 0, .06, -.56, 'k'], [.15, .15, .16, -.05, -.08, -.16, 'a'], [.055, .1, .24, 0, 0, .22, 'k'], [.02, .2, .02, .05, -.08, -.66, 's'], [.02, .2, .02, -.05, -.08, -.66, 's']],
  long: [[.05, .13, .07, 0, -.06, .03, 'k'], [.055, .08, .5, 0, .03, -.14, 'a'], [.03, .03, .56, 0, .05, -.66, 'k'], [.06, .06, .28, 0, .13, -.1, 'k'], [.075, .075, .05, 0, .13, -.25, 'd'], [.055, .11, .3, 0, -.01, .24, 'a'], [.05, .05, .08, 0, .05, -.95, 'd']],
  frag: [[.09, .11, .09, 0, .02, 0, 'g'], [.03, .05, .03, 0, .09, 0, 's']], flash: [[.07, .15, .07, 0, .02, 0, 's'], [.075, .03, .075, 0, .03, 0, 'k']], smoke: [[.075, .16, .075, 0, .02, 0, 'g'], [.08, .04, .08, 0, .03, 0, 'a']],
  bomb: [[.34, .12, .24, 0, .06, 0, 'k'], [.08, .09, .22, -.1, .15, 0, 'a'], [.08, .09, .22, 0, .15, 0, 'a'], [.08, .09, .22, .1, .15, 0, 'a'], [.14, .02, .1, 0, .205, 0, 'l']],
};
const gunGeoCache = {};
function gunMesh(id, accent = '#c8321f', skin, split) { // split: the magazine is its own piece, kept in userData.mag, so it can move
  const F = fxOf(id, skin), skinKey = F ? skin.fx : ''; if (F) skin = null; const list = F ? F.parts : MODELS[id], sc = skin && skin.c || {}, C = F ? F.C : { k: '#1c1d20', d: '#3a3c42', a: accent, t: '#7a4a28', s: '#b8bcc0', g: '#4c5a3a', l: '#7dff8a', b: BRASS, ...sc }; if (Object.keys(gunGeoCache).length > 150) for (const k in gunGeoCache) { gunGeoCache[k].dispose(); delete gunGeoCache[k]; }
  const make = (which, parts) => { const key = [id, which, skinKey, sc.a || accent, sc.k, sc.d, sc.t, sc.s].join(), geo = gunGeoCache[key] ||= mergeGeo(parts().map(p => tint(partGeo(p), !F && p.shell ? '#b3261c' : toned(C, p.c)))), m = new THREE.Mesh(geo, F && !F.plain ? Fx.mat(F) : GUNMAT); m.castShadow = true; if (skin && skin.p) m.add(gunPaintMesh(geo, id, skin.p)); if (F && F.art) Fx.art(m, which === '' || which === 'body', which !== 'body' && which.startsWith('mag') || which === ''); return m; };
  const cut = split && list.some(p => magPart(id, p)), bp = p => cut && !magPart(id, p) && (lidPart(id, p) ? 'lid' : boltPart(id, p) ? 'bolt' : ''), sw = split && F && F.swing, fl = split && F && F.flip, m = make(cut ? 'body' : fl ? 'grip' : '', () => fl ? list.filter(p => !p.fl) : cut ? [...list.filter(p => !magPart(id, p) && !bp(p) && !(sw && p.sw)), ...boltExtra(id)] : list); if (sw) { const s = m.userData.swing = new THREE.Group(), q = make('swing', () => list.filter(p => p.sw)); s.position.set(...sw); q.position.set(-sw[0], -sw[1], -sw[2]); s.add(q); m.add(s); } m.userData.fx = F; if (cut) { m.userData.mag = make('mag', () => [...list.filter(p => magPart(id, p)), ...magExtra(id)]); m.add(m.userData.mag); m.userData.spent = () => make('magspent', () => [...list.filter(p => magPart(id, p)), ...magExtra(id, true)]); for (const k of ['bolt', 'lid']) if (list.some(p => bp(p) === k)) { const s = m.userData[k] = new THREE.Group(), q = make(k, () => list.filter(p => bp(p) === k)), h = k === 'lid' ? [0, .084, .04] : Reload.hinge[id]; s.position.set(...h); q.position.set(-h[0], -h[1], -h[2]); s.add(q); m.add(s); } }
  if (fl) { let to = m, o = [0, 0, 0]; const J = m.userData.flip = []; for (const [k, at] of [['blade', fl[0]], ['free', fl[1]]]) { const g = new THREE.Group(), q = make(k, () => list.filter(p => p.fl === k)); g.position.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); q.position.set(-at[0], -at[1], -at[2]); g.add(q); to.add(g); J.push(g); to = g; o = at; } } // a folding knife: the blade turns on one handle and the other handle turns on the blade
  m.userData.muzzle = Math.min(...GUNS[id].map(b => b[5] - b[2] / 2)); return m;
}
const newGun = (id, sk) => ({ id, sk, mag: G[id].mag || 0, res: G[id].res || 0 });

const Snd = {
  ac: null, vol: .6,
  init() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } try { const a = this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.out = a.createDynamicsCompressor(); this.g = a.createGain(); this.g.gain.value = this.vol; this.out.connect(this.g); this.g.connect(a.destination); const n = this.nb = a.createBuffer(1, a.sampleRate, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { this.ac = null; } },
  setVol(v) { this.vol = v; if (this.g) this.g.gain.value = v; },
  chain(pos, v) { // returns a node placed relative to the listener
    const a = this.ac, g = a.createGain(); let pan = 0, k = v, far = 0;
    if (pos && Game.cam) { const dx = pos.x - Game.cam.position.x, dz = pos.z - Game.cam.position.z, d = Math.hypot(dx, dz); far = clamp(d / 60, 0, 1); k = v / (1 + d * d * .006); if (d > 1) pan = clamp((dx * Math.cos(Game.camYaw) - dz * Math.sin(Game.camYaw)) / d, -1, 1) * .8; }
    if (k < .004) return null; g.gain.value = k; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000 * Math.pow(1 - far * .92, 2) + 300; g.connect(f); if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan; f.connect(p); p.connect(this.out); } else f.connect(this.out); return g;
  },
  noise(pos, v, dur, freq, q = .7, type = 'lowpass', to) { if (!this.ac) return; const o = this.chain(pos, v); if (!o) return; const a = this.ac, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.nb; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q; g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(o); s.start(t, Math.random() * .4, dur + .05); },
  tone(pos, v, dur, f0, f1 = f0, type = 'sine', delay = 0) { if (!this.ac) return; const o = this.chain(pos, v); if (!o) return; const a = this.ac, t = a.currentTime + delay, s = a.createOscillator(), g = a.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(g); g.connect(o); s.start(t); s.stop(t + dur + .02); },
  shot(id, pos) { const P = { p9: [.5, .13, 3200, 190], mag44: [.8, .28, 2300, 110], wasp: [.42, .09, 3600, 210], breach: [.95, .34, 1700, 80], kite: [.22, .09, 1300, 150], ak: [.75, .19, 2500, 120], hog: [.7, .16, 2100, 100], long: [1, .55, 1900, 62] }[id]; if (!P) return; this.noise(pos, P[0], P[1], P[2], .5, 'lowpass', 280); this.tone(pos, P[0] * .8, P[1] * .8, P[3], P[3] * .4, 'triangle'); if (id !== 'kite') this.noise(pos, P[0] * .35, .03, 6000, 1, 'highpass'); },
  hit(head) { if (head) { this.tone(null, .35, .12, 2100, 1500, 'square'); this.noise(null, .5, .16, 900, 1); } else this.noise(null, .32, .07, 1400, 1.4, 'bandpass'); },
  gore(pos) { this.noise(pos, .8, .3, 700, 3, 'bandpass', 160); this.noise(pos, .5, .14, 2600, 1, 'bandpass', 400); },
  boom(pos) { this.noise(pos, 1.6, 1.1, 1600, .5, 'lowpass', 60); this.tone(pos, 1.5, .8, 95, 24); },
  step(pos, v = .16) { this.noise(pos, v, .07, rand(500, 800), 1.2, 'bandpass'); },
  click(f = 1800, v = .16) { this.noise(null, v, .035, f, 3, 'bandpass'); this.tone(null, v * .4, .03, f * .5, f * .3, 'square'); },
  beep(pos) { this.tone(pos, .7, .09, 1960, 1960, 'square'); },
  jingle(win) { (win ? [392, 494, 587, 784] : [392, 349, 294, 220]).forEach((f, i) => this.tone(null, .22, .34, f, f, 'triangle', i * .13)); },
};
