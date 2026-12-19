/* République du Bénin — MEMP — Espace du RUP (responsable d'unité pédagogique)
   Chaîne : école → UP → CS → DDEMP.
   • Membres de l'UP : remplis automatiquement depuis le personnel enseignant et les directeurs des écoles de l'UP
     (fonction, école de provenance) ;
   • séances d'animation pédagogique : date, thème, type, prévue / exécutée, présents ;
   • feuille d'émargement imprimable (séance, ou liste vierge) ;
   • participation : taux par séance et par enseignant, taux d'exécution des activités de l'UP.
   Données : data.rupSeances (sauvegardées et synchronisées comme les autres collections).
   Conception : Maître Aimé FACHOLA — Tél. +229 01 96 51 03 33 */
(function (global) {
  'use strict';
  const A = () => global.AppBridge;
  const D = () => A().data;
  const esc = (t) => A().echapper(t == null ? '' : String(t));
  const TYPES = ['Animation pédagogique', 'Leçon modèle', 'Atelier', 'Évaluation / épreuves', 'Autre'];
  const fr = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' });
  const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : null);
  const fpct = (v) => (v === null || v === undefined ? '—' : String(v).replace('.', ',') + ' %');
  const etat = { up: '', onglet: 'membres', annee: '' };

  const modeEcole = () => !!(global.Config && global.Config.estEcole && global.Config.estEcole());
  const actif = (p) => (global.Carriere && global.Carriere.estActif ? global.Carriere.estActif(p) : true);
  const annee = () => etat.annee || A().anneeActive();

  function listeUP() {
    const noms = (D().unites || []).map(u => u.nom).filter(Boolean);
    (D().ecoles || []).forEach(e => { if (e.unite_ped && noms.indexOf(e.unite_ped) < 0) noms.push(e.unite_ped); });
    return noms.sort(fr);
  }
  function ficheUP(nom) { return (D().unites || []).filter(u => u.nom === nom)[0] || { nom }; }
  function ecolesDe(up) { return (D().ecoles || []).filter(e => e.unite_ped === up).sort((a, b) => fr(a.nom || '', b.nom || '')); }

  /** Membres de l'UP : enseignants et directeurs en activité des écoles de l'UP (rien à saisir). */
  function membres(up) {
    const ec = ecolesDe(up), ids = {};
    ec.forEach(e => { ids[e.id] = e; });
    const u = ficheUP(up);
    const norm = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
    const l = (D().personnel || []).filter(p => ids[p.ecoleId] && (p.categorie || 'Enseignant') === 'Enseignant' && actif(p))
      .map(p => {
        const role = norm(p.nom + ' ' + (p.prenoms || '')) === norm(u.rup) && u.rup ? 'RUP'
          : (u.corup && norm(p.nom + ' ' + (p.prenoms || '')) === norm(u.corup) ? 'co-RUP' : '');
        return { id: p.id, nom: [p.nom, p.prenoms].filter(Boolean).join(' '), fonction: p.fonction || 'Enseignant', ecole: ids[p.ecoleId].nom || '', tel: p.telephone || '', role };
      });
    l.sort((a, b) => fr(a.ecole, b.ecole) || fr(a.nom, b.nom));
    return l;
  }

  /** Statut d'un membre à une séance : « present », « absent_motive », « absent_sans » (feuille d'émargement, sinon liste des présents). */
  function statutDe(s, mid) {
    if (s.emargement) { const r = s.emargement.filter(x => x.pid === mid)[0]; return r ? r.statut : 'absent_sans'; }
    return (s.presents || []).indexOf(mid) >= 0 ? 'present' : 'absent_sans';
  }
  const seances = (up) => (D().rupSeances || []).filter(s => s.up === up && s.annee === annee()).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

  /** Statistiques de l'UP : exécution des activités, participation par séance et par membre. */
  function stats(up) {
    const M = membres(up), S = seances(up);
    const exec = S.filter(s => s.executee), prev = S.filter(s => s.prevue);
    const parMembre = M.map(m => {
      const pr = exec.filter(s => statutDe(s, m.id) === 'present').length;
      const am = exec.filter(s => statutDe(s, m.id) === 'absent_motive').length;
      return Object.assign({}, m, { presences: pr, abs_motivees: am, abs_sans: exec.length - pr - am, taux: pct(pr, exec.length) });
    });
    const parSeance = S.map(s => {
      const n = M.filter(m => statutDe(s, m.id) === 'present').length;
      return Object.assign({}, s, { nb: n, taux: s.executee ? pct(n, M.length) : null });
    });
    const tauxExec = prev.length ? pct(prev.filter(s => s.executee).length, prev.length) : null;
    const tp = parSeance.filter(s => s.executee && s.taux !== null);
    const tauxPart = tp.length ? Math.round((10 * tp.reduce((t, s) => t + s.taux, 0)) / tp.length) / 10 : null;
    return { M, S, exec: exec.length, prev: prev.length, tauxExec, tauxPart, parMembre, parSeance };
  }

  function entete() {
    try { return A().enteteDocument({}); } catch (e) { return '<h3 style="text-align:center">RÉPUBLIQUE DU BÉNIN</h3>'; }
  }
  function imprimer(titre, corps) {
    A().openModal(titre, '<div id="rup-doc" style="padding:8px">' + entete() + corps + '</div><div class="text-center mt-15"><button class="btn btn-primary" onclick="window.print()">\uE008 Imprimer</button></div>');
  }
  const fd = (d) => { try { return A().formatDate(d); } catch (e) { return d || ''; } };

  /* ------------------------------------------------------------------ page */
  function page() {
    const el = document.getElementById('rup'); if (!el) return;
    const ups = listeUP();
    if (modeEcole()) { const e = A().ecoleDuPoste && A().ecoleDuPoste(); if (e && e.unite_ped) etat.up = e.unite_ped; }
    if (!etat.up || ups.indexOf(etat.up) < 0) etat.up = ups[0] || '';
    const u = ficheUP(etat.up), st = etat.up ? stats(etat.up) : null;
    const onglets = [['membres', 'Membres de l’UP'], ['seances', 'Animation pédagogique'], ['emargement', 'Émargement'], ['participation', 'Participation']];
    let h = '<div class="page-header"><h2>Espace du RUP — unité pédagogique</h2></div>';
    h += '<div class="card"><div class="form-row">'
      + '<div class="form-group"><label>Unité pédagogique</label><select onchange="Rup.choisirUP(this.value)"' + (modeEcole() ? ' disabled' : '') + '>'
      + ups.map(n => '<option' + (n === etat.up ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div>'
      + '<div class="form-group"><label>Année scolaire</label><input readonly value="' + esc(annee()) + '"></div></div>';
    if (!etat.up) { el.innerHTML = h + '<p>Aucune unité pédagogique enregistrée. Créez-les dans « Répertoires ».</p></div>'; return; }
    h += '<p><b>RUP :</b> ' + esc(u.rup || 'non renseigné') + (u.contact_rup ? ' (' + esc(u.contact_rup) + ')' : '') + ' &nbsp; <b>co-RUP :</b> ' + esc(u.corup || 'non renseigné')
      + ' &nbsp; <b>Écoles :</b> ' + ecolesDe(etat.up).length + ' &nbsp; <b>Membres :</b> ' + st.M.length + '</p></div>';
    h += '<div class="tabs">' + onglets.map(o => '<div class="tab' + (o[0] === etat.onglet ? ' active' : '') + '" onclick="Rup.onglet(\'' + o[0] + '\')">' + o[1] + '</div>').join('') + '</div>';
    h += '<div class="card">' + corps(st) + '</div>';
    el.innerHTML = h;
  }

  function corps(st) {
    if (etat.onglet === 'membres') return vueMembres(st);
    if (etat.onglet === 'seances') return vueSeances(st);
    if (etat.onglet === 'emargement') return vueEmargement(st);
    return vueParticipation(st);
  }

  function tableMembres(M, avecTaux) {
    return '<table class="liste-classe"><thead><tr><th>N°</th><th>Nom et prénoms</th><th>Fonction</th><th>École de provenance</th><th>Téléphone</th>'
      + (avecTaux ? '<th>Présences</th><th>Abs. motivées</th><th>Abs. sans motif</th><th>Participation</th>' : '') + '</tr></thead><tbody>'
      + M.map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(m.nom) + (m.role ? ' <b>(' + m.role + ')</b>' : '') + '</td><td>' + esc(m.fonction) + '</td><td>' + esc(m.ecole) + '</td><td>' + esc(m.tel) + '</td>'
        + (avecTaux ? '<td>' + m.presences + '</td><td>' + m.abs_motivees + '</td><td>' + m.abs_sans + '</td><td>' + fpct(m.taux) + '</td>' : '') + '</tr>').join('')
      + '</tbody></table>';
  }

  function vueMembres(st) {
    return '<p class="ped-aide">Liste remplie automatiquement à partir du personnel enseignant et des directeurs en activité des écoles de l’UP.</p>'
      + '<div class="actions"><button class="btn btn-primary" onclick="Rup.imprimerMembres()">\uE008 Liste des membres (imprimer)</button></div>'
      + (st.M.length ? tableMembres(st.M) : '<p>Aucun membre : rattachez les écoles à cette UP (fiche de l’école, « Unité pédagogique ») et enregistrez leur personnel.</p>');
  }

  function vueSeances(st) {
    return '<div class="actions"><button class="btn btn-success" onclick="Rup.formSeance()">+ Nouvelle séance</button></div>'
      + (st.S.length ? '<table class="liste-classe"><thead><tr><th>Date</th><th>Thème</th><th>Type</th><th>Prévue</th><th>Exécutée</th><th>Présents</th><th>Participation</th><th></th></tr></thead><tbody>'
        + st.parSeance.map(s => '<tr><td>' + esc(fd(s.date)) + '</td><td>' + esc(s.theme) + '</td><td>' + esc(s.type) + '</td><td>' + (s.prevue ? 'oui' : 'non') + '</td><td>' + (s.executee ? 'oui' : 'non') + '</td>'
          + '<td>' + s.nb + ' / ' + st.M.length + '</td><td>' + fpct(s.taux) + '</td>'
          + '<td><button class="btn btn-primary" onclick="Rup.emarger(\'' + s.id + '\')">Émarger</button> <button class="btn btn-secondary" onclick="Rup.formSeance(\'' + s.id + '\')">Modifier</button> <button class="btn btn-danger" onclick="Rup.supprimerSeance(\'' + s.id + '\')">Supprimer</button></td></tr>').join('')
        + '</tbody></table>' : '<p>Aucune séance enregistrée pour cette année.</p>');
  }

  function vueEmargement(st) {
    return '<p class="ped-aide">Feuille remplie automatiquement avec les membres de l’UP : modifiable (ajout, retrait), avec signature sur écran (tablette, téléphone), absents avec ou sans motif et observations du RUP. Elle sert au calcul de la participation de chaque enseignant.</p>'
      + '<div class="actions"><button class="btn btn-primary" onclick="Rup.imprimerEmargement(\'\')">\uE008 Feuille vierge</button></div>'
      + (st.S.length ? '<ul>' + st.S.map(s => '<li>' + esc(fd(s.date)) + ' — ' + esc(s.theme) + (s.emargement ? ' <i>(feuille remplie)</i>' : '') + ' <button class="btn btn-success" onclick="Rup.emarger(\'' + s.id + '\')">Émarger / signer</button>'
        + ' <button class="btn btn-secondary" onclick="Rup.imprimerEmargement(\'' + s.id + '\')">Imprimer</button></li>').join('') + '</ul>' : '<p>Créez d’abord une séance (onglet « Animation pédagogique »).</p>');
  }

  function vueParticipation(st) {
    return '<div class="grille" style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px">'
      + [['Activités prévues', st.prev], ['Activités exécutées', st.exec], ['Taux d’exécution', fpct(st.tauxExec)], ['Participation moyenne', fpct(st.tauxPart)]]
        .map(k => '<div class="card" style="min-width:150px"><div>' + k[0] + '</div><b style="font-size:22px">' + k[1] + '</b></div>').join('') + '</div>'
      + '<div class="actions"><button class="btn btn-primary" onclick="Rup.imprimerParticipation()">\uE008 Bilan de participation (imprimer)</button></div>'
      + (st.M.length ? tableMembres(st.parMembre, true) : '<p>Aucun membre.</p>');
  }

  /* ------------------------------------------------------------------ formulaires et actions */
  function formSeance(id) {
    const st = stats(etat.up);
    const s = id ? (D().rupSeances || []).filter(x => x.id === id)[0] || {} : { presents: st.M.map(m => m.id), prevue: true };
    const pres = s.presents || [];
    A().openModal(id ? 'Modifier la séance' : 'Nouvelle séance d’animation pédagogique',
      '<div class="form-row"><div class="form-group"><label>Date</label><input type="date" id="rup-date" value="' + esc(s.date || '') + '"></div>'
      + '<div class="form-group"><label>Type</label><select id="rup-type">' + TYPES.map(t => '<option' + (t === (s.type || TYPES[0]) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div></div>'
      + '<div class="form-group"><label>Thème</label><input id="rup-theme" value="' + esc(s.theme || '') + '"></div>'
      + '<div class="form-group"><label>Lieu (école d’accueil)</label><select id="rup-lieu"><option value="">—</option>' + ecolesDe(etat.up).map(e => '<option' + (e.nom === s.lieu ? ' selected' : '') + '>' + esc(e.nom) + '</option>').join('') + '</select></div>'
      + '<div class="form-row"><label><input type="checkbox" id="rup-prevue"' + (s.prevue ? ' checked' : '') + '> Prévue au calendrier</label> '
      + '<label><input type="checkbox" id="rup-exec"' + (s.executee ? ' checked' : '') + '> Exécutée</label></div>'
      + '<div class="form-group"><label>Présents</label><div style="max-height:240px;overflow:auto;border:1px solid #cbd5e1;padding:6px">'
      + st.M.map(m => '<label style="display:block"><input type="checkbox" class="rup-pres" value="' + esc(m.id) + '"' + (pres.indexOf(m.id) >= 0 ? ' checked' : '') + '> ' + esc(m.nom) + ' — ' + esc(m.ecole) + '</label>').join('') + '</div></div>'
      + '<div class="form-group"><label>Observations</label><textarea id="rup-obs" rows="3">' + esc(s.observations || '') + '</textarea></div>'
      + '<div class="actions"><button class="btn btn-primary" onclick="Rup.enregistrerSeance(\'' + (id || '') + '\')">Enregistrer</button> <button class="btn btn-secondary" onclick="closeModal()">Annuler</button></div>');
  }

  function enregistrerSeance(id) {
    const v = (k) => document.getElementById(k);
    const d = { up: etat.up, annee: annee(), date: v('rup-date').value, type: v('rup-type').value, theme: v('rup-theme').value.trim(), lieu: v('rup-lieu').value,
      prevue: v('rup-prevue').checked, executee: v('rup-exec').checked, observations: v('rup-obs').value.trim(),
      presents: [].slice.call(document.querySelectorAll('.rup-pres:checked')).map(x => x.value) };
    if (!d.date && !d.theme) { alert('Indiquez au moins la date ou le thème.'); return; }
    D().rupSeances = D().rupSeances || [];
    const ex = id ? D().rupSeances.filter(x => x.id === id)[0] : null;
    if (ex && ex.emargement) delete d.presents;   // la feuille d'émargement fait foi
    if (ex) Object.assign(ex, d); else D().rupSeances.push(Object.assign({ id: A().uid() }, d));
    A().saveData(); A().closeModal(); page();
  }
  function supprimerSeance(id) {
    if (!confirm('Supprimer cette séance ?')) return;
    D().rupSeances = (D().rupSeances || []).filter(x => x.id !== id); A().saveData(); page();
  }

  function imprimerMembres() {
    const st = stats(etat.up), u = ficheUP(etat.up);
    imprimer('Membres de l’UP — ' + etat.up, '<h3 style="text-align:center;color:#006633">LISTE DES MEMBRES DE L’UNITÉ PÉDAGOGIQUE « ' + esc(etat.up) + ' »</h3><p>Année scolaire ' + esc(annee()) + ' — RUP : ' + esc(u.rup || '') + ' — co-RUP : ' + esc(u.corup || '') + '</p>' + tableMembres(st.M));
  }
  const STATUTS = { present: 'Présent(e)', absent_motive: 'Absent(e) avec motif', absent_sans: 'Absent(e) sans motif' };
  let E = null;   // feuille en cours d'édition

  function lignesDe(s, M) {
    if (s.emargement) return s.emargement.map(r => Object.assign({}, r));
    return M.map(m => ({ pid: m.id, nom: m.nom, fonction: m.fonction, ecole: m.ecole, statut: (s.presents || []).indexOf(m.id) >= 0 ? 'present' : 'absent_sans', motif: '', signature: '' }));
  }
  function emarger(sid) {
    const s = (D().rupSeances || []).filter(x => x.id === sid)[0]; if (!s) return;
    const M = stats(s.up).M;
    E = { sid, rows: lignesDe(s, M), obs: s.obsRup || '', sigRup: s.sigRup || '' };
    feuille();
  }
  function feuille() {
    const s = (D().rupSeances || []).filter(x => x.id === E.sid)[0] || {};
    const r = E.rows, np = r.filter(x => x.statut === 'present').length;
    A().openModal('Émargement — ' + esc(s.theme || fd(s.date)),
      '<p><b>' + esc(s.up) + '</b> — ' + esc(fd(s.date)) + ' — ' + esc(s.theme || '') + '<br>Présents : ' + np + ' / ' + r.length + ' (' + fpct(pct(np, r.length)) + ')</p>'
      + '<div style="overflow:auto"><table class="liste-classe"><thead><tr><th>N°</th><th>Nom et prénoms</th><th>École</th><th>Statut</th><th>Motif</th><th>Signature</th><th></th></tr></thead><tbody>'
      + r.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(x.nom) + '<br><small>' + esc(x.fonction) + '</small></td><td>' + esc(x.ecole) + '</td>'
        + '<td><select onchange="Rup.majLigne(' + i + ',\'statut\',this.value)">' + Object.keys(STATUTS).map(k => '<option value="' + k + '"' + (k === x.statut ? ' selected' : '') + '>' + STATUTS[k] + '</option>').join('') + '</select></td>'
        + '<td><input style="width:130px" value="' + esc(x.motif) + '" ' + (x.statut === 'present' ? 'disabled' : '') + ' onchange="Rup.majLigne(' + i + ',\'motif\',this.value,1)"></td>'
        + '<td>' + (x.signature ? '<img src="' + x.signature + '" alt="Signature" style="height:34px;max-width:110px">' : '') + (x.statut === 'present' ? ' <button class="btn btn-secondary" onclick="Rup.signer(' + i + ')">' + (x.signature ? 'Refaire' : 'Signer') + '</button>' : '') + '</td>'
        + '<td><button class="btn btn-danger" title="Retirer de la feuille" onclick="Rup.retirer(' + i + ')">×</button></td></tr>').join('')
      + '</tbody></table></div>'
      + '<div class="form-row" style="margin-top:8px"><input id="rup-xn" placeholder="Participant à ajouter : nom et prénoms"> <input id="rup-xf" placeholder="Fonction"> <input id="rup-xe" placeholder="École"> <button class="btn btn-secondary" onclick="Rup.ajouter()">+ Ajouter</button></div>'
      + '<div class="form-group"><label>Observations du RUP</label><textarea id="rup-obsrup" rows="3" onchange="Rup.majObs(this.value)">' + esc(E.obs) + '</textarea></div>'
      + '<div>Signature du RUP : ' + (E.sigRup ? '<img src="' + E.sigRup + '" alt="Signature du RUP" style="height:40px">' : '<i>non signée</i>') + ' <button class="btn btn-secondary" onclick="Rup.signerRup()">' + (E.sigRup ? 'Refaire' : 'Signer') + '</button></div>'
      + '<div class="actions" style="margin-top:10px"><button class="btn btn-primary" onclick="Rup.enregistrerFeuille()">Enregistrer</button> <button class="btn btn-secondary" onclick="Rup.imprimerEmargement(\'' + E.sid + '\',true)">\uE008 Imprimer</button> <button class="btn btn-secondary" onclick="closeModal()">Fermer</button></div>');
  }
  function majLigne(i, k, v, sansRedessin) {
    E.rows[i][k] = v;
    if (k === 'statut' && v !== 'present') E.rows[i].signature = '';
    if (!sansRedessin) { E.obs = (document.getElementById('rup-obsrup') || {}).value || E.obs; feuille(); }
  }
  function majObs(v) { E.obs = v; }
  function retirer(i) { E.rows.splice(i, 1); feuille(); }
  function ajouter() {
    const n = (document.getElementById('rup-xn').value || '').trim(); if (!n) { alert('Indiquez le nom du participant.'); return; }
    E.obs = (document.getElementById('rup-obsrup') || {}).value || E.obs;
    E.rows.push({ pid: 'x' + A().uid(), nom: n, fonction: document.getElementById('rup-xf').value, ecole: document.getElementById('rup-xe').value, statut: 'present', motif: '', signature: '' });
    feuille();
  }
  function capturer(nom, actuelle, apres) {
    if (!global.Pieces || !global.Pieces.capturerSignature) { alert('Signature indisponible : rechargez l’application.'); return; }
    E.obs = (document.getElementById('rup-obsrup') || {}).value || E.obs;
    global.Pieces.capturerSignature(nom, actuelle, (img) => { apres(img); feuille(); });
  }
  function signer(i) { capturer(E.rows[i].nom, E.rows[i].signature, (img) => { E.rows[i].signature = img; }); }
  function signerRup() { capturer('RUP — ' + etat.up, E.sigRup, (img) => { E.sigRup = img; }); }
  function enregistrerFeuille() {
    const s = (D().rupSeances || []).filter(x => x.id === E.sid)[0]; if (!s) return;
    E.obs = (document.getElementById('rup-obsrup') || {}).value || E.obs;
    s.emargement = E.rows.map(x => Object.assign({}, x));
    s.presents = E.rows.filter(x => x.statut === 'present' && String(x.pid).charAt(0) !== 'x').map(x => x.pid);
    s.obsRup = E.obs; s.sigRup = E.sigRup;
    if (E.rows.some(x => x.statut === 'present')) s.executee = true;
    A().saveData(); A().closeModal(); page();
  }

  function imprimerEmargement(id, courant) {
    const s = id ? (D().rupSeances || []).filter(x => x.id === id)[0] : null;
    const M = stats(etat.up).M;
    const rows = courant && E && E.sid === id ? E.rows : (s ? lignesDe(s, M) : M.map(m => ({ nom: m.nom, fonction: m.fonction, ecole: m.ecole, statut: '', motif: '', signature: '' })));
    const vierge = !s;
    const pres = rows.filter(x => !vierge && x.statut === 'present'), abs = rows.filter(x => !vierge && x.statut && x.statut !== 'present');
    const obs = s ? (courant && E ? E.obs : s.obsRup) : '', sg = s ? (courant && E ? E.sigRup : s.sigRup) : '';
    const lignes = (vierge ? rows : pres).map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(m.nom) + '</td><td>' + esc(m.fonction) + '</td><td>' + esc(m.ecole) + '</td><td style="width:120px;height:30px">' + (m.signature ? '<img src="' + m.signature + '" alt="" style="height:28px;max-width:110px">' : '') + '</td></tr>').join('');
    const absents = abs.length ? '<h4>Absents</h4><table class="liste-classe"><thead><tr><th>N°</th><th>Nom et prénoms</th><th>École</th><th>Absence</th><th>Motif</th></tr></thead><tbody>'
      + abs.map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(m.nom) + '</td><td>' + esc(m.ecole) + '</td><td>' + (m.statut === 'absent_motive' ? 'avec motif' : 'sans motif') + '</td><td>' + esc(m.statut === 'absent_motive' ? m.motif : '') + '</td></tr>').join('') + '</tbody></table>' : '';
    const nm = rows.filter(x => !String(x.pid || '').startsWith('x')).length;
    imprimer('Émargement — ' + etat.up,
      '<h3 style="text-align:center;color:#006633">FEUILLE D’ÉMARGEMENT — UNITÉ PÉDAGOGIQUE « ' + esc(etat.up) + ' »</h3>'
      + '<p>Année scolaire ' + esc(annee()) + '<br>Date : ' + (s && s.date ? esc(fd(s.date)) : '……………………') + ' &nbsp; Lieu : ' + (s && s.lieu ? esc(s.lieu) : '……………………')
      + '<br>Thème : ' + (s && s.theme ? esc(s.theme) : '…………………………………………………………')
      + (vierge ? '' : '<br>Présents : ' + pres.length + ' — absents : ' + abs.length + ' — participation : ' + fpct(pct(pres.filter(x => !String(x.pid).startsWith('x')).length, nm))) + '</p>'
      + '<h4>' + (vierge ? 'Participants' : 'Présents') + '</h4><table class="liste-classe"><thead><tr><th>N°</th><th>Nom et prénoms</th><th>Fonction</th><th>École de provenance</th><th class="emargement">Signature</th></tr></thead><tbody>' + lignes + '</tbody></table>'
      + absents
      + '<h4>Observations du RUP</h4><div style="min-height:50px;border:1px solid #cbd5e1;padding:6px">' + esc(obs || '') + '</div>'
      + '<p style="margin-top:24px">Le RUP : ' + esc(ficheUP(etat.up).rup || '') + '<br>' + (sg ? '<img src="' + sg + '" alt="Signature du RUP" style="height:50px">' : '') + '</p>');
  }
  function imprimerParticipation() {
    const st = stats(etat.up);
    imprimer('Participation — ' + etat.up,
      '<h3 style="text-align:center;color:#006633">BILAN DES ACTIVITÉS DE L’UP « ' + esc(etat.up) + ' » — ' + esc(annee()) + '</h3>'
      + '<p>Activités prévues : ' + st.prev + ' — exécutées : ' + st.exec + ' — taux d’exécution : ' + fpct(st.tauxExec) + ' — participation moyenne : ' + fpct(st.tauxPart) + '</p>'
      + '<table class="liste-classe"><thead><tr><th>Date</th><th>Thème</th><th>Exécutée</th><th>Présents</th><th>Participation</th></tr></thead><tbody>'
      + st.parSeance.map(s => '<tr><td>' + esc(fd(s.date)) + '</td><td>' + esc(s.theme) + '</td><td>' + (s.executee ? 'oui' : 'non') + '</td><td>' + s.nb + ' / ' + st.M.length + '</td><td>' + fpct(s.taux) + '</td></tr>').join('') + '</tbody></table>'
      + '<h4>Participation de chaque enseignant</h4>' + tableMembres(st.parMembre, true));
  }

  global.Extra = global.Extra || { pages: {} };
  global.Extra.pages.rup = page;
  global.Rup = { page, stats, membres, choisirUP: (n) => { etat.up = n; page(); }, onglet: (o) => { etat.onglet = o; page(); },
    formSeance, enregistrerSeance, supprimerSeance, imprimerMembres, imprimerEmargement, imprimerParticipation,
    emarger, majLigne, majObs, retirer, ajouter, signer, signerRup, enregistrerFeuille };
})(window);
