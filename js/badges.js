/* Kill badges: an emblem that slams in low on the screen when you get a kill and grows with every kill in the round.
   Defusal counts kills per round, deathmatch counts kills per life, and the range counts kills close together. */
const Badges = {
  n: 0, C: ['#f5ecdc', '#f5ecdc', '#57b9b5', '#f0843c', '#ff4a4f', '#ffc42e'],
  NAME: ['', 'Kill', 'Double kill', 'Triple kill', 'Quad kill', 'Five kills'],
  ICON: { // drawn on a 200 by 200 field with 0, 0 in the middle
    skull: '<path d="M-30-14Q-30-42 0-42T30-14V4L20 14V28H-20V14L-30 4Z" fill="#f5ecdc"/><path d="M-21-13L-4-7-7 5-19 3ZM21-13L4-7 7 5 19 3ZM0 7l5 9H-5zM-9 20v8M0 20v8M9 20v8" fill="#3a0a0d" stroke="#3a0a0d" stroke-width="3"/>',
    head: '<circle r="33" cy="-6" fill="none" stroke="#ffc42e" stroke-width="5"/><path d="M0-50v20M0 18v20M-44-6h20M24-6h20" stroke="#ffc42e" stroke-width="6"/><path d="M-19-12Q-19-28 0-28T19-12V1L12 7V15H-12V7L-19 1Z" fill="#f5ecdc"/><path d="M-13-10L-3-6-5 2-12 0ZM13-10L3-6 5 2 12 0Z" fill="#3a0a0d"/>',
    blade: '<path d="M27-45L34-20-8 20-20 8Z" fill="#f5ecdc"/><path d="M27-45L-20 8-14 14Z" fill="#b9ab97"/><path d="M-28 2L-2 28-8 34-34 8Z" fill="#ffc42e"/><path d="M-22 14l8 8-14 15-9-9z" fill="#f5ecdc"/>',
    blast: '<path d="M0-50L10-25 34-39 27-13 49-4 26 7 33 32 10 21 0 42-10 21-33 32-26 7-49-4-27-13-34-39-10-25Z" fill="#ffc42e"/><path d="M0-28L7-13 22-15 14-3 20 11 5 9 0 22-5 9-20 11-14-3-22-15-7-13Z" fill="#f5ecdc"/>',
    snow: '<path d="M-23 38A24 22 0 1 1 23 38Z" fill="#f5ecdc"/><circle cy="-11" r="17" fill="#fff"/><path d="M-22-25h44v6h-44zM-13-48h26v24h-26z" fill="#1d1a1c"/><path d="M-13-32h26v6h-26z" fill="#ffc42e"/><path d="M-17 2h34v8h-34zM6 8h8v16H6z" fill="#57b9b5"/><path d="M-1-11l19 5-19 2z" fill="#f0843c"/><circle cx="-7" cy="-13" r="2.600"/><circle cx="6" cy="-14" r="2.600"/>',
  },
  svg(t, icon, pips) {
    const c = this.C[t], P = (d, a = '') => `<path d="${d}" ${a}/>`; let s = '';
    if (t === 5) s += `<g class="ray">${[...Array(12)].map((_, i) => P('M-7-62L0-104 7-62Z', `transform="rotate(${i * 30})" fill="#ffc42e" opacity="${i % 2 ? .5 : .9}"`)).join('')}</g>`;
    for (let i = Math.min(t, 4) - 2; i >= 0; i--) for (const k of [-1, 1]) s += `<g transform="scale(${k} 1) rotate(${-24 + i * 27})"><g class="wing" style="--d:${.09 + i * .06}s">${P('M38-11L92-17 74 3 40 11Z', `fill="${i % 2 ? c : '#f5ecdc'}" stroke="#1f1210" stroke-width="4"`)}${P('M44 2L80-9 72 2 44 8Z', 'fill="#1f1210" opacity=".28"')}</g></g>`;
    s += `<g class="core">${P('M0-66L50-46 56 14 0 66-56 14-50-46Z', `fill="#1f1210" stroke="${c}" stroke-width="6" stroke-linejoin="round"`)}${P('M0-56L42-39 47 11 0 54-47 11-42-39Z', 'fill="#a8141a"')}${P('M0-56L42-39 47 11 0 54Z', 'fill="#6d0a10" opacity=".55"')}<g transform="translate(0 2) scale(.88)">${this.ICON[icon]}</g></g>`;
    if (t === 5) s += P('M-30-64L-36-94-17-80 0-102 17-80 36-94 30-64Z', 'class="crown" fill="#ffc42e" stroke="#1f1210" stroke-width="5" stroke-linejoin="round"');
    for (let i = 0; i < pips; i++) { const x = (i - (pips - 1) / 2) * 20; s += `<g transform="translate(${x} ${84 - Math.abs(x) * .16})"><path class="pip" style="--d:${.16 + i * .04}s" d="M0-9L8 0 0 9-8 0Z" fill="${c}" stroke="#1f1210" stroke-width="3"/></g>`; }
    return `<svg viewBox="-110 -110 220 206" aria-hidden="true"><path class="ring" d="M0-66L50-46 56 14 0 66-56 14-50-46Z" fill="none" stroke="${c}" stroke-width="7"/>${s}</svg>`;
  },
  kill(e, wid, h) {
    const m = Game.me, range = Game.mode === 'range', now = performance.now(); if (range && now - (this.last || 0) > 4000) this.n = 0; this.last = now; this.n++;
    const foes = Game.ents.filter(x => x.q !== m.q).length, ace = Game.mode === 'bomb' && foes > 1 && this.n >= foes, t = ace ? 5 : Math.min(5, this.n), head = h.part === 'head', first = !range && Game.ents.reduce((a, x) => a + (x.id === e.id ? 0 : x.fell || 0), 0) === 0;
    const icon = e.snow && e.snow !== 'tiles' ? 'snow' : wid === 'frag' || wid === 'bomb' ? 'blast' : G[wid] && G[wid].melee ? 'blade' : head ? 'head' : 'skull', how = [first && 'First blood', { snow: 'Snowman', blast: wid === 'bomb' ? 'Bomb' : 'Grenade', blade: 'Knife' }[icon], head && 'Headshot'].filter(Boolean).join(', ');
    this.show(t, icon, ace ? 'Ace' : this.n > 5 ? `${this.n} kills` : this.NAME[this.n], range ? how : how ? `${e.name}. ${how}` : e.name, Math.min(5, this.n));
  },
  show(t, icon, title, sub, pips) {
    const b = $('kbadge'); b.className = 't' + t; b.style.setProperty('--c', this.C[t]); b.innerHTML = `<div class="kb">${this.svg(t, icon, pips)}<b>${esc(title)}</b><span>${esc(sub)}</span></div>`; b.hidden = false; clearTimeout(this.T); this.T = setTimeout(() => this.hide(), t === 5 ? 3200 : 2300);
    const f = [0, 392, 466, 523, 622, 784][t]; Snd.noise(null, .22, .09, 420, 1.2); Snd.tone(null, .2, .1, f / 2, f / 4, 'triangle'); Snd.tone(null, .13, .34, f, f, 'triangle', .04); Snd.tone(null, .07, .4, f * 1.5, f * 1.5, 'sine', .08); if (t > 2) Snd.tone(null, .06, .5, f * 2, f * 2, 'sine', .13); if (t === 5) [784, 988, 1175, 1568].forEach((q, i) => Snd.tone(null, .1, .5, q, q, 'triangle', .16 + i * .075));
  },
  hide() { clearTimeout(this.T); const b = $('kbadge'); b.hidden = true; b.innerHTML = ''; },
  reset() { this.n = 0; for (const e of Game.ents) e.fell = 0; this.hide(); },
};
