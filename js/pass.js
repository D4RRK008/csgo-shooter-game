/* Battle pass. Free for everyone: finishing matches earns pass XP, the same amount as the Scrap you earn.
   XP is kept with your match stats (stats.bp) and claimed rewards with your pack items, so both already save to your account. */
const Pass = {
  STEP: 300, name: 'Night Shift', sel: null, get tiers() { return this.L ||= PRIZES.filter(p => p.s === 'bp' && !p.off); }, get xp() { return cNum(Profile.stats.bp, 0, 1e9, 0); },
  tier(xp = this.xp) { return Math.min(this.tiers.length, Math.floor(xp / this.STEP)); }, open_(i) { return i < this.tier(); }, get ready() { return this.tiers.filter((p, i) => this.open_(i) && !Packs.has(p.id)); },
  earn(S, sc) { // after a match, before the new stats are stored
    const was = cNum(S.bp, 0, 1e9, 0), xp = was + sc, a = this.tier(was), b = this.tier(xp), n = this.tiers.length; return { xp, html: a >= n ? '' : `<p class="earned${b > a ? ' pack' : ''}">+${sc} battle pass XP. ${b > a ? `You reached tier ${b}! Claim your reward in the lobby.` : `${this.STEP - xp % this.STEP} XP to tier ${b + 1}.`}</p>` };
  },
  pic(p, big) { // characters are framed closer here than on the crates screen
    if (p.k !== 'char') return Packs.pic(p, big); const id = p.id + (big ? 'B' : ''), P = this.pics ||= {}; if (P[id]) return P[id]; const a = buildAvatar(CHARS[p.id].make()); a.root.rotation.y = Math.PI - .4; poseAvatar(a, 0, { speed: 0, idle: true }); const u = big ? Pics.render(a.root, 840, 620, 3.75, 1.06, CHARS[p.id].bg) : Pics.render(a.root, 248, 156, 1.35, 1.5, CHARS[p.id].bg); a.dispose(); return P[id] = u;
  },
  show() { const n = document.querySelector('#bptrack [aria-pressed=true]'); if (n) n.scrollIntoView({ inline: 'center', block: 'nearest' }); },
  open(id) { const T = this.tiers; this.sel = id || (this.ready[0] || T.find((p, i) => i >= this.tier() && ['char', 'gun'].includes(p.k)) || T[T.length - 1]).id; UI.show('pass'); $('bplive').textContent = ''; this.draw(); this.show(); },
  claim(L) { L = L.filter(p => this.ready.includes(p)); if (!L.length || Bank.state === 'load' || Bank.write && !Bank.walletOk) return; Packs.got.push(...L.map(p => p.id)); Packs.save(); this.sel = L[L.length - 1].id; Snd.jingle(true); $('bplive').textContent = `Claimed ${L.map(p => p.n).join(', ')}`; Bank.show(); this.draw(); this.show(); const b = document.querySelector('#bpshow button:not(:disabled)'); (b || $('bpclose')).focus({ preventScroll: true }); },
  badge() { const b = $('bpbadge'), n = this.ready.length; b.hidden = !n; b.textContent = n; },
  draw() {
    this.badge(); if (UI.screen !== 'pass') return; const T = this.tiers, n = this.tier(), max = n >= T.length, i = Math.max(0, T.findIndex(p => p.id === this.sel)), s = T[i], has = Packs.has(s.id), k = max ? this.STEP : this.xp % this.STEP; $('bpall').hidden = this.ready.length < 2; $('bpall').textContent = `Claim all ${this.ready.length}`;
    $('bpbar').innerHTML = `<b>${this.name}</b><div class="bpx" role="img" aria-label="${max ? 'Every tier reached' : `${k} of ${this.STEP} XP to tier ${n + 1}`}"><i style="width:${k / this.STEP * 100}%"></i></div><span>${max ? 'Every tier reached' : `Tier ${n}, ${this.STEP - k} XP to the next`}</span>`;
    const wait = Bank.state === 'load' || Bank.write && !Bank.walletOk;
    $('bpshow').style.setProperty('--r', RCOL[s.r]); $('bpshow').innerHTML = `<img alt="${esc(s.n)}" src="${this.pic(s, true)}" class="${s.k}"${s.k === 'char' ? ` style="background:${CHARS[s.id].bg}"` : ''}><div><p class="bpt">Tier ${i + 1}</p><b>${esc(s.n)}</b><span class="rar">${s.r}</span><p>${esc(s.d)}</p>${has ? Packs.equip(s) || '<button disabled>Claimed</button>' : this.open_(i) ? `<button class="pri" data-bp="claim" ${wait ? 'disabled' : ''}>Claim</button>` : `<p class="bpl">${(i + 1) * this.STEP - this.xp} XP to go. Finish matches to earn it.</p>`}</div>`;
    const t = $('bptrack'), x = t.scrollLeft; t.innerHTML = T.map((p, j) => { const o = Packs.has(p.id), up = this.open_(j); return `<li><button data-tier="${p.id}" aria-pressed="${j === i}" class="${o ? 'own' : up ? 'up' : 'no'}" style="--r:${RCOL[p.r]}" aria-label="Tier ${j + 1}, ${esc(p.n)}, ${o ? 'claimed' : up ? 'ready to claim' : 'locked'}"><em>${j + 1}</em><img alt="" data-bpic="${p.id}" class="${p.k}"><b>${esc(p.n.replace('Title: ', ''))}</b><span>${o ? 'Claimed' : up ? 'Ready' : 'Locked'}</span></button></li>`; }).join(''); t.scrollLeft = x; for (const m of t.querySelectorAll('img')) { const u = this.pics && this.pics[m.dataset.bpic]; if (u) m.src = u; } clearTimeout(this.pt); this.paint();
  },
  paint() { const m = UI.screen === 'pass' && document.querySelector('#bptrack img:not([src])'); if (!m) return; const id = m.dataset.bpic; m.src = (this.pics ||= {})[id] = this.pic(this.tiers.find(p => p.id === id)); this.pt = setTimeout(() => this.paint(), 0); },
  bind() {
    $('gopass').onclick = () => { Snd.click(); this.open(); }; $('bpclose').onclick = () => UI.show('menu'); $('bpall').onclick = () => this.claim(this.ready);
    $('pass').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.tier) { Snd.click(); this.sel = d.tier; this.draw(); const n = document.querySelector(`[data-tier="${d.tier}"]`); if (n) n.focus({ preventScroll: true }); } if (d.bp) this.claim([this.tiers.find(p => p.id === this.sel)]); if (d.use) { Packs.use(d.use); this.draw(); } });
    addEventListener('keydown', e => { if (e.key === 'Escape' && UI.screen === 'pass') UI.show('menu'); });
    $('bptrack').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('bptrack').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    const lob = Lobby.draw, pk = Packs.draw; Lobby.draw = function (...a) { const r = lob.apply(this, a); Pass.badge(); return r; }; Packs.draw = function (...a) { const r = pk.apply(this, a); Pass.draw(); return r; };
  },
};
{ const was = Packs.bind; Packs.bind = function () { Pass.bind(); was.call(this); }; }
