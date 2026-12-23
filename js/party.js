/* Parties: friends you invite stand beside you in the lobby, queue with you and land on your team.
   Everything travels through the shared lobby room, and what other pages say is checked before it is used. */
const Party = {
  MAX: 3, code: null /* the party's id, never shown */, rank: 0, got: {}, sent: {}, no: new Set(), sig: '', lookK: 0, lookT: 0, note: '',
  isCode: c => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{5}$/.test(c),
  of(p) { const t = p.presence && p.presence.pt; return Array.isArray(t) && this.isCode(t[0]) && Number.isInteger(t[1]) && t[1] >= 0 && t[1] < 1e6 ? { c: t[0], r: t[1], g: isId(t[2]) ? t[2] : null } : null; },
  all(c = this.code) { // everyone in a party, leader first
    if (!c) return []; const L = Net.others().map(p => ({ p, peer: p.peer, ...this.of(p) })).filter(m => m.c === c); if (c === this.code && Net.label) L.push({ me: 1, peer: Net.label, c, r: this.rank, g: null }); return L.sort((a, b) => a.r - b.r || (a.peer < b.peer ? -1 : 1));
  },
  get list() { return this.all().slice(0, this.MAX); }, get mates() { return this.list.filter(m => !m.me); }, get n() { return Math.max(1, this.list.length); },
  get lead() { const L = this.list; return !L.length || !!L[0].me; }, get boss() { const L = this.list; return L.length && !L[0].me ? L[0] : null; },
  make() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; this.code = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * 32)]).join(''); this.rank = 0; },
  join(c) {
    if (!this.isCode(c) || c === this.code) return false; const L = this.all(c);
    if (!L.length) return this.say('That party is gone.'); if (L.length >= this.MAX) return this.say('That party is full.'); if (Net.queue) Net.cancel(); this.code = c; this.rank = L[L.length - 1].r + 1; this.sent = {}; for (const m of L) if (m.g) Net.black[m.g] = 1; this.say(''); this.changed(); return true;
  },
  leave(why) { if (Net.queue) Net.cancel(); this.code = null; this.rank = 0; this.sent = {}; this.say(why || ''); this.changed(); },
  invite(peer) { if (!Friends.is(Net.others().find(p => p.peer === peer))) return; if (!this.code) this.make(); if (this.n >= this.MAX) return this.say(`A party holds ${this.MAX} players.`); this.sent[peer] = Date.now(); this.say(''); this.changed(); },
  say(t) { this.note = t; if (UI.screen === 'party') this.draw(1); return false; },
  changed() { this.sig = ''; Net.tell(); this.tick(); },

  /* ----- what I share: party, the match I'm in, invitations and how I look ----- */
  wire() {
    const now = Date.now(); for (const k in this.sent) if (now - this.sent[k] > 45e3) delete this.sent[k]; const o = { pt: this.code ? [this.code, this.rank, Net.on === true ? Net.id : null] : null, iv: this.code && Object.keys(this.sent).length ? Object.keys(this.sent).slice(-6) : null, lg: null, ll: null }, M = this.mates; if (!M.length) return o;
    o.lg = M.map(m => this.got[m.peer]).filter(g => g && g.cfg).map(g => g.v); if (Net.on) return o; if (this.cfg !== UI.cfg || now - this.lookT > 1500) { const was = this.mine && this.mine.join(''); Net.pack(); this.cfg = UI.cfg; this.lookT = now; if (Net.mine.join('') !== was) { this.mine = Net.mine; let h = 7; for (const c of this.mine.join('')) h = (h * 31 + c.charCodeAt(0)) >>> 0; this.ver = Net.label.slice(-4) + h.toString(36); } }
    if (M.some(m => !(Array.isArray(m.p.presence.lg) && m.p.presence.lg.includes(this.ver)))) { this.lookK = (this.lookK + 1) % this.mine.length; o.ll = [this.lookK, this.mine.length, this.mine[this.lookK], this.ver]; } return o;
  },
  hear(m) { // collect a friend's look, which arrives in small pieces
    const k = m.p.presence.ll; if (!Array.isArray(k) || typeof k[3] !== 'string' || k[3].length > 20) return; let g = this.got[m.peer]; if (!g || g.v !== k[3] && g.next !== k[3]) { g = this.got[m.peer] = { ...(g || {}), next: k[3], parts: [] }; } if (g.v === k[3]) return;
    if (!Number.isInteger(k[0]) || !Number.isInteger(k[1]) || k[1] < 1 || k[1] > 40 || k[0] < 0 || k[0] >= k[1] || typeof k[2] !== 'string' || k[2].length > 1000) return; g.parts[k[0]] = k[2]; for (let i = 0; i < k[1]; i++) if (g.parts[i] === undefined) return;
    g.cfg = Net.readLook(g.parts.slice(0, k[1]).join('')); g.v = k[3]; g.next = null; g.parts = [];
  },
  look(m) { const g = this.got[m.peer]; return g && g.cfg ? g.cfg : null; },

  /* ----- several times a second ----- */
  tick() {
    if (Net.state === 'off' || !Net.lobby) return; const L = this.list; if (this.code && Net.label && this.all().findIndex(m => m.me) >= this.MAX) return this.leave('That party is full.'); for (const m of this.mates) this.hear(m); for (const k in this.sent) if (L.some(m => m.peer === k)) delete this.sent[k];
    const b = this.boss; if (b && b.g && !Net.on && !Net.busy && !Net.black[b.g] && Game.state === 'menu' && !['gate', 'end'].includes(UI.screen) && Net.state === 'on') this.follow(b);
    Friends.tick(); const inv = Net.others().filter(p => Friends.is(p) && Array.isArray(p.presence.iv) && p.presence.iv.includes(Net.label) && !Net.muted.has(Net.idOf(p))).map(p => ({ p, ...this.of(p) })).find(v => v.c && v.c !== this.code && !this.no.has(p2k(v)) && this.all(v.c).length < this.MAX), box = $('invite'), free = Game.state === 'menu' && !Net.on && !['gate', null, ''].includes(UI.screen) && !Opening.on, ask = free && !inv && UI.screen !== 'party' ? Friends.asking[0] : null; this.inv = free && inv ? inv : null; this.ask = ask || null; box.hidden = !this.inv && !ask;
    if (!box.hidden) { const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; set('invt', this.inv ? `${Net.who(inv.p)} invited you to a party` : `${Net.who(ask)} wants to be your friend`); set('invyes', this.inv ? 'Join' : 'Accept'); }
    const s = JSON.stringify([this.code, L.map(m => [m.peer, m.me ? 0 : Net.who(m.p), m.g, m.me ? 0 : (this.got[m.peer] || {}).v]), Friends.asking.length, UI.screen === 'party' ? [Net.state, Net.others().map(p => [p.peer, p.by, Net.who(p), (this.of(p) || {}).c, p.presence.g, Friends.btn(p)]), Object.keys(this.sent), Friends.map] : 0]); if (s === this.sig) return; this.sig = s; if (Lobby.on) Lobby.draw(); if (UI.screen === 'party') this.draw(1); Net.ui();
  },
  follow(b) { Net.queue = { m: 'bomb', s: 3, t: Date.now(), at: Net.now, met: 0, fol: Net.who(b.p) }; Net.join(b.g); },

  /* ----- the party screen ----- */
  open() { UI.show('party'); this.note = ''; Friends.sure = null; this.draw(); Chat.place(); $('ptclose').focus({ preventScroll: true }); },
  draw(keep) {
    const box = $('ptbody'), f = keep && document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset : null, L = this.list, on = Net.state === 'on', b = this.boss, all = Friends.people(), full = this.n >= this.MAX, who = p => L.some(m => m.p && m.p.by === p.by), stat = p => { const t = this.of(p); return who(p) ? 'In your party' : p.presence.g ? 'In a match' : t && this.all(t.c).length > 1 ? 'In a party' : 'Online'; };
    const F = Object.entries(Friends.map).filter(([, v]) => v.s === 'friend').map(([id, v]) => ({ id, n: v.n, p: all.find(p => p.by === id) })).sort((a, b) => !a.p - !b.p || a.n.localeCompare(b.n)), ask = Friends.asking, O = all.filter(p => !Friends.is(p) && !ask.includes(p)), wait = Object.entries(Friends.map).filter(([id, v]) => v.s === 'sent' && !all.some(p => p.by === id));
    const drop = (id, t) => `<button data-drop="${esc(id)}">${Friends.sure === id ? 'Sure?' : t}</button>`, row = (n, s, x) => `<li><b>${esc(n)}</b><span>${s}</span>${x}</li>`;
    const mine = L.length > 1 ? `<h3>Your party</h3><ul>${L.map((m, i) => row(m.me ? UI.cfgName() : Net.who(m.p), [m.me ? 'You' : '', i ? '' : 'Leader', !m.me && m.g ? 'in a match' : ''].filter(Boolean).join(', '), '')).join('')}</ul><div class="ptb">${b && b.g && Net.black[b.g] ? '<button class="pri" data-pa="rejoin">Join their match</button>' : ''}<button data-pa="leave">Leave party</button></div>` : '';
    const asks = ask.length ? `<h3>Friend requests</h3><ul>${ask.map(p => row(Net.who(p), '', `<button class="pri" data-add="${esc(p.peer)}">Accept</button><button data-no="${esc(p.by)}">Decline</button>`)).join('')}</ul>` : '';
    const list = `<h3>Friends</h3>${F.length ? `<ul>${F.map(v => row(v.n, v.p ? stat(v.p) : 'Offline', (v.p && !who(v.p) ? `<button class="pri" data-inv="${esc(v.p.peer)}" ${this.sent[v.p.peer] || full || !on ? 'disabled' : ''}>${this.sent[v.p.peer] ? 'Invited' : 'Invite'}</button>` : '') + drop(v.id, 'Remove'))).join('')}</ul>` : '<p class="note">No friends added yet. Add someone who is online, and once they accept you can invite them to your party.</p>'}`;
    const off = Net.state === 'off' ? 'Friends need online play. Open the game from its claude.ai link while signed in.' : 'Connecting to other players.';
    box.innerHTML = `<section>${mine}${asks}${list}<p class="note" role="status">${esc(this.note)}</p></section><section><h3>Players online</h3>${!on ? `<p class="note">${off}</p>` : O.length ? `<ul>${O.slice(0, 60).map(p => row(Net.who(p), stat(p) === 'Online' ? '' : stat(p), Friends.has(p.by) === 'sent' ? drop(p.by, 'Cancel request') : `<button data-add="${esc(p.peer)}">Add friend</button>`)).join('')}</ul>` : '<p class="note">Nobody new is online right now. When your friends open the game, they show up here.</p>'}${wait.length ? `<h3>Waiting for an answer</h3><ul>${wait.map(([id, v]) => row(v.n, 'Offline', drop(id, 'Cancel request'))).join('')}</ul>` : ''}</section>`;
    if (f) for (const k of ['inv', 'add', 'drop', 'no', 'pa']) if (f[k] !== undefined) { const e = [...box.querySelectorAll('button')].find(e => e.dataset[k] === f[k]); if (e) e.focus({ preventScroll: true }); }
  },
  bind() {
    $('ptclose').onclick = () => { Snd.click(); UI.show('menu'); };
    $('party').addEventListener('click', e => { const q = e.target.closest('button'); if (!q || q.id) return; const d = q.dataset, at = id => Net.others().find(p => p.peer === id); Snd.click(); if (!d.drop) Friends.sure = null; if (d.inv) this.invite(d.inv); if (d.add) Friends.add(at(d.add)); if (d.no) { Friends.no.add(d.no); Friends.changed(); } if (d.drop) Friends.drop(d.drop); if (d.pa === 'leave') this.leave(); if (d.pa === 'rejoin') { const b = this.boss; if (b && b.g) { delete Net.black[b.g]; this.follow(b); UI.show('menu'); } } });
    $('invyes').onclick = () => { Snd.click(); if (this.ask) { Friends.add(this.ask); return this.tick(); } const v = this.inv; if (!v) return; if (this.join(v.c)) UI.show('menu'); else UI.show('party'), this.draw(); }; $('invno').onclick = () => { Snd.click(); if (this.inv) this.no.add(p2k(this.inv)); else if (this.ask) { Friends.no.add(this.ask.by); Friends.changed(); } this.tick(); };
  },
};
const p2k = v => v.p.peer + v.c;
