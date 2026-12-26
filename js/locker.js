/* Scrap you have earned, and the locker where you put on what you own. */
const Bank = {
  state: 'load', wallet: 0, uid: null, owner: false, write: false, walletOk: false,
  local: Object.assign({ earned: 0 }, store.get('shop', {})), saveLocal() { store.set('shop', this.local); }, // 'shop' is the old name of this save
  async init() {
    if (!window.claude || !claude.use) return Cloud.start(); const slow = setTimeout(() => this.state === 'load' && this.set('slow'), 10000), dead = () => { clearTimeout(slow); this.write = false; this.set('off'); };
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (db) Review.connect(db, 'config'); if (!db || !user) return dead(); const uid = await user.id(); if (!uid || await user.can('data.write') === false) return dead(); this.connect(db, uid, await user.isOwner() === true, dead, slow);
    } catch (e) { dead(); }
  },
  connect(db, uid, boss, dead, slow) { // db: claude.ai's, or Firestore outside it
    this.db = db; this.uid = uid; this.write = true;
    db.collection('data/users/' + this.uid).onSnapshot(s => { let packs = null; for (const d of s.docs) { const v = d.data() || {}; if (d.id === 'wheel') packs = v; else if (d.id === 'wallet') this.wallet = Math.round(cNum(v.earned, 0, 1e7, 0)); } if (s.metadata.fromCache && !this.walletOk) return; const first = !this.walletOk; if (first) { this.walletOk = true; Account.owner(this.uid, Cloud.live && s.docs.some(d => d.id === 'acct')); this.owner = boss; clearTimeout(slow); this.set('on'); this.flush(); } if (packs || Packs.got.length) Packs.sync(packs || {}); if (first) { if (boss) Packs.all(); Account.load(s.docs); } this.show(); }, dead);
  },
  set(s) { if (this.state === s) return; this.state = s; this.show(); Packs.draw(); },
  show() { const n = Lobby.on && $('who').children[1]; if (n) n.textContent = `${this.balance} Scrap`; if (UI.screen === 'packs') $('wbal').textContent = `${this.balance} Scrap to spend`; },
  get balance() { return Math.max(0, START + this.wallet + this.local.earned - Packs.spent); },
  earn(n) { this.local.earned += n; this.saveLocal(); this.flush(); },
  async flush() { const n = this.local.earned; if (!this.write || !this.walletOk || !n || this.flushing) return; this.flushing = true; try { const ref = this.db.doc('data/users/' + this.uid + '/wallet'), s = await ref.get(), was = s.exists ? cNum(s.data().earned, 0, 1e7, 0) : 0; await ref.set({ earned: was + n }); this.wallet = was + n; this.local.earned -= n; this.saveLocal(); } catch (e) { this.denied(e); } this.flushing = false; this.show(); },
  denied(e) { if (e && ['invalid_argument', 'permission-denied'].includes(e.code)) { this.write = false; this.set('off'); } },
};
const Locker = {
  kind: 'all', pics: {}, backs: {},
  wear(key) {
    const i = Mine.find(key); if (!i) return; Mine.sure = null; if (i.prize) { Packs.use(i.prize.id); return this.fill(); }
    if (i.kind === 'gun') { const g = UI.cfg.guns ||= {}; if (Mine.on(i)) { delete g[i.gun]; Mine.set(i.gun, null); } else { g[i.gun] = cloneCfg(i.data); Mine.set(i.gun, key); } }
    else { const guns = UI.cfg.guns || {}; UI.cfg = Object.assign(cloneCfg(DEFAULTS[i.data.body === 'female' ? 'female' : 'male']), cloneCfg(i.data)); UI.cfg.paint = Object.assign(blankPaint(), UI.cfg.paint); UI.cfg.guns = guns; Mine.set('char', key); }
    UI.rebuild(); Snd.click(); this.fill(); Account.touch();
  },
  open() { UI.show('locker'); Mine.sure = null; this.draw(); },
  draw() { $('lkbody').innerHTML = `<div class="lkbar"><div class="seg">${[['all', 'All'], ['char', 'Characters']].map(([v, t]) => `<button data-lk="kind" data-v="${v}" aria-pressed="${this.kind === v}">${t}</button>`).join('')}</div><div class="acts"><button data-lk="arms">Weapons</button><button data-lk="packs">Open crates</button><button data-lk="shop">Shop</button></div></div><div id="shgrid" class="shgrid"></div>`; this.fill(); },
  fill() {
    if (UI.screen !== 'locker' || !$('shgrid')) return;
    $('shgrid').innerHTML = Mine.list().filter(i => this.kind === 'all' || i.kind === this.kind).map(i => { const on = Mine.on(i), id = i.key + !!this.backs[i.key]; return `<div class="item${on ? ' on' : ''}"${i.prize ? ` style="--r:${RCOL[i.prize.r]}"` : ''}><button class="pic" data-lk="flip" data-v="${i.key}" aria-label="See the other side of ${esc(i.name)}"><img alt="" data-pic="${i.key}" ${this.pics[id] ? `src="${this.pics[id]}"` : ''}></button>${i.prize ? `<em class="rar">${i.prize.r}</em>` : ''}<b>${esc(i.name)}</b><span>${i.kind === 'gun' ? esc(G[i.gun].n) : 'Character'}</span>${i.prize && Review.tag(i.prize) ? `<u>${Review.tag(i.prize)}</u>` : ''}${on && i.kind === 'char' ? '<button disabled>Wearing it</button>' : `<button data-lk="wear" data-v="${i.key}">${on ? 'Take off' : i.kind === 'gun' ? 'Equip' : 'Wear'}</button>`}${i.base === 2 && !on ? `<button data-lk="bin" data-v="${i.key}">${Mine.sure === i.key ? 'Delete for good?' : 'Delete'}</button>` : ''}</div>`; }).join('') || '<p class="note">No weapon skins yet. Get one from a crate or the shop.</p>';
    clearTimeout(this.pt); this.paint();
  },
  paint() { const n = document.querySelector('#shgrid img:not([src])'); if (!n || UI.screen !== 'locker') return; const k = n.dataset.pic, b = !!this.backs[k], id = k + b; if (!this.pics[id]) { const i = Mine.find(k), late = i && i.kind === 'char' && picsWait(i.data); if (late) return void late.then(() => this.paint()); try { this.pics[id] = i.kind === 'gun' ? Pics.gun(i.gun, i.data, b) : Pics.char(i.data, b); } catch (e) { this.pics[id] = 'data:,'; } } n.src = this.pics[id]; this.pt = setTimeout(() => this.paint(), 0); },
  bind() {
    Armory.bind(); $('locker').addEventListener('click', e => { const b = e.target.closest('[data-lk]'); if (!b) return; const v = b.dataset.v, k = b.dataset.lk; if (k === 'packs') return Packs.open(); if (k === 'shop') return Shop.open(); if (k === 'arms') return Armory.open(); if (k === 'kind') { this.kind = v; return this.draw(); } if (k === 'flip') { this.backs[v] = !this.backs[v]; return this.fill(); } k === 'wear' ? this.wear(v) : Mine.bin(v); }); $('lkclose').onclick = () => UI.show('menu'); $('mine').onclick = () => { Snd.click(); this.open(); };
  },
};
