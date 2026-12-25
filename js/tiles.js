/* The bar at the top of a match: one square for every player with the clock and score between the teams. Each square shows that player's
   banner and picture, or their team's badge if they have neither (bots always do). A square goes gray while its player is dead. */
const Tiles = {
  sig: ['', ''], el: {},
  BADGE: {
    def: svgURI('viewBox="0 0 64 64"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#4d6b80"/><stop offset="1" stop-color="#22384a"/></linearGradient></defs><path fill="url(#a)" d="M0 0h64v64H0z"/><path fill="none" stroke="#c4dbe8" stroke-width="3.500" d="M32 12l18 6v14c0 12-8 19-18 23-10-4-18-11-18-23V18z"/><path fill="#c4dbe8" d="M32 21l3.500 7.500 8 1-6 5.500 1.600 8L32 39l-7.100 4 1.600-8-6-5.500 8-1z"/>'),
    atk: svgURI('viewBox="0 0 64 64"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#dccb8c"/><stop offset="1" stop-color="#ab9552"/></linearGradient></defs><path fill="url(#a)" d="M0 0h64v64H0z"/><path fill="none" stroke="#4b3c17" stroke-width="3.500" d="M32 9l23 23-23 23L9 32z"/><path fill="#4b3c17" d="M33 18c1 7 10 10 10 19 0 6-5 10-11 10s-11-4-11-10c0-5 3-7 4-11 2 2 3 3 3 5 3-3 5-7 5-13z"/><path fill="#c9b56f" d="M32 43c-3 0-5-2-5-5s3-4 5-8c2 4 5 5 5 8s-2 5-5 5z"/>'),
  },
  look(e) { return cleanProf(e === Game.me ? Packs.prof : e.peer ? e.prof : null); },
  one(e, side) { const p = this.look(e), b = p.banner && BANNERS[p.banner], f = p.pfp && PFPS[p.pfp], url = b || f || this.BADGE[side]; return `<div class="pt${e === Game.me ? ' me' : ''}" role="listitem"><i class="${b ? 'bn' : ''}" style="background-image:url('${url}')">${b && f ? `<img alt="" src="${f}">` : ''}</i><u></u><span></span></div>`; },
  draw() {
    const tdm = Game.mode === 'tdm'; if (Game.mode === 'range') return;
    for (const q of [0, 1]) {
      const side = Game.sq[q], L = Game.ents.filter(e => e.q === q); if (q === 0) L.sort((a, b) => (a === Game.me) - (b === Game.me)); /* you stand next to the clock */
      const sig = side + tdm + L.map(e => { const p = this.look(e); return [e.id, e.peer || '', e === Game.me, p.pfp, p.banner].join(); }).join('|'), box = $('p' + q);
      if (this.sig[q] !== sig) { this.sig[q] = sig; box.className = `pl ${side}${tdm ? ' tdm' : ''}`; box.innerHTML = L.map(e => this.one(e, side)).join(''); this.el[q] = [...box.children].map(n => ({ n, d: null })); }
      L.forEach((e, i) => { const t = this.el[q][i], d = !e.alive, k = tdm ? String(Modes.tile(e)) : '', a = `${e.name}, ${d ? 'dead' : 'alive'}`; if (t.d !== d) { t.d = d; t.n.classList.toggle('dead', d); } if (t.k !== k) { t.k = k; t.n.lastChild.textContent = k; } if (t.a !== a) { t.a = a; t.n.setAttribute('aria-label', a); } });
    }
  },
  sample() { if (Game.state === 'play') return; this.sig = ['', '']; [0, 1].forEach(q => { const side = q ? 'atk' : 'def'; $('p' + q).className = 'pl ' + side; $('p' + q).innerHTML = Array.from({ length: 5 }, () => `<div class="pt"><i style="background-image:url('${this.BADGE[side]}')"></i><u></u><span></span></div>`).join(''); }); }, // for the screen where phone controls are moved around
};
