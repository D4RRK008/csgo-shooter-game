/* Lobby: you stand in the depot yard, with your friends beside you when you're in a party. */
const SPOTS = [[-1, -.55], [1, -.55]], LONGGUNS = ['ak', 'kite', 'stg', 'hog', 'long', 'wasp', 'ppsh', 'breach'];
const Lobby = {
  bodies: [], plates: [],
  get on() { return UI.screen === 'menu' && Game.state === 'menu'; }, get count() { return this.bodies.length; },
  small: matchMedia('(max-width:760px),(max-height:560px)'), box: null,
  measure() { // the part of a phone screen left for the squad
    if (!this.small.matches || $('menu').hidden) return this.box = null; const d = $('dock').getBoundingClientRect(), r = $('rail').getBoundingClientRect(), side = innerHeight <= 560; this.box = side ? { l: r.right, r: d.left, t: 0, b: innerHeight } : { l: 0, r: innerWidth, t: 48, b: d.top }; },
  sum() { const open = $('menu').classList.contains('set'); $('msum').innerHTML = `<span>${Opt.mode === 'bomb' ? `Defuse, first to ${Opt.len}` : `Arcade: ${MODES[Opt.mode].n}`}<br>${Opt.size}v${Opt.size}, ${['easy', 'normal', 'hard', 'brutal'][Opt.diff]} bots</span><b>${open ? 'Done' : 'Change'}</b>`; $('msum').setAttribute('aria-expanded', open); this.measure(); },
  build() { // a body for each friend, dressed again when their look changes
    const M = Party.mates, key = m => m.peer + ((Party.got[m.peer] || {}).v || ''); this.bodies = this.bodies.filter(b => { const i = M.findIndex(m => key(m) === b.key); if (i < 0) b.dispose(); else b.at = i; return i >= 0; });
    M.forEach((m, i) => { const k = key(m); if (this.bodies.some(b => b.key === k)) return; const c = Party.look(m) || DEFAULTS.male, a = buildAvatar(c); handGun(a, c); a.key = k; a.at = i; a.cfg = c; Game.scene.add(a.root); this.bodies.push(a); }); this.bodies.sort((a, b) => a.at - b.at);
    this.bodies.forEach((b, i) => { b.root.position.set(45 + SPOTS[i][0], 0, 42.5 + SPOTS[i][1]); b.root.rotation.y = Math.PI + SPOTS[i][0] * .16; });
  },
  st: [], stance(i, dt) { // everyone changes how they stand every so often, not all at the same moment
    const s = this.st[i] ||= { to: i % 2 ? 0 : 1, k: i % 2 ? 0 : 1, t: rand(9, 14) + i * 2 }; if ((s.t -= dt) < 0) { s.t = rand(9, 15); s.to = 1 - s.to; } s.k = clamp(s.k + Math.sign(s.to - s.k) * Math.min(Math.abs(s.to - s.k), dt / .9), 0, 1); return s.k * s.k * (3 - 2 * s.k);
  },
  hide() { for (const b of this.bodies) b.root.visible = false; },
  tick(dt) {
    const on = this.on; if (!on) return this.hide(); this.build(); const at = (i, x, z, y) => { const p = this.plates[i]; if (!p) return; const q = this.scr(new THREE.Vector3(x, y, z)); p.style.transform = `translate(${Math.round(q[0])}px,${Math.max(36, Math.round(q[1]))}px) translate(-50%,-100%)`; };
    Game.cam.updateMatrixWorld(); this.bodies.forEach((b, i) => { b.root.visible = true; { poseAvatar(b, dt, { speed: 0, armed: true, pitch: -.3, idle: true, show: this.stance(i + 1, dt) }); at(i + 1, b.root.position.x, b.root.position.z, 2.02 * (b.cfg ? b.cfg.height : 1)); } }); at(0, 45, 42.5, 2.02 * UI.cfg.height);
  },
  scr(v) { const p = v.project(Game.cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; },
  draw() {
    const S = store.get('stats', { m: 0, w: 0, k: 0, d: 0 }), me = UI.cfgName(), M = Party.mates, all = Party.list;
    $('plates').innerHTML = [me, ...M.map(m => Net.who(m.p))].map((n, i) => `<span class="${i ? '' : 'me'}">${esc(n)}</span>`).join(''); this.plates = [...$('plates').children];
    $('who').innerHTML = `<h2>${esc(me)}</h2><p>${Bank.balance} Scrap</p><p>${S.m ? `${S.w} won of ${S.m}, ${S.k} kills, ${S.d} deaths` : 'No matches played yet'}</p>${Packs.eq.pfp ? `<img class="pfp" alt="" src="${PFPS[Packs.eq.pfp]}">` : ''}${Packs.eq.title ? `<p class="ttl">${TITLES[Packs.eq.title]}</p>` : ''}`; const w = $('who'); w.classList.toggle('ban', !!Packs.eq.banner); w.style.backgroundImage = Packs.eq.banner ? `linear-gradient(90deg,rgba(15,7,9,.82),rgba(15,7,9,.25)),url("${BANNERS[Packs.eq.banner]}")` : '';
    $('squad').innerHTML = Cloud.live && !Cloud.down && !Cloud.user && Bank.state !== 'load' ? '<h3>Account</h3><p>Sign up to save your progress and play on any device.</p><button id="gologin">Log in</button>' : `<h3>${M.length ? 'Your party' : 'Friends'}</h3>${M.length ? `<ul>${all.map((m, i) => `<li><b>${esc(m.me ? me : Net.who(m.p))}</b><span>${i ? m.me ? 'You' : 'Friend' : m.me ? 'You, leader' : 'Leader'}</span></li>`).join('')}</ul>` : "<p>Add friends and invite them to queue together.</p>"}<button id="ptopen">${Friends.asking.length ? 'Friend request' : 'Friends'}</button>`; this.sum();
  },
  bind() { $('msum').onclick = () => { Snd.click(); $('menu').classList.toggle('set'); this.sum(); }; $('menu').addEventListener('click', e => { if (e.target.id === 'ptopen') { Snd.click(); Party.open(); } }); addEventListener('resize', () => this.on && this.draw()); },
};
