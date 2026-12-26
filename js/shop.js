/* The shop: skin bundles. A bundle is a character with what goes with it: weapon skins, a calling card, a banner and so on.
   Bundles cost Scrap, which is earned by playing and can't be bought. You only pay for the parts you don't own yet.
   Weapon skins also come out of crates (packs.js). Everything else, apart from the battle pass, is only here.
   A bundle shows the parts that are in the game, so one made of waiting skins stays hidden until the owner adds them (review.js).
   Anything that is in no bundle gets one of its own, so nothing is ever out of reach. */
const Shop = {
  COST: { Mythic: 450, Legendary: 300, Epic: 180, Rare: 90, Uncommon: 60, Common: 40 }, RANK: ['Mythic', 'Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'], TABS: { main: 'Bundles', x: 'Christmas CUMMANDERS' },
  SETS: [
    ['abyss', 'Heart of the Abyss', 'main', ['nerezza', 'abyss', 'fang']],
    ['clown', 'Killer Clown', 'main', ['giggles', 'laugh', 'punch']],
    ['hunt', "Harrow's Hunt", 'main', ['harrow', 'mark', 'chop', 'hban', 'redmoon']],
    ['velvet', 'Velvet Requiem', 'main', ['vykron', 'velvet', 'vcross', 'vrose', 'tagrose']],
    ['ghost', 'Wraith Patrol', 'main', ['wraith', 'wasp', 'wcard', 'wban', 'wpfp']],
    ['night', 'Nocturne', 'main', ['noct', 'moon', 'rose', 'bat']],
    ['swim', 'Midnight Swim', 'main', ['babe', 'tide', 'flutter']],
    ['shore', 'Shore Patrol', 'main', ['marina', 'breeze', 'ssun', 'sheart', 'tagheart']],
    ['foxfire', 'Foxfire', 'main', ['kiko', 'spirit']],
    ['taffy', 'Sweet and Shaggy', 'main', ['taffy', 'softie']],
    ['reef', 'Reef Diver', 'main', ['calypso', 'reef', 'breaker', 'reefcard', 'reeftile']],
    ['title', 'Title Fight', 'main', ['champ', 'volt', 'molten']],
    ['erupt', 'Eruption', 'main', ['erupt', 'skull']],
    ['tinsel', "Tinsel's Workshop", 'x', ['tinsel', 'silent', 'xcane', 'ptins', 'nice']],
    ['court', 'Winter Court', 'x', ['eira', 'polar', 'icicle', 'xaur', 'peira']],
    ['grim', 'Naughty List', 'x', ['grim', 'coal', 'pgrim', 'naughty']],
    ['ruby', 'Red Nose Ruby', 'x', ['ruby', 'mint', 'xsleigh', 'sleigh']],
    ['merry', 'Mrs Claus at Home', 'x', ['merry', 'knit', 'xfire']],
    ['yuki', 'Yuki Claus', 'x', ['yuki', 'wrap', 'xlights']],
    ['ginger', 'Gingerbread Guard', 'x', ['crumbs', 'bread', 'pcrumb']],
    ['claus', 'Sergeant Claus', 'x', ['claus', 'tagho']],
    ['walnut', 'Captain Walnut', 'x', ['walnut', 'xvill']],
    ['snow', 'Snow Day', 'x', ['slush', 'drift', 'xsnow', 'tagflake']],
  ].map(([id, n, set, items]) => ({ id, n, set, items })),
  set: 'main', sel: null, item: null, sure: false, msg: '', art: {},
  parts(b) { return b.items.map(id => PRIZES.find(p => p.id === id)).filter(p => p && !p.off); },
  of(p) { return this.SETS.find(b => b.items.includes(p.id)) || { id: '1-' + p.id, n: p.n, set: setOf(p), items: [p.id], solo: true }; }, // the bundle an item is in
  sold: p => !crate(p) && ['main', 'x'].includes(setOf(p)), top(b) { return Math.min(...this.parts(b).map(p => this.RANK.indexOf(p.r))); },
  get all() { return [...this.SETS, ...PRIZES.filter(p => !p.off && this.sold(p)).map(p => this.of(p)).filter(b => b.solo)].filter(b => this.parts(b).length); },
  list() { return this.all.filter(b => b.set === this.set).sort((a, b) => this.top(a) - this.top(b)); }, // rarest first
  miss(b) { return this.parts(b).filter(p => !Packs.has(p.id)); }, price(b) { return this.miss(b).reduce((a, p) => a + this.COST[p.r], 0); },
  open(id) { const b = id && this.all.find(b => b.items.includes(id)); if (b) { this.set = b.set; this.sel = b.id; } this.item = null; this.sure = false; this.msg = ''; UI.show('shop'); this.draw(); const n = document.querySelector('#splist [aria-pressed=true]'); b && n ? n.scrollIntoView({ block: 'nearest' }) : $('splist').scrollTop = 0; },
  buy(b) {
    const L = this.miss(b), c = this.price(b); if (!L.length) return; this.msg = '';
    if (Bank.state === 'load' || Bank.write && !Bank.walletOk) { this.msg = 'Still loading your Scrap. Try again in a moment.'; return this.draw(); }
    if (Bank.balance < c) { this.sure = false; this.msg = `You need ${c - Bank.balance} more Scrap. Finish a match to get some.`; return this.draw(); }
    if (!this.sure) { this.sure = true; return this.draw(); }
    this.sure = false; Packs.got.push(...L.map(p => p.id)); Packs.paid += c; Packs.save(); this.msg = 'It is all yours. Characters and weapon skins are in your Locker, the rest is in your Profile.'; $('splive').textContent = `You got ${L.map(p => p.n).join(', ')}`; Snd.jingle(true); Bank.show(); Packs.draw(); $('spshow').classList.add('new'); setTimeout(() => $('spshow').classList.remove('new'), 900);
  },
  outfit(b) { const seen = {}; return this.parts(b).filter(p => { const k = p.k === 'gun' ? FX[p.id].gun : p.k; return !seen[k] && (seen[k] = true); }); }, // one of each kind, as you can't show two banners at once
  wear(b) { for (const p of this.outfit(b)) if (Packs.has(p.id) && !Packs.on(p)) Packs.use(p.id); this.msg = 'You are wearing the whole bundle.'; this.draw(); },
  cut(p) { // a character or weapon on a clear background
    if (this.art[p.id]) return this.art[p.id]; if (p.k === 'char') { const a = buildAvatar(CHARS[p.id].make()); a.root.rotation.y = Math.PI - .4; poseAvatar(a, 0, { speed: 0, idle: true }); const u = Pics.render(a.root, 560, 640, 3.6, 1.06, null); a.dispose(); return this.art[p.id] = u; }
    const f = FX[p.id], b = gunBox(f.gun), g = new THREE.Group(), m = gunMesh(f.gun, '#c8321f', { c: {}, p: null, fx: p.id }); m.position.set(0, -(b.y0 + b.y1) / 2, -(b.z0 + b.z1) / 2); g.add(m); g.scale.setScalar(Math.min(2.3 / (b.z1 - b.z0), 6.4) * (f.fit || 1)); g.rotation.y = -Math.PI / 2 + .32; g.rotation.x = .08; return this.art[p.id] = Pics.render(g, 640, 320, 2.7, 0, null);
  },
  draw() {
    if (UI.screen !== 'shop') return; const L = this.list(), b = L.find(b => b.id === this.sel) || L[0]; $('spbal').textContent = `${Bank.balance} Scrap to spend`;
    $('sptabs').innerHTML = Object.keys(this.TABS).map(k => `<button data-st="${k}" aria-pressed="${k === this.set}">${this.TABS[k]}</button>`).join(''); $('spshow').hidden = !b; if (!b) { $('splist').innerHTML = '<li>Nothing is for sale here right now.</li>'; return; }
    if (this.sel !== b.id) { this.sel = b.id; this.item = null; } const P = this.parts(b), one = P.find(p => p.id === this.item), M = this.miss(b), c = this.price(b), hero = one ? [one] : P.some(p => ['char', 'gun'].includes(p.k)) ? P.filter(p => ['char', 'gun'].includes(p.k)) : P, all = this.outfit(b).every(p => Packs.on(p)), rar = this.RANK[one ? this.RANK.indexOf(one.r) : this.top(b)];
    $('spshow').style.setProperty('--r', RCOL[rar]); const pic = p => `<img class="${p.k}" alt="${esc(p.n)}" ${['char', 'gun'].includes(p.k) ? this.art[p.id] ? `src="${this.art[p.id]}"` : `data-cut="${p.id}"` : `src="${Packs.pic(p, true)}"`}>`, C = hero.filter(p => p.k === 'char'), G = hero.filter(p => p.k !== 'char'), sig = hero.map(p => p.id).join();
    if (this.sig !== sig) { this.sig = sig; $('sphero').className = C.length && G.length ? 'both' : ''; $('sphero').innerHTML = C.map(pic).join('') + (G.length ? `<div>${G.slice(0, 3).map(pic).join('')}</div>` : ''); }
    $('spinfo').innerHTML = `<b>${esc(one ? one.n : b.n)}</b><span class="rar">${rar}</span><p>${esc(one ? one.d : P.length === 1 ? P[0].d : `${P.length} items: ${this.words(P)}.`)}</p>`;
    $('spact').innerHTML = M.length ? `<button class="pri big" data-sb="buy">${this.sure ? `Press again to pay ${c} Scrap` : `Buy for ${c} Scrap`}</button>${this.sure ? '<button data-sb="no">Cancel</button>' : ''}` : `<button class="pri big" data-sb="wear" ${all ? 'disabled' : ''}>${all ? 'Wearing the full bundle' : 'Wear the full bundle'}</button>`;
    $('spmsg').textContent = this.msg || (M.length && M.length < P.length ? `You own ${P.length - M.length} of ${P.length}, so you only pay for the rest.` : '');
    $('spitems').innerHTML = P.map(p => { const own = Packs.has(p.id); return `<li style="--r:${RCOL[p.r]}"><button data-si="${p.id}" aria-pressed="${p === one}"><img alt="" class="${p.k}" ${this.small(p)}><span><b>${esc(p.n)}</b><em>${p.r} ${{ char: 'character', gun: 'weapon skin', card: 'calling card', banner: 'banner', pfp: 'picture', spray: 'spray', title: 'title' }[p.k]}</em></span></button>${own ? Packs.equip(p) : ''}</li>`; }).join('');
    $('splist').innerHTML = L.map(q => { const T = this.parts(q), f = T.find(p => p.k === 'char') || T[0], n = this.miss(q).length, r = this.RANK[this.top(q)]; return `<li><button data-ss="${q.id}" aria-pressed="${q === b}" style="--r:${RCOL[r]}"><img alt="" class="${f.k}" ${this.small(f)}><b>${esc(q.n)}</b><span>${r}, ${T.length} ${T.length === 1 ? 'item' : 'items'}</span><em>${n ? `${this.price(q)} Scrap` : 'Owned'}</em></button></li>`; }).join('');
    clearTimeout(this.pt); this.paint();
  },
  words(P) { const N = { char: ['character', 'characters'], gun: ['weapon skin', 'weapon skins'], card: ['calling card', 'calling cards'], banner: ['banner', 'banners'], pfp: ['picture', 'pictures'], spray: ['spray', 'sprays'], title: ['title', 'titles'] }, L = Object.keys(N).map(k => [P.filter(p => p.k === k).length, N[k]]).filter(q => q[0]).map(([n, w]) => `${n} ${w[n > 1 ? 1 : 0]}`); return L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0]; },
  small(p) { const u = (Pass.pics || {})[p.id]; return u ? `src="${u}"` : `data-sm="${p.id}"`; },
  paint() { // pictures, one at a time, the big ones first
    if (UI.screen !== 'shop') return; const m = document.querySelector('#sphero img[data-cut]') || document.querySelector('#shop img[data-sm]'); if (!m) return; const big = m.dataset.cut, id = big || m.dataset.sm, p = PRIZES.find(p => p.id === id), late = p && p.k === 'char' && picsWait(CHARS[id].make()); if (late) return void late.then(() => this.paint());
    let u = 'data:,'; try { u = big ? this.cut(p) : (Pass.pics ||= {})[id] = Pass.pic(p); } catch (e) { } for (const n of document.querySelectorAll(big ? `#sphero [data-cut="${id}"]` : `#shop [data-sm="${id}"]`)) { n.src = u; n.removeAttribute(big ? 'data-cut' : 'data-sm'); } this.pt = setTimeout(() => this.paint(), 0);
  },
  bind() {
    $('goshop').onclick = () => { Snd.click(); this.open(); }; $('spclose').onclick = () => UI.show('menu');
    $('shop').addEventListener('click', e => {
      const n = e.target.closest('button'); if (!n || n.id === 'spclose') return; const d = n.dataset, b = this.all.find(b => b.id === this.sel), k = ['st', 'ss', 'si', 'sb', 'use'].find(k => d[k]); if (!k) return; if (d.sb !== 'buy') this.sure = false; if (k !== 'sb') { this.msg = ''; Snd.click(); }
      if (k === 'st') { this.set = d.st; this.sel = this.item = null; this.draw(); $('splist').scrollTop = 0; } if (k === 'ss') { this.sel = d.ss; this.item = null; this.draw(); $('spside').scrollTop = 0; if (innerWidth < 760 && innerHeight > 560) $('spbody').scrollTop = 0; } if (k === 'si') { this.item = this.item === d.si ? null : d.si; this.draw(); } if (k === 'use') { Packs.use(d.use); this.draw(); }
      if (k === 'sb') d.sb === 'buy' ? this.buy(b) : d.sb === 'wear' ? this.wear(b) : this.draw(); const f = $('shop').querySelector(`[data-${k}="${d[k]}"]:not(:disabled)`) || $('spact').querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true });
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'shop') UI.show('menu'); });
  },
};
{
  // how often each weapon skin comes out of its crate. Each crate adds up to 100, and the Magma Rook 74 is the hardest to get
  const O = { main: { Mythic: 1, Legendary: 2.75, Epic: 9, Rare: 9, Uncommon: 11 }, x: { Mythic: 2, Legendary: 5, Epic: 10, Rare: 14, Uncommon: 20 } }; for (const p of PRIZES) if (crate(p)) p.o = p.id === 'lava' ? .5 : O[setOf(p)][p.r]; PRIZES.find(p => p.id === 'scrap').s = 'old'; // Scrap used to be a pack item. Players who got it keep it
  const bind = Packs.bind, draw = Packs.draw, show = Bank.show; Packs.bind = function () { Shop.bind(); bind.call(this); }; Packs.draw = function (...a) { const r = draw.apply(this, a); Shop.draw(); return r; }; Bank.show = function (...a) { const r = show.apply(this, a); if (UI.screen === 'shop') $('spbal').textContent = `${this.balance} Scrap to spend`; return r; };
}
