/* Online rooms outside claude.ai, on Firebase's Realtime Database. Same shape as claude.ai's rooms, so net.js, party.js and chat.js don't know the difference:
   each open tab is a peer with a small shared state ("presence"), and everyone in a room sees everyone's latest state.
   Stored under r/<room>/<peer>: { u: account id, p: { part: JSON } }. State is split into parts and only the parts that changed are sent.
   The database removes a peer by itself when their connection drops. database.rules.json lets a player write only their own entry. */
const CloudRoom = {
  up: false, all: new Set(), id: Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''),
  split(o) { // { h: { ck: 1 }, b: [x, y], n: 'Mo' } becomes { h_ck: '1', b_0: x, b_1: y, n: '"Mo"' }
    const out = {}; for (const k in o) { const v = o[k]; if (v === null || v === undefined) continue; if (k === 'h' && typeof v === 'object') for (const j in v) out[k + '_' + j] = JSON.stringify(v[j]); else if (k === 'b' && Array.isArray(v)) v.forEach((x, j) => out[k + '_' + j] = JSON.stringify(x)); else out[k] = JSON.stringify(v); } return out;
  },
  join(o) { // the other way, from someone else's page: anything odd is dropped, and net.js checks the rest
    const out = {}; if (!o || typeof o !== 'object') return out; for (const k of Object.keys(o).slice(0, 80)) { const m = /^([a-z]{1,2})(?:_([a-z0-9]{1,3}))?$/.exec(k); if (!m || typeof o[k] !== 'string' || o[k].length > 5000) continue; let v; try { v = JSON.parse(o[k]); } catch (e) { continue; } if (!m[2]) out[k] = v; else if (m[1] === 'h') (out.h ||= {})[m[2]] = v; else if (m[1] === 'b' && /^\d$/.test(m[2])) (out.b ||= [])[+m[2]] = v; } return out;
  },
  start(db, uid) { this.db = db; this.uid = uid; db.ref('.info/connected').on('value', s => { this.up = s.val() === true; for (const r of this.all) r.wire(this.up); }); return this.open('lobby'); },
  open(name) {
    const D = this, ref = D.db.ref('r/' + name), mine = ref.child(D.id), O = new Map(), conn = new Set(); let P = {}, sent = null, wait = 0, dirty = false, left = false, dead = false, snap = [];
    const re = () => { snap = Object.freeze([Object.freeze({ peer: D.id, by: D.uid, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: P }), ...O.values()]); }; re();
    const fail = e => { if (left || dead) return; dead = true; const x = { code: 'revoked', message: String(e && e.message || e) }; for (const c of conn) c.no && c.no(x); };
    const hear = s => { if (s.key === D.id) return; const v = s.val(); if (!v || typeof v.u !== 'string') return; O.set(s.key, Object.freeze({ peer: s.key, by: v.u, isMe: v.u === D.uid, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(D.join(v.p)) })); re(); };
    const push = () => { // at most two updates on their way at once: on a slow line the newest state wins over old ones queueing up
      if (left || !D.up || !sent) return; if (wait > 1) { dirty = true; return; } dirty = false; const now = D.split(P), ch = {}; for (const k in now) if (now[k] !== sent[k]) ch['p/' + k] = now[k]; for (const k in sent) if (!(k in now)) ch['p/' + k] = null; if (!Object.keys(ch).length) return; sent = now; wait++;
      mine.update(ch).then(() => { wait--; if (dirty) push(); }, () => { wait--; say(); }); // refused: most likely my entry went missing, so put the whole of it back
    };
    const say = () => { if (left || dead || !D.up) return; const all = D.split(P); sent = all; mine.set({ u: D.uid, ...(Object.keys(all).length ? { p: all } : {}) }).catch(fail); };
    const room = {
      name, presence: async patch => { if (left) throw { code: 'invalid_argument' }; const n = { ...P, ...JSON.parse(JSON.stringify(patch)) }; for (const k in n) if (n[k] === null) delete n[k]; P = Object.freeze(n); re(); push(); },
      peers: () => snap, connected: () => D.up, join: async n => D.open(n),
      onConnection(ok, no) { const c = { ok, no }; conn.add(c); setTimeout(() => conn.has(c) && ok(D.up)); return () => conn.delete(c); },
      leave: async () => { if (left) return; left = true; D.all.delete(room); conn.clear(); ref.off(); O.clear(); if (D.up) { await mine.remove(); await mine.onDisconnect().cancel(); } },
      wire(up) { // connected, or connected again after a drop: say everything from the start
        if (left) return; sent = null; wait = 0; if (up) { mine.onDisconnect().remove().catch(fail); say(); } for (const c of conn) c.ok(up);
      },
    };
    D.all.add(room); ref.on('child_added', hear, fail); ref.on('child_changed', hear); ref.on('child_removed', s => { if (s.key === D.id) return say(); O.delete(s.key); re(); } /* the database can clear up after an old connection late and take my new entry with it */); if (D.up) room.wire(true);
    return ref.once('value').then(() => room, e => { room.leave().catch(() => {}); throw { code: 'revoked', message: String(e && e.message) }; });
  },
};
