/* Loadouts, for the Arcade modes: five sets of a main weapon, a sidearm, grenades and one perk. You spawn with the one you picked and can
   switch in a match; it changes at once while you are fresh from a spawn, otherwise on the next one. Bomb defusal keeps buying weapons, and
   the modes that hand out weapons ignore loadouts. In online matches everyone sends their pick and the page that runs the match hands it out. */
const Kits = {
  PRI: ['ak', 'kite', 'wasp', 'breach', 'hog', 'long', 'stg', 'ppsh'], /* saved loadouts keep the number, so new guns go last */ SEC: ['p9', 'mag44'], NADES: [['frag', 'flash'], ['frag', 'smoke'], ['flash', 'smoke']],
  PERKS: [['reload', 'Quick hands', 'Reload 25% faster'], ['fast', 'Light feet', 'Move 7% faster'], ['nades', 'Full pockets', 'Two stims, and two of each grenade'], ['ammo', 'Scavenger', 'Kills refill your spare ammo'], ['helm', 'Helmet', 'Your head is armoured too']],
  DEF: [['Assault', [0, 0, 0, 0]], ['Close range', [2, 0, 0, 1]], ['Breacher', [3, 1, 2, 4]], ['Support', [4, 0, 1, 2]], ['Sniper', [5, 1, 1, 3]]], BOTS: [0, 0, 1, 1, 2, 3, 4, 5], told: false, from: 'menu',
  get on() { return Game.state === 'play' && Game.mode === 'tdm' && !Modes.fixed && !!Game.me; },

  /* ----- what you saved: kept with what you wear, so it follows your account ----- */
  clean(k) { const M = [this.PRI, this.SEC, this.NADES, this.PERKS]; return Array.isArray(k) && M.every((m, i) => Number.isInteger(k[i]) && k[i] >= 0 && k[i] < m.length) ? k.slice(0, 4) : null; },
  get all() { const s = Mine.worn.kits || {}, L = Array.isArray(s.L) ? s.L : []; return { i: Number.isInteger(s.i) && s.i >= 0 && s.i < 5 ? s.i : 0, L: this.DEF.map(([n, k], i) => { const x = Array.isArray(L[i]) ? L[i] : []; return [typeof x[0] === 'string' && x[0].trim() ? x[0].slice(0, 14) : n, this.clean(x[1]) || k.slice()]; }) }; },
  get mine() { const a = this.all; return a.L[a.i][1]; },
  save(a) { Mine.set('kits', a); Account.touch(); },
  has: (e, id) => !!e.ld && Kits.PERKS[e.ld[3]][0] === id, quick(e) { return this.on && this.has(e, 'fast') ? 1.07 : 1; },

  /* ----- in a match ----- */
  give(e, mid) { // mid: a switch during a life, which must not hand back armour that was already lost
    const k = e.ld = e === Game.me ? this.mine : e.bot ? [pick(this.BOTS), Math.random() < .7 ? 0 : 1, pick([0, 1, 2]), pick([0, 1, 2, 3, 4])] : e.kt || this.DEF[0][1], n = this.has(e, 'nades') ? 2 : 1, N = { frag: 0, flash: 0, smoke: 0 }; for (const id of this.NADES[k[2]]) N[id] = n;
    const p = this.PRI[k[0]], s = this.SEC[k[1]]; e.w = { 1: newGun(p), 2: newGun(s), 4: N }; if (!mid) { e.armor = 100; e.born = Game.t; } e.helm = this.has(e, 'helm') ? 1 : 0; e.kit = 0; e.cur = p; e.last = s; e.lastW = p;
    if (mid) { e.reload = 0; e.scoped = false; e.spray = 0; e.next = Math.max(e.next, Game.t + .3); e.held = null; Game.hold(e); if (e === Game.me) Game.draw = 1; }
  },
  fresh(e, s = 10) { return e.alive && !!e.ld && Game.t - (e.born ?? -99) < s && !e.reload && [1, 2].every(i => e.w[i] && e.w[i].mag === G[e.w[i].id].mag) && this.stocked(e, e.ld); },
  stocked(e, k) { return ['frag', 'flash', 'smoke'].every(n => e.w[4][n] === (this.NADES[k[2]].includes(n) ? this.has({ ld: k }, 'nades') ? 2 : 1 : 0)); }, // none thrown yet
  choose(i) {
    const m = Game.me, a = this.all, now = this.fresh(m); a.i = i; this.save(a); Snd.click(1000, .3); UI.buyMenu(false); if (m.alive && m.ld && a.L[i][1].join() === m.ld.join()) return;
    if (now) { this.give(m, true); if (Net.client) Net.act('l'); } else UI.toast(`${a.L[i][0]} is ready for your next life`);
  },
  menu(on) { if (on && Game.phase === 'over') return; if (on) { UI.show('buy'); UI.buyList(); document.exitPointerLock && document.exitPointerLock(); } else { UI.show(''); UI.lock(); } M.l = false; },
  line(k) { return `${G[this.SEC[k[1]]].n}, ${this.NADES[k[2]].map(n => G[n].n.toLowerCase()).join(' and ')}`; },
  picker() {
    const a = this.all, m = Game.me; $('buy').querySelector('h2').textContent = 'Loadouts'; $('bcash').textContent = this.fresh(m) ? 'Switches right away' : 'Switches on your next life';
    $('blist').innerHTML = `<div class="kpick">${a.L.map(([n, k], i) => `<button data-kit="${i}" aria-pressed="${i === a.i}"><b>${esc(n)}</b>${Pad.shape(this.PRI[k[0]])}<strong>${G[this.PRI[k[0]]].n}</strong><span>${this.line(k)}</span><em>${this.PERKS[k[3]][1]}</em></button>`).join('')}</div>`;
  },

  /* ----- the lobby screen ----- */
  open(from = 'menu') { this.from = from; UI.show('kits'); this.draw(); this.box.scrollTop = 0; $('kidone').focus({ preventScroll: true }); },
  shut() { if (this.from === 'arms') Armory.open(); else { UI.show('menu'); UI.setup(); } },
  img: g => `<img alt="" data-g="${g}" data-k="${Armory.worn(g).key}">`,
  draw() {
    if (UI.screen !== 'kits') return; const a = this.all, [name, k] = a.L[a.i], row = (t, j, L, f, c) => `<h3>${t}</h3><div class="${c}" role="group" aria-label="${t}">${L.map((x, i) => `<button data-kset="${j}" data-v="${i}" aria-pressed="${k[j] === i}">${f(x)}</button>`).join('')}</div>`;
    const gun = g => `${this.img(g)}<b>${G[g].n}</b><span>${G[g].d}</span>`;
    $('kibody').innerHTML = `<div class="kslots" role="group" aria-label="Your loadouts">${a.L.map(([n, q], i) => `<button data-kslot="${i}" aria-pressed="${i === a.i}">${this.img(this.PRI[q[0]])}<b>${esc(n)}</b></button>`).join('')}</div><div class="kedit"><label for="kiname">Name<input id="kiname" type="text" maxlength="14" autocomplete="off" value="${esc(name)}"></label>`
      + row('Main weapon', 0, this.PRI, gun, 'kguns') + row('Sidearm', 1, this.SEC, gun, 'kguns') + row('Grenades', 2, this.NADES, L => `<b>${L.map(n => G[n].n).join(' and ')}</b>`, 'kopts') + row('Perk', 3, this.PERKS, p => `<b>${p[1]}</b><span>${p[2]}</span>`, 'kopts') + '</div>';
    for (const n of $('kibody').querySelectorAll('img')) { const u = Armory.pics[Armory.id(n)]; if (u) n.src = u; } clearTimeout(this.pt); this.paint();
  },
  paint() { const n = UI.screen === 'kits' && $('kibody').querySelector('img:not([src])'); if (!n) return; const k = Armory.id(n), P = Armory.pics; try { P[k] ||= Armory.shot(n.dataset.g, Armory.data(n.dataset.g, n.dataset.k), 400, 190); } catch (e) { P[k] = 'data:,'; } n.src = P[k]; this.pt = setTimeout(() => this.paint(), 0); },
  init() {
    const s = document.createElement('section'); s.id = 'kits'; s.className = 'scr over'; s.hidden = true; s.innerHTML = '<div class="paper"><header><h2>Loadouts</h2><p>You start Arcade matches with the one you pick here. Everyone carries a stim too.</p><button id="kidone" class="pri">Done</button></header><div id="kibody"></div></div>'; $('arms').after(s); this.box = s.firstElementChild;
    $('arclose').insertAdjacentHTML('beforebegin', '<button id="arkits">Loadouts</button>'); $('arkits').onclick = () => { Snd.click(); this.open('arms'); }; $('kidone').onclick = () => { Snd.click(); this.shut(); };
    s.addEventListener('click', e => { const b = e.target.closest('[data-kslot],[data-kset]'); if (!b) return; const a = this.all, t = b.dataset.kslot ? `[data-kslot="${b.dataset.kslot}"]` : `[data-kset="${b.dataset.kset}"][data-v="${b.dataset.v}"]`; if (b.dataset.kslot) a.i = +b.dataset.kslot; else a.L[a.i][1][+b.dataset.kset] = +b.dataset.v; this.save(a); Snd.click(); this.draw(); const n = s.querySelector(t); n && n.focus({ preventScroll: true }); });
    s.addEventListener('input', e => { if (e.target.id !== 'kiname') return; const a = this.all; a.L[a.i][0] = e.target.value.trim(); this.save(a); s.querySelector('.kslots [aria-pressed=true] b').textContent = this.all.L[a.i][0]; });
    $('setup').addEventListener('click', e => { if (e.target.id === 'kitopen') { Snd.click(); this.open(); } }); $('blist').addEventListener('click', e => { const b = e.target.closest('[data-kit]'); if (b && this.on) this.choose(+b.dataset.kit); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'kits') this.shut(); });
  },
};
{
  const w = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
  w(UI, 'init', go => { Kits.init(); go(); });
  w(Game, 'spawnEnt', (go, e, ...a) => { if (Kits.on && !Net.client) Kits.give(e); go(e, ...a); });
  w(Game, 'canBuy', (go, e) => !Kits.on && go(e)); w(Game, 'botBuy', (go, e) => { if (!Kits.on) go(e); });
  w(Reload, 'begin', (go, e, ...a) => { const t = go(e, ...a); return Kits.on && Kits.has(e, 'reload') ? e.rd = t * .75 : t; });
  w(Net, 'from', (go, e, p) => { e.kt = Kits.clean(p.presence && p.presence.kt); if (Net.client) e.ld = e.kt; go(e, p); });
  w(Net, 'did', (go, e, a) => { if (a[1] !== 'l') return go(e, a); const first = e.seat !== e.peer; /* they took over a bot, which had its own weapons */ if (Net.host && Kits.on && e.alive && (first || Kits.fresh(e, 14))) { Kits.give(e, true); if (first) { e.seat = e.peer; e.armor = 100; e.born = Game.t; } } });
  w(UI, 'killed', (go, ...a) => { go(...a); const m = Game.me; if (Kits.on && m.alive && Kits.has(m, 'ammo')) for (const s of [1, 2]) if (m.w[s]) m.w[s].res = Math.max(m.w[s].res, G[m.w[s].id].res); });
  w(UI, 'respawned', go => { go(); const m = Game.me; if (!Kits.on) return; if (Net.client) { const k = Kits.mine; m.born = Game.t; if ([1, 2].every(s => m.w[s] && m.w[s].id === Kits[s < 2 ? 'PRI' : 'SEC'][k[s - 1]]) && Kits.stocked(m, k) && !m.helm === !Kits.has({ ld: k }, 'helm')) { m.ld = k; m.cur = Game.best(m); m.held = null; Game.hold(m); } else { Kits.give(m, true); Net.act('l'); } } if (!Kits.told) { Kits.told = true; UI.toast(TOUCH ? 'Tap Loadout to change your weapons' : 'Press B to change your loadout'); } });
  w(UI, 'buyMenu', (go, on) => Kits.on ? Kits.menu(on) : go(on)); w(UI, 'buyList', go => { if (Kits.on) Kits.picker(); else { $('buy').querySelector('h2').textContent = 'Buy'; go(); } });
  w(UI, 'onMatch', (go, ...a) => { const r = go(...a); $('t-buy').lastChild.textContent = Kits.on ? 'Loadout' : 'Buy'; return r; });
  w(UI, 'setup', go => { go(); if (Opt.mode === 'bomb' || Modes.gives(Opt.mode)) return; const a = Kits.all; $('setup').insertAdjacentHTML('afterbegin', `<div class="fs" role="group" aria-label="Loadout"><span class="lg" aria-hidden="true">Loadout</span><div class="seg"><button type="button" id="kitopen">${esc(a.L[a.i][0])}</button></div></div>`); });
}
