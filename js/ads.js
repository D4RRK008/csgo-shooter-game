/* Aim down sights: the weapon comes up to your eye, the view zooms a little and shots land closer together, but you move slower. */
const Ads = {
  k: 0, on: false, tog: false, id: null, // k: 0 at the hip, 1 fully aimed
  S: { ak: [.7, .2, -.4], stg: [.7, .2, -.4], kite: [.6, .2, -.36], hog: [.74, .3, -.42], wasp: [.78, .16, -.38], ppsh: [.76, .18, -.38], breach: [.82, .2, -.4], p9: [.84, .13, -.5], mag44: [.8, .16, -.5] }, // zoom, seconds to aim, distance from the eye
  can(e) { return !!e && e.alive && e.held === e.cur && !!this.S[e.cur] && !e.reload && !e.use && !e.planting && !Game.third && !UI.screen && Game.phase !== 'over'; },
  get hold() { return !TOUCH && Opt.aim !== 'press'; },
  input(e, press) { // once per step for the player
    if (this.id !== e.cur || !e.alive) { this.id = e.cur; this.tog = false; } if (press && this.S[e.cur] && !this.hold) this.tog = !this.tog; const on = this.can(e) && (this.hold ? M.r : this.tog); if (on && !this.on) { Inspect.stop(); Snd.click(1700, .06); } this.on = on; e.ads = on;
  },
  step(e, dt) { if (!this.can(e)) this.on = false; const s = this.S[e.cur]; this.k = clamp(this.k + (this.on ? dt : -dt * 1.2) / (s ? s[1] : .15), 0, 1); return this.e = this.k * this.k * (3 - 2 * this.k); },
  e: 0, reset() { this.k = this.e = 0; this.on = this.tog = false; },
  zoom(e) { const s = this.S[e.cur]; return s ? lerp(1, s[0], this.e) : 1; },
  sens() { return lerp(1, .7, this.e); }, slow(e) { return e === Game.me ? lerp(1, .68, this.e) : 1; }, tight(e) { return e === Game.me ? lerp(1, .45, this.e) : 1; }, kick(e) { return e === Game.me ? lerp(1, .78, this.e) : 1; },
  sight(g) { // height of the line you look along: just over the highest point in the middle of the weapon, or through the red dot
    if (Game.me.held === 'kite') return .1165; if (g.userData.sight) return g.userData.sight; const p = g.geometry.attributes.position; let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .03) y = Math.max(y, p.getY(i)); const R = new THREE.Raycaster(), M = new THREE.Mesh(g.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), D = new THREE.Vector3(0, 0, -1), open = Y => [-.002, 0, .002].every(x => { R.set(new THREE.Vector3(x, Y, .6), D); return !R.intersectObject(M).length; });
    let top = 0; for (let h = y - .001; h > y - .045; h -= .002) { if (open(h)) top ||= h; else if (top) { if (top - h > .009) return g.userData.sight = (top + h) / 2 + .001; top = 0; } } // a ring sight: look through it
    return g.userData.sight = y + .003;
  },
  dot(g) { if (g.userData.dot === undefined) { g.userData.dot = null; if (Game.me.held === 'kite') { const d = g.userData.dot = new THREE.Mesh(new THREE.CircleGeometry(.0024, 16), new THREE.MeshBasicMaterial({ color: '#ff2a2a', toneMapped: false, fog: false, depthTest: false, transparent: true })); d.position.set(0, .1165, -.13); d.renderOrder = 9; g.add(d); } } if (g.userData.dot) g.userData.dot.visible = this.e > .6; },
  view(e, kick) { // moves the first-person weapon from the hip to the eye
    const vm = Game.vm, g = Game.vmGun, s = this.S[e.held], k = this.e; if (!g) return; this.dot(g); if (!s || !k) return; const y = -this.sight(g) * vm.scale.x; vm.position.lerp(_v.set(Game.swx * -.12, y + Game.swy * .12, s[2] + kick * .035), k); vm.rotation.x *= 1 - k; vm.rotation.y *= 1 - k; vm.rotation.z *= 1 - k;
  },
};
for (const k of ['start', 'leave', 'newRound']) { const f = Game[k]; Game[k] = function (...a) { Ads.reset(); return f.apply(this, a); }; }
