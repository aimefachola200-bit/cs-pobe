/* République du Bénin — MEMP — CS Pobè
   Connexion par IDENTIFIANT et MOT DE PASSE, comme dans les applications MEMP-CP (comptes de départ : admin, ccs, cp1, cp2, cp3).
   - mots de passe de départ à changer à la première connexion (règle de robustesse commune : js/securite.js) ;
   - 5 essais, puis blocage temporaire ; déconnexion après 20 minutes sans action ;
   - l'administrateur crée des comptes, réinitialise un mot de passe, supprime un compte (menu « Comptes et connexion ») ;
   - mots de passe stockés hachés (PBKDF2 + sel) sur l'appareil, jamais en clair.
   Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const A = () => global.AppBridge;
  if (!A() || !global.Securite) return;
  if (global.Config && global.Config.estEcole && global.Config.estEcole()) return;   // « Mon école » a son propre accès
  const S = global.Securite, CLE = 'cspobe:comptes:v1', SESSION = 'cspobe:session', APP = 'cspobe-comptes', COULEUR = '#006633';
  const ROLES = [['ADMIN', 'Administrateur'], ['CCS', 'Chef de circonscription (CCS)'], ['CP', 'Conseiller pédagogique'], ['DOSP', 'DOSP / secrétariat'], ['LECTEUR', 'Consultation']];
  const libRole = (r) => (ROLES.find(x => x[0] === r) || [r, r])[1];
  const DEPART = [
    { id: 'admin', nom: 'Administrateur CS Pobè', role: 'ADMIN', mdp: 'admin123' },
    { id: 'ccs', nom: 'ATCHATIN Nounagnon Salomon', role: 'CCS', mdp: 'ccs123' },
    { id: 'cp1', nom: 'CP — Zone pédagogique 1', role: 'CP', mdp: 'cp123' },
    { id: 'cp2', nom: 'CP — Zone pédagogique 2', role: 'CP', mdp: 'cp123' },
    { id: 'cp3', nom: 'CP — Zone pédagogique 3', role: 'CP', mdp: 'cp123' }
  ];
  const enc = new TextEncoder();
  const hex = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const alea = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); };
  async function empreinte(sel, mdp) {
    if (global.crypto && crypto.subtle) {
      const k = await crypto.subtle.importKey('raw', enc.encode(mdp), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(sel), iterations: 120000 }, k, 256));
    }
    let h = 5381; const t = sel + '|' + mdp; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return 'x' + h;   // appareil sans SubtleCrypto
  }
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } };
  const ecrire = (o) => { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch (e) { /* stockage indisponible */ } };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const provisoire = () => { const c = 'abcdefghjkmnpqrstuvwxyz', n = '23456789'; const a = new Uint32Array(8); crypto.getRandomValues(a); return [...a].map((x, i) => (i % 3 === 2 ? n : c)[x % (i % 3 === 2 ? n.length : c.length)]).join(''); };

  async function base() {
    let o = lire();
    if (o && Array.isArray(o.comptes) && o.comptes.length) return o;
    o = { v: 1, comptes: [] };
    for (const d of DEPART) { const sel = alea(8); o.comptes.push({ id: d.id, nom: d.nom, role: d.role, sel, h: await empreinte(sel, d.mdp), provisoire: true }); }
    ecrire(o); return o;
  }
  let courant = null;
  const session = () => { try { return sessionStorage.getItem(SESSION); } catch (e) { return null; } };

  function style(el, css) { el.style.cssText = css; return el; }
  function fenetre(titre, corps, opts) {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.dataset.comptes = '1';
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', titre);
      style(ov, 'position:fixed;inset:0;z-index:' + ((opts && opts.bloquant) ? 2147483600 : 2147483500) + ';background:' + ((opts && opts.bloquant) ? COULEUR : 'rgba(16,24,40,.55)') + ';display:flex;align-items:' + ((opts && opts.bloquant) ? 'center' : 'flex-start') + ';justify-content:center;padding:' + ((opts && opts.bloquant) ? '16px' : '6vh 16px 16px') + ';overflow:auto;font-family:system-ui,Segoe UI,Arial,sans-serif');
      const f = document.createElement('form');
      style(f, 'background:#fff;color:#1D2939;border-radius:14px;padding:20px;width:min(' + ((opts && opts.large) ? '560px' : '400px') + ',100%);box-shadow:0 10px 40px rgba(0,0,0,.3)');
      f.innerHTML = '<h2 style="margin:0 0 4px;font-size:1.15rem">' + esc(titre) + '</h2>' + corps;
      ov.append(f); document.body.append(ov);
      res({ ov, f, fin: () => ov.remove() });
    });
  }
  const champ = (k, lib, type, extra) => '<label style="display:block;font-size:.85rem;font-weight:600;margin:8px 0 2px">' + lib + '</label><input data-k="' + k + '" type="' + (type || 'text') + '" ' + (extra || '') + ' style="width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #D0D5DD;border-radius:8px">';
  const bouton = (txt, attrs, plein) => '<button ' + (attrs || '') + ' style="min-height:42px;padding:0 14px;border-radius:8px;font:inherit;font-weight:700;cursor:pointer;' + (plein ? 'border:0;background:' + COULEUR + ';color:#fff;width:100%' : 'border:1px solid #D0D5DD;background:#fff;color:#1D2939') + '">' + txt + '</button>';
  const val = (f, k) => ((f.querySelector('[data-k="' + k + '"]') || {}).value || '');

  async function changerMdp(compte, obligatoire) {
    const w = await fenetre(obligatoire ? 'Choisissez votre mot de passe' : 'Changer mon mot de passe',
      '<p style="margin:0 0 6px;color:#475467;font-size:.9rem">' + (obligatoire ? 'Le mot de passe de départ doit être remplacé. ' : '') + esc(S.regle) + '</p>'
      + (obligatoire ? '' : champ('a', 'Mot de passe actuel', 'password', 'autocomplete="current-password"'))
      + champ('n1', 'Nouveau mot de passe', 'password', 'autocomplete="new-password"') + champ('n2', 'Confirmation', 'password', 'autocomplete="new-password"')
      + '<p data-err style="color:#B42318;min-height:1.3em;margin:8px 0;font-size:.88rem"></p>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end">' + (obligatoire ? '' : bouton('Annuler', 'type="button" data-a="x"')) + bouton('Enregistrer', 'type="submit"', obligatoire) + '</div>', { bloquant: obligatoire });
    return new Promise(res => {
      const e = w.f.querySelector('[data-err]'); const x = w.f.querySelector('[data-a="x"]'); if (x) x.onclick = () => { w.fin(); res(false); };
      w.f.addEventListener('submit', async (ev) => {
        ev.preventDefault(); e.textContent = '';
        const o = await base(), c = o.comptes.find(z => z.id === compte.id);
        if (!obligatoire && (await empreinte(c.sel, val(w.f, 'a'))) !== c.h) { e.textContent = 'Mot de passe actuel incorrect.'; return; }
        if (val(w.f, 'n1') !== val(w.f, 'n2')) { e.textContent = 'Les deux saisies ne sont pas identiques.'; return; }
        const m = S.faible(val(w.f, 'n1'), c.id); if (m) { e.textContent = m; return; }
        c.sel = alea(8); c.h = await empreinte(c.sel, val(w.f, 'n1')); c.provisoire = false; ecrire(o); w.fin(); res(true);
      });
    });
  }

  async function connexion() {
    const o = await base();
    const w = await fenetre('CS Pobè — Connexion',
      '<p style="margin:0 0 6px;color:#475467;font-size:.9rem">Circonscription scolaire de Pobè — entrez votre identifiant et votre mot de passe.</p>'
      + champ('u', 'Identifiant', 'text', 'autocomplete="username" autocapitalize="none" spellcheck="false"') + champ('p', 'Mot de passe', 'password', 'autocomplete="current-password"')
      + '<p data-err style="color:#B42318;min-height:1.3em;margin:8px 0;font-size:.88rem"></p>' + bouton('Se connecter', 'type="submit"', true)
      + '<p style="margin:12px 0 0;color:#667085;font-size:.78rem">Mot de passe oublié : demandez à l’administrateur de le réinitialiser (menu « Comptes et connexion »). Assistance : Maître Aimé FACHOLA, +229 01 96 51 03 33.</p>', { bloquant: true });
    setTimeout(() => w.f.querySelector('[data-k="u"]').focus(), 50);
    const e = w.f.querySelector('[data-err]');
    return new Promise(res => {
      w.f.addEventListener('submit', async (ev) => {
        ev.preventDefault(); e.textContent = '';
        const id = val(w.f, 'u').trim().toLowerCase(), mdp = val(w.f, 'p');
        if (!id || !mdp) { e.textContent = 'Indiquez votre identifiant et votre mot de passe.'; return; }
        const reste = S.blocage(APP, id); if (reste) { e.textContent = S.texteBlocage(reste); return; }
        const o2 = await base(), c = o2.comptes.find(z => z.id.toLowerCase() === id && z.actif !== false);
        if (!c || (await empreinte(c.sel, mdp)) !== c.h) {
          const r = S.echec(APP, id); w.f.querySelector('[data-k="p"]').value = '';
          e.textContent = r.bloqueMs ? S.texteBlocage(r.bloqueMs) : 'Identifiant ou mot de passe incorrect.' + (r.restants <= 3 ? ' Encore ' + r.restants + ' essai(s).' : ''); return;
        }
        S.reussite(APP, id);
        w.fin();
        if (c.provisoire || S.deDepart(mdp)) await changerMdp(c, true);
        res(c);
      });
    });
  }

  function etiquette() {
    let b = document.getElementById('compteCourant');
    if (!courant) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'compteCourant'; b.type = 'button'; b.className = 'btn btn-info btn-sm'; b.onclick = ouvrir;
      const h = document.querySelector('.bh-droite'); if (h) h.prepend(b); }
    b.textContent = courant.id + ' · ' + libRole(courant.role).split(' (')[0]; b.title = courant.nom + ' — Comptes et connexion';
  }
  async function deconnecter() {
    try { sessionStorage.removeItem(SESSION); } catch (e) { /* rien */ }
    courant = null; S.arreterInactivite(); location.reload();
  }
  async function ouvrir() {
    if (!courant) return;
    const o = await base(), admin = courant.role === 'ADMIN';
    const lignes = admin ? o.comptes.map(c => '<tr><td><b>' + esc(c.id) + '</b></td><td>' + esc(c.nom) + '</td><td>' + esc(libRole(c.role)) + '</td><td style="white-space:nowrap">'
      + bouton('Réinitialiser', 'type="button" data-r="' + esc(c.id) + '"') + (c.id === courant.id ? '' : ' ' + bouton('Supprimer', 'type="button" data-s="' + esc(c.id) + '"')) + '</td></tr>').join('') : '';
    const w = await fenetre('Comptes et connexion',
      '<p style="margin:0 0 8px">Connecté : <b>' + esc(courant.nom) + '</b> (' + esc(courant.id) + ' — ' + esc(libRole(courant.role)) + ')</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + bouton('Changer mon mot de passe', 'type="button" data-a="mdp"') + bouton('Se déconnecter', 'type="button" data-a="out"') + '</div>'
      + (admin ? '<hr style="margin:14px 0"><h3 style="margin:0 0 6px;font-size:1rem">Comptes de la circonscription</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tbody>' + lignes + '</tbody></table></div>'
        + '<h3 style="margin:14px 0 0;font-size:1rem">Ajouter un compte</h3>' + champ('ni', 'Identifiant (ex. cp4)', 'text', 'autocapitalize="none"') + champ('nn', 'Nom et prénoms')
        + '<label style="display:block;font-size:.85rem;font-weight:600;margin:8px 0 2px">Rôle</label><select data-k="nr" style="width:100%;font:inherit;padding:10px;border:1px solid #D0D5DD;border-radius:8px">' + ROLES.map(r => '<option value="' + r[0] + '">' + r[1] + '</option>').join('') + '</select>'
        + '<p data-err style="color:#B42318;min-height:1.2em;margin:8px 0;font-size:.85rem"></p>' + bouton('Ajouter (mot de passe provisoire affiché)', 'type="button" data-a="add"', true) : '<p data-err></p>')
      + '<div style="text-align:right;margin-top:12px">' + bouton('Fermer', 'type="button" data-a="f"') + '</div>', { large: true });
    const e = w.f.querySelector('[data-err]'); const q = (s) => w.f.querySelector(s);
    q('[data-a="f"]').onclick = () => w.fin();
    q('[data-a="out"]').onclick = () => { w.fin(); deconnecter(); };
    q('[data-a="mdp"]').onclick = () => { w.fin(); changerMdp(courant, false); };
    if (admin) {
      const msg = (t) => { e.style.color = '#067647'; e.textContent = t; };
      w.f.querySelectorAll('[data-r]').forEach(b => b.onclick = async () => {
        const o2 = await base(), c = o2.comptes.find(z => z.id === b.dataset.r), m = provisoire();
        c.sel = alea(8); c.h = await empreinte(c.sel, m); c.provisoire = true; ecrire(o2);
        e.style.color = '#067647'; e.innerHTML = 'Mot de passe provisoire de <b>' + esc(c.id) + '</b> : <b style="font-size:1.1rem;letter-spacing:1px">' + m + '</b> (à noter : il sera à changer à la connexion).';
      });
      w.f.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
        if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Confirmer'; return; }
        const o2 = await base(); o2.comptes = o2.comptes.filter(z => z.id !== b.dataset.s); ecrire(o2); w.fin(); ouvrir();
      });
      q('[data-a="add"]').onclick = async () => {
        e.style.color = '#B42318'; e.textContent = '';
        const id = val(w.f, 'ni').trim().toLowerCase(), nom = val(w.f, 'nn').trim();
        if (!/^[a-z0-9._-]{3,20}$/.test(id)) { e.textContent = 'Identifiant : 3 à 20 caractères (lettres, chiffres, . _ -).'; return; }
        if (!nom) { e.textContent = 'Indiquez le nom et les prénoms.'; return; }
        const o2 = await base(); if (o2.comptes.some(z => z.id.toLowerCase() === id)) { e.textContent = 'Cet identifiant existe déjà.'; return; }
        const m = provisoire(), sel = alea(8); o2.comptes.push({ id, nom, role: val(w.f, 'nr'), sel, h: await empreinte(sel, m), provisoire: true }); ecrire(o2);
        e.style.color = '#067647'; e.innerHTML = 'Compte <b>' + esc(id) + '</b> créé. Mot de passe provisoire : <b style="font-size:1.1rem;letter-spacing:1px">' + m + '</b> (à changer à la première connexion).';
      };
    }
  }
  function menu() {
    const g = document.getElementById('menuSecurite') || document.getElementById('menuGuide');
    if (!g || document.getElementById('menuComptes')) return;
    const d = document.createElement('div'); d.className = 'menu-item'; d.id = 'menuComptes'; d.setAttribute('role', 'button'); d.tabIndex = 0;
    d.innerHTML = '<span class="icon">' + (global.Icones ? global.Icones.icone('cadenas', { taille: 18 }) : '') + '</span> Comptes et connexion';
    d.onclick = ouvrir; d.onkeydown = (e) => { if (e.key === 'Enter') ouvrir(); };
    g.after(d);
  }
  async function demarrer() {
    const o = await base(); let c = null; const id = session();
    if (id) c = o.comptes.find(z => z.id === id && z.actif !== false) || null;
    if (!c) { c = await connexion(); try { sessionStorage.setItem(SESSION, c.id); } catch (e) { /* rien */ } }
    courant = c; menu(); etiquette(); setTimeout(() => { menu(); etiquette(); }, 1500);
    if (!(global.SecuriteCS && global.SecuriteCS.verrou && global.SecuriteCS.verrou.actif())) S.inactivite(20, () => deconnecter());
  }
  global.ComptesCS = { ouvrir, deconnecter, courant: () => courant };
  demarrer();
})(window);
