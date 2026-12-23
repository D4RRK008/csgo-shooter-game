/* Text chat. In the lobby and in bot matches it reaches everyone who has the game open; in an online match, that match or just your team. */
const Chat = {
  log: [], mine: [[], []], seq: 0, last: {}, open: false, scope: 0, unread: 0, inMatch: false, shut: 0, sentAt: 0,
  get desk() { return !Lobby.small.matches; },
  wire(k) { const now = Date.now(); this.mine[k] = this.mine[k].filter(m => now - m.t < 9000).slice(-3); return this.mine[k].length ? this.mine[k].map(m => [m.s, m.team, m.x]) : null; },
  hear(p, k) { // k: 0 lobby, 1 match
    const L = p.presence.c; if (!Array.isArray(L)) return; const id = k + p.peer; for (const m of L.slice(0, 3)) { if (!Array.isArray(m) || !Number.isInteger(m[0]) || m[0] <= (this.last[id] || 0)) continue; this.last[id] = m[0]; const x = tidy(m[2], 120); if (!x) continue; const e = k ? Game.ents.find(e => e.peer === p.peer) : null; if (k && m[1] && !(e && e.q === 0)) continue; this.add({ who: Net.idOf(p), n: Net.who(p), x, tag: k ? m[1] ? 'Team' : 'All' : 'Lobby', q: e ? e.q : -1 }); }
  },
  add(m) { m.t = Date.now(); this.log.push(m); this.log = this.log.slice(-60); if (!Net.muted.has(m.who) && m.who && !this.open && Lobby.small.matches) this.unread++; this.draw(); }, system(x) { this.add({ x, sys: 1 }); },
  send(v) {
    const x = tidy(v, 120); if (!x) return false; if (Date.now() - this.sentAt < 700) return this.hint('Slow down a little'); if (Net.state !== 'on') { this.hint("Chat isn't connected"); return false; } this.sentAt = Date.now(); const k = this.inMatch ? 1 : 0, team = k && this.scope ? 1 : 0; this.mine[k].push({ s: ++this.seq + Math.floor(Date.now() / 1000) * 100, team, x, t: Date.now() }); this.add({ n: Net.myName(), x, me: 1, tag: k ? team ? 'Team' : 'All' : 'Lobby', q: 0 }); if (!k && !Net.others().length) this.system('Nobody else is online to see that.'); k ? Net.send() : Net.tell(); return true;
  },
  hint(t) { $('cin').placeholder = t; clearTimeout(this.hT); this.hT = setTimeout(() => this.draw(), 1600); return false; },
  match(on) { this.inMatch = on; this.scope = 0; if (!on) this.close(); this.draw(); },
  show(team) { this.scope = team && this.inMatch ? 1 : 0; this.open = true; this.unread = 0; for (const k in K) K[k] = false; M.l = false; this.place(); $('cin').focus({ preventScroll: true }); },
  close() { if (this.open) this.shut = Date.now(); this.open = false; $('cin').value = ''; $('cin').blur(); this.place(); },
  place() { // where the box sits: docked in the lobby, a strip during a match, a sheet when opened on a phone
    const s = UI.screen, play = Game.state === 'play' && !s, lob = s === 'menu', b = $('chat'), m = play ? this.open ? 'open' : 'peek' : lob ? this.desk ? 'dock' : this.open ? 'open' : '' : ''; if (!m && this.open) { this.open = false; $('cin').blur(); } b.hidden = !m; if (this.mode !== m) { this.mode = m; b.className = m; this.draw(); } if (m === 'dock') b.style.bottom = $('dock').offsetHeight + 12 + 'px'; else b.style.bottom = ''; $('cbadge').hidden = $('tbadge').hidden = !this.unread; $('cbadge').textContent = $('tbadge').textContent = Math.min(99, this.unread);
  },
  draw() {
    const box = $('clog'), peek = this.mode === 'peek', now = Date.now(), L = this.log.filter(m => !Net.muted.has(m.who) && (!peek || now - m.t < 9000)).slice(peek ? TOUCH ? -3 : -5 : -40); box.textContent = '';
    for (const m of L) { const p = document.createElement('p'); if (m.sys) p.className = 'sys'; else { const n = document.createElement(m.me ? 'b' : 'button'); n.textContent = m.n; if (m.q === 1) n.className = 'foe'; if (!m.me) { n.type = 'button'; n.title = 'Mute ' + m.n; n.onclick = () => { this.ask = this.ask === m.who ? null : m.who; this.draw(); }; } const g = document.createElement('i'); g.textContent = m.tag; p.append(g, n); if (this.ask && this.ask === m.who) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mute'; b.textContent = 'Mute'; b.onclick = () => { this.ask = null; Net.mute(m.who); this.system(`${m.n} is muted. Unmute everyone with /unmute`); }; p.append(b); } p.append(' '); } p.append(m.x); box.append(p); }
    if (!L.length && !peek) { const p = document.createElement('p'); p.className = 'sys'; p.textContent = 'No messages yet.'; box.append(p); } box.scrollTop = 1e6; $('cscope').hidden = !this.inMatch; $('cscope').textContent = this.scope ? 'Team' : 'All'; $('cin').placeholder = this.inMatch ? this.scope ? 'Message your team' : 'Message everyone in the match' : 'Message everyone online'; $('cshut').hidden = this.mode === 'dock';
  },
  tick() { if (Date.now() - (this.pT || 0) < 250) return; this.pT = Date.now(); this.place(); if (this.mode === 'peek' && $('clog').children.length) { const n = this.log.filter(m => !Net.muted.has(m.who) && Date.now() - m.t < 9000).length; if (n < $('clog').children.length) this.draw(); } },
  bind() {
    $('cform').onsubmit = e => { e.preventDefault(); const v = $('cin').value; if (v.trim() === '/unmute') { Net.muted.clear(); this.system('Everyone is unmuted.'); $('cin').value = ''; return; } if (!v.trim()) return this.mode === 'open' ? this.close() : 0; if (this.send(v)) { $('cin').value = ''; if (this.mode === 'open' && Game.state === 'play') this.close(); } };
    $('cin').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.mode === 'open' ? this.close() : $('cin').blur(); } if (e.key === 'Tab' && this.inMatch) { e.preventDefault(); this.scope ^= 1; this.draw(); } }); $('cscope').onclick = () => { this.scope ^= 1; this.draw(); $('cin').focus(); }; $('cshut').onclick = () => this.close(); $('gochat').onclick = () => { Snd.click(); this.open ? this.close() : this.show(); }; $('t-chat').onclick = () => this.show();
  },
};
