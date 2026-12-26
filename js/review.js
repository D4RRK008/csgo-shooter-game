/* Every crate, shop and battle pass item, for the game's owner to sort: in the game, waiting, taken out or deleted.
   add  in the crates, the shop or the battle pass for everyone
   wait new, made with wait: 1. Nobody has it but the owner, who can already use it from the Locker
   out  taken out: nobody new can get it, players who have it keep it, and the owner still has it
   del  gone for everyone
   The choices are one shared record everyone reads and only the owner can write:
   config/skins on claude.ai, game/skins in Firestore: { s: { <prize id>: 'add', 'out' or 'del' } }. An item with no choice is in the game, or waiting if it is new. */
const Review = {
  all: [], s: {}, tab: 'wait', kind: 'all', sel: null, msg: '', err: '', sure: '', busy: false, db: null, path: '', ready: false,
  TABS: { add: 'In the game', wait: 'Waiting', out: 'Taken out', del: 'Deleted' }, KINDS: { all: 'All', char: 'Characters', gun: 'Weapons', more: 'Other items' },
  at(p) { return this.s[p.id] || (p.wait ? 'wait' : 'add'); }, of(k) { return this.all.filter(p => setOf(p) !== 'old' && this.at(p) === k); }, get n() { return this.of('wait').length; },
  clean(s) { const o = {}; for (const p of this.all) if (s && ['add', 'out', 'del'].includes(s[p.id])) o[p.id] = s[p.id]; return o; },
  take() { this.all = PRIZES.slice(); this.s = this.clean(store.get('newskins', {})); this.fit(); },
  fit() { // PRIZES holds what this player may have, in its first order. off: nobody new can get it
    const sig = () => PRIZES.map(p => p.id + (p.off ? '-' : '')).join(), was = sig(); for (const p of this.all) p.off = this.at(p) !== 'add'; PRIZES.length = 0; PRIZES.push(...this.all.filter(p => { const a = this.at(p); return a === 'add' || a === 'out' || a === 'wait' && Bank.owner; })); Pass.L = null; return sig() !== was;
  },
  strip() { if (this.ready) for (const p of this.of('del')) if (this.on(p)) this.off(p); }, // nobody goes on wearing a deleted item
  apply(s) {
    this.s = this.clean(s); store.set('newskins', this.s); const moved = this.fit(); this.strip();
    if (moved) { const q = PRIZES.find(p => p.id === Packs.sel); if (!q || q.off) Packs.sel = ''; if (!PRIZES.some(p => p.id === Packs.shown)) Packs.shown = null; if (Bank.owner && Bank.walletOk) Packs.all(); Packs.draw(); Pass.badge(); Pass.draw(); Locker.fill(); Armory.draw(); Profile.draw(); } this.draw();
  },
  connect(db, path) { // everyone follows the owner's choices, signed in or not
    if (this.db) return; this.db = db; this.path = path;
    try { db.collection(path).onSnapshot(q => { const d = q.docs.find(d => d.id === 'skins'); if (!d && q.metadata && q.metadata.fromCache) return; this.ready = true; this.err = ''; this.apply(d ? (d.data() || {}).s : {}); }, e => { this.ready = false; this.err = this.why(e); this.draw(); }); } catch (e) { this.err = this.why(e); }
  },
  why(e) { return Cloud.live && e && e.code === 'permission-denied' ? 'Firebase is refusing this. Publish the newest rules from firestore.rules in your Firebase console, then reload the page.' : "Can't reach the saved list right now. Check your internet and reload the page."; },
  where: p => setOf(p) === 'bp' ? 'battle pass' : crate(p) ? setOf(p) === 'x' ? 'Christmas CUMMANDERS crate' : 'weapon crate' : `shop (${Shop.of(p).n})`,
  async set(p, v) { // v: 'add', 'out' or 'del'
    if (this.busy || !Bank.owner || !this.db) return; const was = this.at(p); this.msg = '';
    if (was === 'add' && (setOf(p) === 'bp' || crate(p)) && this.of('add').filter(q => setOf(q) === setOf(p) && crate(q) === crate(p)).length < 2) { this.sure = ''; this.msg = `${p.n} is the last item in the ${this.where(p)}. Add another one there first.`; return this.draw(); }
    if (v === 'del' && was !== 'wait' && this.sure !== p.id) { this.sure = p.id; this.msg = 'This takes it away from every player who has it. Press again to delete it.'; return this.draw(); }
    this.sure = ''; this.busy = true; const L = this.list(), i = L.indexOf(p); this.draw();
    try {
      const ref = this.db.doc(this.path + '/skins'), d = await ref.get(), s = this.clean(d.exists && (d.data() || {}).s); if (v === 'add' && !p.wait) delete s[p.id]; else s[p.id] = v; await ref.set({ s });
      this.err = ''; this.sel = (L[i + 1] || L[i - 1] || p).id; this.apply(s); this.msg = v === 'add' ? `${p.n} is in the game. Everyone can get it from the ${this.where(p)}.` : v === 'del' ? `${p.n} is deleted. You can still bring it back from Deleted.` : `${p.n} is out of the ${this.where(p)}. You still have it, and so do players who already got it.`; Snd.jingle(v === 'add');
    } catch (e) { this.msg = this.why(e); }
    this.busy = false; this.draw(); const b = $('rvact').querySelector('button') || $('rvtabs').querySelector('[aria-pressed=true]'); if (b && UI.screen === 'review') b.focus({ preventScroll: true });
  },
  on(p) { return Packs.on(p); },
  off(p) {
    if (!this.on(p)) return; if (p.k === 'gun') delete UI.cfg.guns[FX[p.id].gun].fx; else if (p.k === 'char') { const g = UI.cfg.guns, f = UI.cfg.body === 'female'; UI.cfg = Object.assign(cloneCfg(DEFAULTS[f ? 'female' : 'male']), { paint: blankPaint(), guns: g || {} }); Mine.set('char', f ? '@female' : '@male'); } else { Packs.eq[p.k] = null; return Packs.save(); }
    UI.rebuild(); Account.touch();
  },
  wear(p) { const on = this.on(p); on ? this.off(p) : Packs.use(p.id); this.msg = on ? `${p.n} is off.` : ['gun', 'char'].includes(p.k) ? `${p.n} is on. It works in every match, and it is in your Locker.` : `${p.n} is on. It is in your Profile.`; this.draw(); },
  odds(p) { const L = PRIZES.filter(q => !q.off && crate(q) && setOf(q) === setOf(p) && q !== p); return p.o / (L.reduce((a, q) => a + q.o, 0) + p.o) * 100; },
  list() { const O = ['Mythic', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common']; return this.of(this.tab).filter(p => this.kind === 'all' || (['gun', 'char'].includes(p.k) ? p.k : 'more') === this.kind).sort((a, b) => O.indexOf(a.r) - O.indexOf(b.r)); }, // rarest first
  tag(p) { const a = this.at(p); return !Bank.owner || a === 'add' ? '' : a === 'wait' ? 'Not in the game yet' : 'Taken out'; },
  open() { if (!Bank.owner) return; this.msg = this.sure = ''; if (!this.of(this.tab).length) this.tab = 'add'; UI.show('review'); this.draw(); $('rvlist').scrollTop = 0; },
  draw() {
    const go = $('goreview'); go.hidden = !Bank.owner; go.innerHTML = `All skins${this.n ? `<em>${this.n}</em>` : ''}`; if (UI.screen !== 'review') return; const L = this.list(), p = L.find(p => p.id === this.sel) || L[0]; this.sel = p ? p.id : null; if (this.sure !== this.sel) this.sure = '';
    $('rvtabs').innerHTML = Object.keys(this.TABS).map(k => `<button data-rt="${k}" aria-pressed="${k === this.tab}">${this.TABS[k]} (${this.of(k).length})</button>`).join(''); $('rvkinds').innerHTML = Object.keys(this.KINDS).map(k => `<button data-rk="${k}" aria-pressed="${k === this.kind}">${this.KINDS[k]}</button>`).join('');
    $('rvshow').hidden = !p; $('rvnone').hidden = !!p; $('rvnone').textContent = this.of(this.tab).length ? 'None of these here.' : { wait: 'No new skins are waiting. The next ones made for the game show up here first.', add: 'Nothing is in the game right now.', out: 'Nothing here. Skins you take out show up here.', del: 'Nothing here. Skins you delete show up here, in case you change your mind.' }[this.tab];
    if (p) {
      const dis = this.busy || !this.ready ? 'disabled' : '', a = this.at(p), src = Packs.pic(p, true), del = `<button data-rv="del" class="${this.sure === p.id ? 'pri' : ''}" ${dis}>${this.sure === p.id ? 'Delete for everyone?' : 'Delete'}</button>`; $('rvshow').style.setProperty('--r', RCOL[p.r]);
      $('rvpic').className = p.k; $('rvpic').alt = p.n; if ($('rvpic').getAttribute('src') !== src) $('rvpic').src = src; $('rvinfo').innerHTML = `<b>${esc(p.n)}</b><span class="rar">${p.r}</span><p>${esc(p.d)}</p><p class="note">${setOf(p) === 'bp' ? 'Battle pass' : crate(p) ? `${setOf(p) === 'x' ? 'Christmas crate' : 'Weapon crate'}, ${this.odds(p).toFixed(2)}% chance${Shop.of(p).solo ? '' : `. Shop: ${esc(Shop.of(p).n)}`}` : `Shop: ${esc(Shop.of(p).n)}`}</p>`;
      $('rvact').innerHTML = (a === 'add' ? `<button data-rv="out" ${dis}>Take out</button>${del}` : a === 'del' ? `<button class="pri" data-rv="add" ${dis}>Add back</button>` : `<button class="pri" data-rv="add" ${dis}>${a === 'wait' ? 'Add to the game' : 'Add back'}</button>${del}`) + (a !== 'del' && p.k !== 'scrap' ? `<button data-rw="1">${this.on(p) ? 'Take off' : p.k === 'char' ? 'Wear' : 'Equip'}</button>` : '') + (matchMedia('(prefers-reduced-motion:reduce)').matches ? '' : '<button data-ro="1">See it open</button>');
    }
    const box = $('rvlist'), y = box.scrollTop; box.innerHTML = L.map(q => `<li><button data-rs="${q.id}" aria-pressed="${q === p}" style="--r:${RCOL[q.r]}"><img alt="" data-rp="${q.id}" class="${q.k}" ${(Pass.pics || {})[q.id] ? `src="${Pass.pics[q.id]}"` : ''}><b>${esc(q.n)}</b><span>${q.r}</span></button></li>`).join(''); box.scrollTop = y;
    $('rvmsg').textContent = this.err || (!this.ready ? 'Loading your choices.' : this.msg); clearTimeout(this.pt); this.paint();
  },
  paint() { // small pictures, one at a time
    const m = UI.screen === 'review' && document.querySelector('#rvlist img:not([src])'); if (!m) return; const p = this.all.find(p => p.id === m.dataset.rp), late = p.k === 'char' && picsWait(CHARS[p.id].make()); if (late) return void late.then(() => this.paint());
    try { m.src = (Pass.pics ||= {})[p.id] = Pass.pic(p); } catch (e) { m.src = 'data:,'; } this.pt = setTimeout(() => this.paint(), 0);
  },
  bind() {
    $('goreview').onclick = () => { if (Packs.busy) return; Snd.click(); this.open(); }; $('rvclose').onclick = () => { Packs.sel = ''; Packs.open(); };
    $('review').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || this.busy) return; const d = b.dataset, p = this.all.find(p => p.id === this.sel), k = ['rt', 'rk', 'rs'].find(k => d[k]);
      if (k) { Snd.click(); this.msg = this.sure = ''; this[{ rt: 'tab', rk: 'kind', rs: 'sel' }[k]] = d[k]; this.draw(); if (k !== 'rs') $('rvlist').scrollTop = 0; const n = $('review').querySelector(`[data-${k}="${d[k]}"]`); if (n) n.focus({ preventScroll: true }); }
      if (!p) return; if (d.rv) this.set(p, d.rv); if (d.rw) this.wear(p); if (d.ro) Opening.play(p, () => Snd.jingle(true), true);
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'review' && !Opening.on) $('rvclose').onclick(); });
  },
};
{
  const was = Packs.bind, show = Bank.show, all = Packs.all, load = Account.load; Packs.bind = function () { Review.bind(); was.call(this); Review.draw(); };
  Bank.show = function () { show.call(this); if ($('goreview').hidden === !!this.owner) Review.draw(); }; Packs.all = function () { Review.fit(); all.call(this); }; // the owner's Locker holds the waiting ones too
  Account.load = async function (...a) { const r = await load.apply(this, a); Review.strip(); return r; };
}

