/* Accounts outside claude.ai: email and password, kept by Firebase Authentication. The game passes a password straight to it and never stores one.
   Saves go to Firestore in the same shape as on claude.ai, so Bank, Packs and Account work the same way in both places. */
const Cloud = {
  V: 'https://cdn.jsdelivr.net/npm/firebase@10.14.1/firebase-', SDK: { // exact files, checked by the browser before they run
    app: 'sha384-ZaR6mWzmJtrRibZ1Vm7SoHFr8OXjyAuGAXalGDKqbxFT18oi/z+oZLIRFkpeNor1',
    auth: 'sha384-I1LYojsZ5RM1cOda44Z2h42Qa6YfsQ1XkXxREnhp4ueYBR/4d1pG1K+NZM537Vsj',
    database: 'sha384-g5H2aNdtgRBYOBLsuOAuHvUXWnw4bswmU+tYjmGc1G3JfKxl79uWwV4sQarJsLwu',
    firestore: 'sha384-Ke0FJhH7LyRqDxZ0wt+/OXV38yfQVu7g9VPEEGjYmB4RVOY/ta04uecRhsMwT7V3' },
  live: false, user: null, mode: 'up', busy: false, sure: false,
  get able() { return typeof CLOUD === 'object' && !!(CLOUD.apiKey && CLOUD.projectId) && !(window.claude && claude.use); },
  script(k) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = this.V + k + '-compat.js'; s.integrity = this.SDK[k]; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.append(s); }); },
  async start() {
    if (!this.able) return Bank.set('off'); this.live = true; this.draw();
    try {
      await this.script('app'); await Promise.all([this.script('auth'), this.script('firestore'), this.script('database')]); const { emulators: em, ...conf } = CLOUD, app = firebase.initializeApp(conf); this.auth = app.auth(); this.db = app.firestore(); if (em) { this.auth.useEmulator(em.auth, { disableWarnings: true }); this.db.useEmulator(...em.store); } Review.connect(this.db, 'game'); if (CLOUD.databaseURL) { this.live2 = app.database(); if (em) this.live2.useEmulator(...em.live); } // emulators: only for testing
      this.auth.onAuthStateChanged(u => u ? this.enter(u) : this.user ? this.exit() : (Bank.set('off'), Account.fresh()));
    } catch (e) { this.down = true; Bank.set('off'); this.say("Accounts can't be reached right now. You can still play as a guest."); Account.fresh(); }
  },
  async enter(u) {
    if (this.user) return; this.user = u; Bank.set('load'); this.draw(); let boss = false; try { boss = (await this.db.doc('owners/' + u.uid).get()).exists; } catch (e) { if (this.shut(e)) this.say(this.RULES); }
    if (this.user !== u) return; Net.cloud(); Bank.connect(this.db, u.uid, boss, e => { Bank.write = false; Bank.set('off'); this.say(this.shut(e) ? this.RULES : "Your saved progress can't be reached right now. Reload the page to try again."); Account.fresh(); });
  },
  exit() { Bank.write = false; Account.ready = false; this.user = null; Account.wipe(); store.set('uid', null); location.reload(); }, // the next person on this browser starts clean
  RULES: "The database is refusing this account, so nothing can be saved or unlocked. The game's owner needs to publish the rules from firestore.rules in Firebase.", shut: e => !!e && e.code === 'permission-denied',
  get online() { return this.user && this.live2 ? CloudRoom.start(this.live2, this.user.uid) : null; },
  say(t) { $('clmsg').textContent = t; },
  why(e) {
    const c = String(e && e.code || '').replace('auth/', ''); return { 'email-already-in-use': 'That email already has an account. Log in instead.', 'invalid-email': "That email address doesn't look right.", 'weak-password': 'Pick a longer password, at least 8 characters.', 'password-does-not-meet-requirements': 'Pick a stronger password, with a mix of letters and numbers.', 'too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'network-request-failed': "Can't connect. Check your internet and try again.", 'user-disabled': 'This account has been turned off.', 'operation-not-allowed': "Sign-up isn't switched on yet." }[c]
      || (/credential|wrong-password|user-not-found/.test(c) ? 'Wrong email or password.' : 'That didn\'t work. Try again.');
  },
  async run(f) { if (this.busy) return; this.busy = true; this.say('One moment.'); this.draw(); try { this.say(await f() || ''); } catch (e) { this.say(this.why(e)); } this.busy = false; this.draw(); },
  submit() {
    const email = $('clmail').value.trim(), pw = $('clpass').value, up = this.mode === 'up'; if (!email || !pw) return this.say('Enter your email and a password.'); if (up && pw.length < 8) return this.say('Use at least 8 characters for your password.');
    this.run(async () => { if (up) await this.auth.createUserWithEmailAndPassword(email, pw); else await this.auth.signInWithEmailAndPassword(email, pw); $('clpass').value = ''; });
  },
  forgot() { const email = $('clmail').value.trim(); if (!email) return this.say('Type your email above first, then press this again.'); this.run(async () => { try { await this.auth.sendPasswordResetEmail(email); } catch (e) { if (!/user-not-found/.test(e && e.code)) throw e; } return 'If that email has an account, a reset link is on its way. Check your spam folder too.'; }); },
  leave() {
    this.run(async () => {
      const wait = new Promise(r => setTimeout(r, 6000, 'late')), out = this.sure ? '' : await Promise.race([(async () => { await Bank.flush(); await Account.save(); })(), wait]);
      if (!this.sure && (out === 'late' || Account.err || Bank.local.earned)) { this.sure = true; return "Your latest progress isn't saved yet, so logging out now would lose it. Press Log out again to do it anyway."; } if (Net.lobby) await Promise.race([Net.lobby.leave().catch(() => {}), wait]); await this.auth.signOut();
    });
  },
  erase() {
    const box = $('cldel'); if (box.hidden) { box.hidden = false; $('cldpass').focus(); return; } const pw = $('cldpass').value; if (!pw) return this.say('Enter your password to delete your account.');
    this.run(async () => { const u = this.auth.currentUser; await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pw)); clearTimeout(Account.tm); Bank.write = false; try { const s = await this.db.collection('data/users/' + u.uid).get(), b = this.db.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); try { await this.db.doc('ranks/' + u.uid).delete(); } catch (e) { } await u.delete(); } catch (e) { Bank.write = true; throw e; } });
  },
  draw() {
    const inn = !!this.user, up = this.mode === 'up', show = this.live && !this.down; $('clform').hidden = !show || inn; $('clin').hidden = !show || !inn; $('clmsg').hidden = !this.live; if (!this.live) return;
    for (const b of $('cltabs').children) b.setAttribute('aria-pressed', b.dataset.cl === this.mode); $('clgo').textContent = up ? 'Create account' : 'Log in'; $('clgo').disabled = this.busy || !this.auth; $('clforgot').hidden = up; $('clpass').autocomplete = up ? 'new-password' : 'current-password'; $('clpl').textContent = up ? 'Password, at least 8 characters' : 'Password'; $('clwarn').textContent = up ? 'What you earned as a guest in this browser comes with you.' : "Logging in loads that account's progress. Guest progress in this browser isn't added to it.";
    if (inn) $('clwho').textContent = this.user.email || '', $('clcode').textContent = this.user.uid; for (const id of ['clout', 'clerase']) $(id).disabled = this.busy;
  },
  bind() {
    $('clform').onsubmit = e => { e.preventDefault(); Snd.click(); this.submit(); }; $('cltabs').onclick = e => { const b = e.target.closest('[data-cl]'); if (!b) return; Snd.click(); this.mode = b.dataset.cl; this.say(''); this.draw(); }; $('clforgot').onclick = () => this.forgot(); $('clout').onclick = () => { Snd.click(); this.leave(); }; $('clerase').onclick = () => this.erase(); $('cldel').onsubmit = e => { e.preventDefault(); this.erase(); };
    $('clcopy').onclick = async () => { const n = $('clcode'); try { await navigator.clipboard.writeText(n.textContent); this.say('Account code copied.'); } catch (e) { getSelection().selectAllChildren(n); this.say('Press and hold the code to copy it.'); } };
    $('menu').addEventListener('click', e => { if (e.target.id === 'gologin') { Snd.click(); this.back = true; Account.open(); } });
  },
};
