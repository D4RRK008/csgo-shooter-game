/* Silent Night Rook 74: its own inspection. The snow globe magazine comes out, gets shaken into a blizzard and goes back in,
   then the rifle plays the start of Jingle Bells while its bell swings and its fairy lights flash along. */
const Carol = {
  T: 6.4, NOTES: (() => { let t = 3.75; return [[659, 1], [659, 1], [659, 2], [659, 1], [659, 1], [659, 2], [659, 1], [784, 1], [523, 1.5], [587, .5], [659, 3]].map(([f, n]) => { const a = t; t += n * .155; return [a, f]; }); })(),
  AWAY: [.19, -.2, -.62, .38, .62, -.2], SONG: [.1, -.1, -.7, .4, 1.2, .02], GLOBE: [-.05, -.012, -.4, .08, 1.3, -.12], MC: new THREE.Vector3(0, -.115, -.175), // where the rifle and then the magazine are held up, and the middle of the magazine
  flow: { value: 0 }, storm: { value: 0 }, flash: { value: new THREE.Vector4() }, last: 9, fl: null, bell: [0, 0], tmp: new THREE.Matrix4(),
  ring(f) { Snd.tone(null, .16, .7, f, f, 'sine'); Snd.tone(null, .05, .35, f * 2.76, f * 2.76, 'sine'); Snd.noise(null, .05, .09, 7500, 1, 'highpass'); },
  flakes() {
    if (this.fl) return this.fl; const map = canvasTex(64, 64, x => { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 5; x.translate(32, 32); for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 27); x.moveTo(-8, 22); x.lineTo(0, 14); x.lineTo(8, 22); x.stroke(); } }, false), g = this.fl = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: ['#ffffff', '#cfeaff', '#ffe9a8'][i % 3] })); m.visible = false; m.userData = { l: 0, v: new THREE.Vector3() }; g.add(m); } g.visible = false; Game.vs.add(g); return g;
  },
  puff(p, n, s) { for (const m of this.flakes().children) { if (n < 1) return; const u = m.userData; if (u.l > 0) continue; n--; u.l = u.m = rand(.9, 1.7); u.r = rand(-3, 3); m.position.copy(p).add(new THREE.Vector3(rand(-.03, .03), rand(-.03, .04), rand(-.02, .03))); u.v.set(rand(-s, s), rand(0, s * 1.2), rand(-s * .3, s * .5)); u.s = rand(.012, .026); } },
  mat(v, k) { // a place in front of the eyes as a matrix, x drawn in on narrow screens
    return new THREE.Matrix4().compose(new THREE.Vector3(v[0] * k, v[1], v[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(v[3], v[4], v[5], 'YXZ')), new THREE.Vector3(.82, .82, .82));
  },
  frame(I, on) {
    const vm = Game.vm, gun = Game.vmGun, inner = Game.vmIn, L = inner.userData.left, M = gun.userData.mag, t = I.tl, K = I.k, w = clamp(Game.vc.aspect / 1.78, .4, 1.1), E = (a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, was = Math.min(this.last, t); this.last = t; const hit = a => on && was < a && t >= a;
    const show = E(0, .45) * (1 - E(5.9, 6.35)) * K, turn = E(3.3, 3.8), env = E(1.3, 1.42) * (1 - E(2.05, 2.2)), wob = Math.sin((t - 1.3) * 29) * env, song = E(3.7, 3.9) * (1 - E(5.75, 5.95)), v = this.AWAY.map((a, i) => lerp(a, this.SONG[i], turn)), sway = Math.sin((t - 3.75) * TAU / .62) * song;
    vm.position.lerp(new THREE.Vector3(v[0] * w - wob * .004, v[1] + Math.sin(t * 2) * .003 + Math.abs(sway) * .01, v[2]), show); vm.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(v[3] + sway * .05, v[4], v[5] + sway * .09, 'YXZ')), show); vm.updateMatrix();
    // the magazine: straight down out of the rifle, up before your eyes, and the same way back
    const down = E(.5, .72) * (1 - E(3.08, 3.26)), up = E(.68, 1.2) * (1 - E(2.6, 3.1)), G0 = this.GLOBE.slice(); G0[0] += wob * .035; G0[1] += Math.abs(wob) * .012 + Math.sin(t * 2.4) * .003; G0[5] += wob * .22; G0[4] += Math.sin((t - 2.1) * 1.6) * .16 * E(2.1, 2.5);
    const X = this.tmp.copy(vm.matrix).invert().multiply(this.mat(G0, w)).multiply(new THREE.Matrix4().makeTranslation(-this.MC.x, -this.MC.y, -this.MC.z)), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); X.decompose(p, q, s);
    const P = new THREE.Vector3(-.02 * down, -.2 * down, -.05 * down).lerp(p, up).multiplyScalar(K), Q = new THREE.Quaternion().slerp(q, up * K); if (M) { M.position.add(P); M.quaternion.premultiply(Q); }
    if (L) { // the left hand holds the magazine by its base, then drops out of sight
      const c = L.userData.c, a = Reload.at.ak, T = new THREE.Vector3(-c[0], a[0] - c[1], a[1] - c[2]), D = new THREE.Vector3(-.12, -.62, .1).applyQuaternion(vm.quaternion.clone().invert()), g = E(.12, .5), off = E(3.32, 3.62), back = 1 - E(5.85, 6.3), h = T.multiplyScalar(g).lerp(D, off).multiplyScalar(back * K);
      L.quaternion.copy(Q); L.position.add(h.applyQuaternion(Q).add(P));
    }
    I.tw = turn; I.aim(inner, Math.max(show, E(.12, .5) * (1 - E(5.85, 6.3))) * K);
    // sound, storm, snow and lights
    if (hit(.55)) { Snd.click(1100, .2); Snd.noise(null, .1, .05, 1700, 2, 'bandpass'); } if (hit(3.25)) { Snd.click(1500, .22); Snd.noise(null, .12, .05, 2200, 2, 'bandpass'); this.bell[1] += 5; }
    for (let i = 0; i < 7; i++) if (hit(1.33 + i * .108)) { Snd.noise(null, .1, .1, 5200 + (i % 2) * 1500, .8, 'highpass'); this.puff(new THREE.Vector3(this.GLOBE[0] * w, .03, this.GLOBE[2] + .02), 2, .12); }
    if (on) this.storm.value = Math.max(this.storm.value, env); this.NOTES.forEach(([a, f], i) => { if (!hit(a)) return; this.ring(f); this.bell[1] += i % 2 ? -9 : 9; const c = this.flash.value; c.setComponent(i % 4, 1); if (i === 10) c.set(1, 1, 1, 1); const b = gun.localToWorld(new THREE.Vector3(0, .02, -.46 + (i % 3) * .14)); this.puff(b, i === 10 ? 9 : 2, i === 10 ? .22 : .1); });
  },
  tick(dt) { // runs all the time: the bell always hangs, and shaken snow keeps settling
    this.flow.value = (this.flow.value + dt * (1 + this.storm.value * 7)) % 1000; this.storm.value *= Math.exp(-dt * .55); if (this.storm.value < .002) this.storm.value = 0; this.flash.value.multiplyScalar(Math.exp(-dt * 7));
    const gun = Game.vmGun, B = gun && gun.userData.swing, b = this.bell; if (B && Game.state === 'play') { const d = new THREE.Vector3(0, -1, 0).applyQuaternion(Game.vm.quaternion.clone().invert()), to = clamp(Math.atan2(-d.z, -d.y), -1.2, 1.2), n = Math.min(4, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) { const h = Math.min(dt, .05) / n; b[1] += (-(b[0] - to) * 130 - b[1] * 3.2) * h; b[0] = clamp(b[0] + b[1] * h, -1.4, 1.4); } B.rotation.x = b[0]; }
    const g = this.fl; if (!g) return; let any = false; const own = gun && gun.userData.fx && gun.userData.fx.inspect === this && Game.state === 'play'; for (const m of g.children) { const u = m.userData; if (u.l <= 0) continue; u.l -= dt * (own ? 1 : 8); if (u.l <= 0) { m.visible = false; continue; } any = m.visible = true; u.v.y -= dt * .16; u.v.multiplyScalar(Math.exp(-dt * 1.2)); m.position.addScaledVector(u.v, dt); m.rotation.z += u.r * dt; m.rotation.y = Math.sin(u.l * 3 + u.r) * .7; m.scale.setScalar(u.s * Math.min(1, (u.m - u.l) * 8)); m.material.opacity = Math.min(1, u.l * 2.2); } g.visible = any;
  },
};
FX.silent.inspect = Carol;
{ const tick = Fx.tick; Fx.tick = function (dt) { tick.call(this, dt); Carol.tick(dt); }; }