/* Skins waiting for the owner. Each one is a normal prize with wait: 1. */
finish('venom', 'kite', 'Toxic Kite', '#10240f', 90, { k: '#17201a', t: '#17201a', s: '#c9f24a' }, p => isC(p, 'd') || isC(p, 'a') ? 'c' : '', `
vec3 q = p * vec3(26., 20., 26.) + vec3(0., uT * .16, 0.); float n = vn(q + vn(q * 1.7) * 1.8), m = vn(p * 74. + vec3(0., uT * .5, 0.)); float ooze = smoothstep(.5, .56, n), rim = smoothstep(.07, .0, abs(n - .53));
c = mix(#161c18, #232c25, vn(p * 60.)); vec3 g = mix(#2f9e12, #c6ff2e, smoothstep(.55, .85, n + m * .16)); c = mix(c, g, ooze); c = mix(c, #0a120a, rim * .75); c = mix(c, #f4ffc4, ooze * smoothstep(.8, .86, m)); fGlow = g * ooze * (.42 + .16 * sin(uT * 2. + p.z * 30.));`);
PRIZES.push({ id: 'venom', n: 'Toxic Kite', r: 'Rare', o: 2.5, k: 'gun', d: 'Kite Carbine with glowing green ooze that slides over black metal', wait: 1 });
Review.take();
