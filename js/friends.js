/* Friends: people you asked, or who asked you, and who said yes. Kept by the player's permanent id from the platform, saved with your account.
   Each entry is { s: 'sent' | 'friend' | 'gone', n: name, t: when it changed }. 'gone' is kept for a while so the other person's list catches up. */
const Friends = {
  map: {}, no: new Set(), sure: null, MAX: 100,
  ok: id => typeof id === 'string' && /^[\w.:|@-]{1,80}$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id),
  get me() { const p = Net.lobby && Net.lobby.peers().find(p => p.sameTab); return p && this.ok(p.by) ? p.by : null; },
  has(id) { return Object.hasOwn(this.map, id) ? this.map[id].s : ''; }, is(p) { return !!p && this.ok(p.by) && this.has(p.by) === 'friend'; },
  clean(o) { const m = {}; let n = 0; if (o && typeof o === 'object') for (const k of Object.keys(o)) { const v = o[k]; if (!this.ok(k) || !v || !['sent', 'friend', 'gone'].includes(v.s) || n++ >= this.MAX * 2) continue; const t = cNum(v.t, 0, 9e15, 0); if (v.s === 'gone' && Date.now() - t > 30 * 864e5) continue; m[k] = { s: v.s, n: tidy(v.n, 16) || 'Player', t }; } return m; },
  init() { this.map = this.clean(store.get('friends', {})); },
  load(d) { let j = null; try { j = d && JSON.parse(d.j); } catch (e) { } const c = this.clean(j); let diff = 0; for (const k in c) if (!Object.hasOwn(this.map, k) || c[k].t > this.map[k].t) this.map[k] = c[k]; for (const k in this.map) if (!c[k] || c[k].t !== this.map[k].t) diff = 1; store.set('friends', this.map); this.loaded = true; if (diff) this.push(); this.changed(); },
  clear() { this.map = {}; this.loaded = false; store.set('friends', {}); },
  save() { store.set('friends', this.map); clearTimeout(this.tm); this.tm = setTimeout(() => this.push(), 700); },
  async push() { if (!this.loaded || !Bank.write) return; try { await Account.col('friends').set({ j: JSON.stringify(this.map) }); } catch (e) { } },
  set(id, s, n) { if (s === 'sent' && Object.values(this.map).filter(v => v.s !== 'gone').length >= this.MAX) return Party.say('Your friends list is full.'); this.map[id] = { s, n: tidy(n, 16) || (this.map[id] || {}).n || 'Player', t: Date.now() }; this.save(); this.changed(); },
  add(p) { if (!p || !this.ok(p.by) || p.isMe) return Party.say("That player can't be added because they aren't signed in."); this.no.delete(p.by); const s = this.has(p.by); if (s !== 'friend') this.set(p.by, this.asks(p) ? 'friend' : 'sent', Net.who(p)); Party.say(''); },
  drop(id) { if (this.sure !== id) { this.sure = id; return Party.draw(1); } this.sure = null; const p = this.people().find(p => p.by === id); if (p && Party.mates.some(m => m.p.by === id)) Party.leave(); if (this.has(id) === 'sent') { delete this.map[id]; this.save(); this.changed(); } else this.set(id, 'gone'); },
  people() { const seen = new Set(); return Net.others().filter(p => !p.isMe && this.ok(p.by) && !seen.has(p.by) && seen.add(p.by)); }, // one entry per person, however many tabs
  lists(p, k) { const L = p.presence[k], me = this.me; return !!me && Array.isArray(L) && L.slice(0, 12).includes(me); },
  asks(p) { return this.lists(p, 'fr') && !Net.muted.has(Net.idOf(p)); },
  get asking() { return this.people().filter(p => this.asks(p) && this.has(p.by) !== 'friend' && !this.no.has(p.by)); },
  wire() { const on = this.people(), of = (s, f) => { const L = on.filter(p => this.has(p.by) === s && (!f || f(p))).slice(0, 6).map(p => p.by); return L.length ? L : null; }; return { fr: of('sent'), fa: of('friend', p => this.lists(p, 'fr')), fx: of('gone', p => !this.lists(p, 'fr')) }; },
  tick() { for (const p of this.people()) { const s = this.has(p.by), n = Net.who(p); if (s === 'sent' && (this.lists(p, 'fa') || this.lists(p, 'fr'))) { this.set(p.by, 'friend', n); Chat.system(`${n} is now your friend.`); } else if (s === 'friend' && this.lists(p, 'fx')) { delete this.map[p.by]; this.save(); this.changed(); } else if (s && s !== 'gone' && this.map[p.by].n !== n) { this.map[p.by].n = n; this.save(); } } },
  changed() { Party.sig = ''; Net.tell(); if (UI.screen === 'party') Party.draw(1); if (Lobby.on) Lobby.draw(); },
  btn(p) { const s = this.has(p.by); return s === 'friend' ? '' : s === 'sent' ? 'Request sent' : this.asks(p) ? 'Accept' : 'Add friend'; },
};
