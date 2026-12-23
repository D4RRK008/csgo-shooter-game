/* Look over the weapon you are holding: one side, then the other. Shooting, reloading or switching ends it. */
const Inspect = {
  t0: -9, k: 0, T: 3.4,
  can(e) { const w = Game.gun(e), g = G[e.cur]; return !g.nade && e.held !== 'bomb' && !(w && w.mag < g.mag && w.res > 0); }, // nothing to reload, so the button inspects
  get own() { const f = Game.vmGun && Game.vmGun.userData.fx; return f && f.inspect || null; }, // a skin can bring its own inspection
  get len() { const o = this.own, K = Game.vmIn && Game.vmIn.userData.knife; if (K) return (K.t0 === this.t0 && K.looked || Knife.LOOK[K.kind][0]).T; return o ? o.T : this.T; },
  start(e) { if (e !== Game.me || !e.alive || e.held === 'bomb' || e.reload || e.scoped || Game.t - this.t0 < this.len || Game.t < e.next) return; this.t0 = Game.t; Snd.click(1500, .08); },
  press(e) { if (e.alive) this.can(e) ? this.start(e) : Game.startReload(e); },
  stop() { this.t0 = -9; },
  // two views for each size of weapon: [position, turn up, turn sideways, roll]
  V: { long: [[.15, -.11, -.66, .22, 1.12, -.12], [-.1, -.13, -.66, .16, -1.1, .16]], short: [[.11, -.09, -.46, .24, 1.15, -.1], [-.03, -.1, -.46, .3, -1.1, .3]], hand: [[.08, -.1, -.46, .3, .9, .2], [.06, -.08, -.46, .1, -.9, -.2]] },
  frame(e, dt) {
    const vm = Game.vm, inner = Game.vmIn, g = G[e.held]; if (!g) return; if (e.next > Game.t || e.reload || e.scoped) this.stop();
    const t = Game.t - this.t0, on = t < this.len; this.k = on ? 1 : this.k * Math.exp(-dt * 22); if (this.k < .003) { if (this.live) { this.live = 0; if (inner.userData.left) inner.userData.left.quaternion.identity(); this.aim(inner, 0); } return; } this.live = 1;
    const E = (a, b, x = on ? t : this.tl) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; if (on) this.tl = t; if (this.own) return this.own.frame(this, on);
    const A = this.V[g.slot === 1 ? 'long' : g.slot === 2 ? 'short' : 'hand'], w = clamp(Game.vc.aspect / 1.78, .4, 1.1), show = E(0, .5) * (1 - E(2.85, 3.35)) * this.k, turn = E(1.45, 2), v = i => lerp(A[0][i], A[1][i], turn), float = Math.sin(this.tl * 2.2) * .05, p = new THREE.Vector3(v(0) * w, v(1) + float * .08 + Math.sin(turn * Math.PI) * -.03, v(2)), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(v(3) + float, v(4) + float * 1.4, v(5), 'YXZ'));
    vm.position.lerp(p, show); vm.quaternion.slerp(q, show);
    const L = inner.userData.left, off = E(.05, .4) * (1 - E(2.75, 3.15)) * this.k; if (L && off) L.position.add(new THREE.Vector3(-.2 * Math.max(0, off - .3), -.46 * off, -.05 * off)); // the left hand lets go: down first, so no finger passes through the weapon
    if (e.held === 'breach' && Game.vmGun.userData.mag) { const r = clamp(1 - Math.abs(this.tl - 3.27) / .1, 0, 1) * this.k; Game.vmGun.userData.mag.position.z += r * .085; if (L) L.position.z += r * .085; }
    this.tw = turn; this.aim(inner, Math.max(show, off));
  },
  aim(inner, k) { // keep both elbows out of sight while the weapon turns
    const vm = Game.vm, inv = vm.quaternion.clone().invert(), w = clamp(Game.vc.aspect / 1.78, .4, 1.1); for (const a of inner.userData.arms || []) { const D = a.D.clone(); if (k) { const to = new THREE.Vector3((a.s === 'l' ? -.42 : .4) * w, -.62, -.02).sub(vm.position).applyQuaternion(inv).multiplyScalar(1 / .82); if (a.s === 'l') to.sub(inner.userData.left.position).applyQuaternion(inner.userData.left.quaternion.clone().invert()); D.lerp(to.sub(a.A).normalize(), k * (a.s === 'l' ? .9 : lerp(.9, .4, this.tw))).normalize(); } a.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); a.g.position.copy(a.A).addScaledVector(D, .63 * a.len); if (k && a.s === 'r' && G[Game.me.held].slot === 1) a.g.position.add(new THREE.Vector3(-.014 * k, .022 * k, -.03 * k)); /* meet the palm, which now shows */ }
  },
};
