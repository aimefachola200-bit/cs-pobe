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
  const etat = { up: '', onglet: 'membres', annee: '', per: '', cours: '' };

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
    if (etat.up !== '*' && (!etat.up || ups.indexOf(etat.up) < 0)) etat.up = ups[0] || '';
    if (etat.up === '*' && !modeEcole()) { el.innerHTML = enTeteChoix(ups) + ensemble(ups); return; }
    if (etat.up === '*') etat.up = ups[0] || '';
    const u = ficheUP(etat.up), st = etat.up ? stats(etat.up) : null;
    const onglets = [['membres', 'Membres de l’UP'], ['seances', 'Animation pédagogique'], ['emargement', 'Émargement'], ['participation', 'Participation'], ['syntheses', 'Synthèses des évaluations'], ['epreuves', 'Épreuves de l’UP'], ['bilan', 'Bilan et perspectives']];
    let h = '<div class="page-header"><h2>Espace du RUP — unité pédagogique</h2></div>';
    h += '<div class="card"><div class="form-row">'
      + '<div class="form-group"><label>Unité pédagogique</label><select onchange="Rup.choisirUP(this.value)"' + (modeEcole() ? ' disabled' : '') + '>'
      + (modeEcole() ? '' : '<option value="*">Toutes les unités pédagogiques (vue d’ensemble)</option>')
      + ups.map(n => '<option' + (n === etat.up ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div>'
      + '<div class="form-group"><label>Année scolaire</label><input readonly value="' + esc(annee()) + '"></div></div>';
    if (!etat.up) { el.innerHTML = h + '<p>Aucune unité pédagogique enregistrée. Créez-les dans « Répertoires ».</p></div>'; return; }
    h += '<p><b>RUP :</b> ' + esc(u.rup || 'non renseigné') + (u.contact_rup ? ' (' + esc(u.contact_rup) + ')' : '') + ' &nbsp; <b>co-RUP :</b> ' + esc(u.corup || 'non renseigné')
      + ' &nbsp; <b>Écoles :</b> ' + ecolesDe(etat.up).length + ' &nbsp; <b>Membres :</b> ' + st.M.length + '</p></div>';
    h += '<div class="tabs">' + onglets.map(o => '<div class="tab' + (o[0] === etat.onglet ? ' active' : '') + '" onclick="Rup.onglet(\'' + o[0] + '\')">' + o[1] + '</div>').join('') + '</div>';
    h += '<div class="card">' + corps(st) + '</div>';
    el.innerHTML = h;
  }

  function enTeteChoix(ups) {
    return '<div class="page-header"><h2>Espace du RUP — unité pédagogique</h2></div><div class="card"><div class="form-group"><label>Unité pédagogique</label><select onchange="Rup.choisirUP(this.value)"><option value="*" selected>Toutes les unités pédagogiques (vue d’ensemble)</option>'
      + ups.map(n => '<option>' + esc(n) + '</option>').join('') + '</select></div></div>';
  }
  /** Vue d'ensemble : toutes les UP, leurs écoles, membres, activités et taux. */
  function ensemble(ups) {
    const l = ups.map(n => { const st = stats(n); return { n, ec: ecolesDe(n).length, m: st.M.length, p: st.prev, e: st.exec, te: st.tauxExec, tp: st.tauxPart }; });
    const sans = (D().ecoles || []).filter(e => !e.unite_ped).length;
    return '<div class="card"><h3>Toutes les unités pédagogiques — année ' + esc(annee()) + '</h3><p>' + ups.length + ' UP — ' + l.reduce((t, x) => t + x.ec, 0) + ' écoles rattachées — ' + l.reduce((t, x) => t + x.m, 0) + ' membres'
      + (sans ? ' — ' + sans + ' école(s) sans UP' : '') + '</p><table class="liste-classe"><thead><tr><th>UP</th><th>Écoles</th><th>Membres</th><th>Prévues</th><th>Exécutées</th><th>Exécution</th><th>Participation</th><th></th></tr></thead><tbody>'
      + l.map(x => '<tr><td>' + esc(x.n) + '</td><td>' + x.ec + '</td><td>' + x.m + '</td><td>' + x.p + '</td><td>' + x.e + '</td><td>' + fpct(x.te) + '</td><td>' + fpct(x.tp) + '</td><td><button class="btn btn-secondary" onclick="Rup.choisirUP(\'' + esc(x.n).replace(/'/g, "\\'") + '\')">Ouvrir</button></td></tr>').join('')
      + '</tbody></table></div>' + (global.SyntheseE1 ? global.SyntheseE1.vue(null) : '');
  }
  function corps(st) {
    if (etat.onglet === 'membres') return vueMembres(st);
    if (etat.onglet === 'seances') return vueSeances(st);
    if (etat.onglet === 'emargement') return vueEmargement(st);
    if (etat.onglet === 'syntheses') return vueSyntheses();
    if (etat.onglet === 'bilan') return vueBilan();
    if (etat.onglet === 'epreuves') return vueEpreuves();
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


  /* ------------------------------------------------------------------ synthèses des évaluations de l'UP (canevas CS / DDEMP) */
  const FAM = { comm_orale: 'francais', dictee: 'francais', expression_ecrite: 'francais', comprehension: 'francais', maths: 'maths' };
  const periodes = () => (global.Evaluations ? global.Evaluations.PERIODES : []);
  const cleP = (p) => p.type + '-' + p.numero;
  const sx = (a) => (a.sexe === 'F' ? 'F' : 'G');
  const tri = () => ({ G: 0, F: 0, T: 0 });
  const add = (o, a) => { o[sx(a)]++; o.T++; };
  const tx = (n, d) => (d ? Math.round(1000 * n / d) / 10 : null);
  const T3 = (o) => ({ G: tx(o.a.G, o.c.G), F: tx(o.a.F, o.c.F), T: tx(o.a.T, o.c.T) });

  /** Calcule la synthèse de l'UP pour une période (« SOMMATIVE-1 »…) et un cours (« » = tous), à partir des notes des apprenants. */
  function calculSynthese(up, cle, cours) {
    const EV = global.Evaluations, ecoles = ecolesDe(up).map(e => e.id);
    const appr = (D().apprenants || []).filter(a => ecoles.indexOf(a.ecoleId) >= 0 && (!cours || a.cours === cours));
    const notes = {}; (D().notes || []).filter(n => n.periode === cle && n.annee === annee()).forEach(n => { notes[n.apprenantId] = n; });
    const parMat = EV.MATIERES.map(m => {
      const ins = tri(), comp = tri(), att = tri();
      appr.forEach(a => {
        add(ins, a); const f = notes[a.id]; if (!f) return;
        const v = parseFloat(String(f[m.cle] === undefined ? '' : f[m.cle]).replace(',', '.'));
        if (isNaN(v)) return;
        add(comp, a); if (v >= EV.SEUIL_MATIERE) add(att, a);
      });
      const part = { G: comp.G - att.G, F: comp.F - att.F, T: comp.T - att.T }, taux = T3({ a: att, c: comp });
      return { cle: m.cle, lib: m.libelle, abr: m.abrege, ins, comp, part, att, taux, fam: FAM[m.cle] || '', renforcer: comp.T > 0 && taux.T < 50 };
    }).filter(r => r.comp.T > 0);
    const parCours = EV.COURS.map(c => {
      const ins = tri(), comp = tri(), att = tri();
      (D().apprenants || []).filter(a => ecoles.indexOf(a.ecoleId) >= 0 && a.cours === c).forEach(a => {
        add(ins, a); const f = notes[a.id]; if (!f) return;
        const r = EV.resultat(f); if (!r.aCompose) return; add(comp, a); if (r.admis) add(att, a);
      });
      return { cours: c, ins, comp, att, taux: T3({ a: att, c: comp }) };
    });
    const tot = { cours: 'TOTAL', ins: tri(), comp: tri(), att: tri() };
    parCours.forEach(r => ['G', 'F', 'T'].forEach(k => { tot.ins[k] += r.ins[k]; tot.comp[k] += r.comp[k]; tot.att[k] += r.att[k]; })); tot.taux = T3({ a: tot.att, c: tot.comp });
    return { parMat, parCours, tot, nb: appr.length };
  }

  /** Analyse et actions envisagées, remplies selon les performances (modifiables ensuite). */
  function analyseAuto(sy) {
    const out = { analyse: [], actions: [] };
    const m = sy.parMat.filter(r => r.taux.T !== null);
    if (!m.length) return { analyse: 'Aucune note saisie pour cette évaluation dans les écoles de l’UP.', actions: '' };
    const g = sy.tot.taux, bas = m.slice().sort((a, b) => a.taux.T - b.taux.T), haut = bas[bas.length - 1], faible = bas[0];
    if (g.T !== null) out.analyse.push('Taux global de réussite : ' + fpct(g.T) + ' (garçons ' + fpct(g.G) + ', filles ' + fpct(g.F) + ').');
    out.analyse.push('Discipline la mieux réussie : ' + haut.lib + ' (' + fpct(haut.taux.T) + ') ; la plus faible : ' + faible.lib + ' (' + fpct(faible.taux.T) + ').');
    m.filter(r => r.renforcer).forEach(r => out.actions.push('Renforcer les capacités des apprenants en ' + r.lib + ' (' + fpct(r.taux.T) + ') : remédiation, exercices d’entraînement et suivi des élèves en difficulté.'));
    const cons = m.filter(r => !r.renforcer && r.taux.T < 60);
    if (cons.length) out.actions.push('Consolider les acquis en ' + cons.map(r => r.lib + ' (' + fpct(r.taux.T) + ')').join(', ') + '.');
    m.filter(r => r.taux.G !== null && r.taux.F !== null && Math.abs(r.taux.G - r.taux.F) >= 10).forEach(r => {
      const bas_ = r.taux.F < r.taux.G ? 'filles' : 'garçons';
      out.analyse.push('Écart entre les sexes en ' + r.lib + ' : garçons ' + fpct(r.taux.G) + ', filles ' + fpct(r.taux.F) + '.');
      out.actions.push('Réduire l’écart de réussite en ' + r.lib + ' : encourager les ' + bas_ + ' et varier les méthodes.');
    });
    return { analyse: out.analyse.join('\n'), actions: out.actions.join('\n') };
  }
  const cleSynth = () => 'rupSynth|' + etat.up + '|' + annee() + '|' + (etat.per || '') + '|' + (etat.cours || '');
  function lireSynth() { return ((D().reglages || []).filter(r => r.id === cleSynth())[0] || {}).valeur || null; }

  function vueSyntheses() {
    const P = periodes(); if (!P.length) return '<p>Module des évaluations indisponible : rechargez l’application.</p>';
    if (!etat.per) etat.per = cleP(P.filter(p => p.type === 'SOMMATIVE')[0] || P[0]);
    const sy = calculSynthese(etat.up, etat.per, etat.cours), auto = analyseAuto(sy), sv = lireSynth() || {};
    const opt = (v, l, sel) => '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(l) + '</option>';
    return (global.SyntheseE1 ? global.SyntheseE1.vue(etat.up) : '') + '<p class="ped-aide">Les tableaux se remplissent seuls à partir des notes saisies dans les écoles de l’UP. « À renforcer », l’analyse et les actions sont proposés selon les résultats : vous pouvez les modifier.</p>'
      + '<div class="form-row"><div class="form-group"><label>Évaluation</label><select onchange="Rup.choisirPer(this.value)">' + P.map(p => opt(cleP(p), global.Evaluations.libellePeriode(p), cleP(p) === etat.per)).join('') + '</select></div>'
      + '<div class="form-group"><label>Cours</label><select onchange="Rup.choisirCours(this.value)">' + opt('', 'Tous les cours', !etat.cours) + global.Evaluations.COURS.map(c => opt(c, c, c === etat.cours)).join('') + '</select></div></div>'
      + (sy.nb ? tableSynth(sy)
        + '<div class="form-group"><label>Analyse (modifiable)</label><textarea id="rup-an" rows="4">' + esc(sv.analyse !== undefined ? sv.analyse : auto.analyse) + '</textarea></div>'
        + '<div class="form-group"><label>Actions envisagées (modifiable)</label><textarea id="rup-ac" rows="4">' + esc(sv.actions !== undefined ? sv.actions : auto.actions) + '</textarea></div>'
        + '<div class="actions"><button class="btn btn-primary" onclick="Rup.enregistrerSynth()">Enregistrer</button> <button class="btn btn-secondary" onclick="Rup.resetSynth()">Régénérer l’analyse</button> <button class="btn btn-secondary" onclick="Rup.imprimerSynth()">\uE008 Imprimer le canevas</button></div>'
        : '<p>Aucun apprenant enregistré dans les écoles de cette UP.</p>');
  }
  const g3 = (o) => '<td>' + o.G + '</td><td>' + o.F + '</td><td>' + o.T + '</td>';
  const p3 = (o) => '<td>' + fpct(o.G) + '</td><td>' + fpct(o.F) + '</td><td>' + fpct(o.T) + '</td>';
  function tableSynth(sy) {
    return '<h4>Résultats par épreuve</h4><div style="overflow:auto"><table class="liste-classe"><thead><tr><th rowspan="2">Épreuves</th><th colspan="3">Inscrits</th><th colspan="3">Ont composé</th><th colspan="3">Maîtrise partielle / seuil non atteint</th><th colspan="3">Seuil atteint</th><th colspan="3">% de réussite</th><th colspan="2">À renforcer</th></tr>'
      + '<tr>' + '<th>G</th><th>F</th><th>T</th>'.repeat(5) + '<th>Maths</th><th>Français</th></tr></thead><tbody>'
      + sy.parMat.map(r => '<tr><td>' + esc(r.lib) + '</td>' + g3(r.ins) + g3(r.comp) + g3(r.part) + g3(r.att) + p3(r.taux) + '<td>' + (r.renforcer && r.fam === 'maths' ? 'X' : '') + '</td><td>' + (r.renforcer && r.fam === 'francais' ? 'X' : '') + '</td></tr>').join('')
      + '</tbody></table></div><h4>Résultats globaux par cours</h4><div style="overflow:auto"><table class="liste-classe"><thead><tr><th rowspan="2">Cours</th><th colspan="3">Inscrits</th><th colspan="3">Ont composé</th><th colspan="3">Ont atteint le seuil</th><th colspan="3">% de réussite</th></tr><tr>' + '<th>G</th><th>F</th><th>T</th>'.repeat(4) + '</tr></thead><tbody>'
      + sy.parCours.concat([sy.tot]).map(r => '<tr' + (r.cours === 'TOTAL' ? ' style="font-weight:700"' : '') + '><td>' + r.cours + '</td>' + g3(r.ins) + g3(r.comp) + g3(r.att) + p3(r.taux) + '</tr>').join('') + '</tbody></table></div>';
  }
  function majSynth(reinit) {
    const sy = calculSynthese(etat.up, etat.per, etat.cours), auto = analyseAuto(sy);
    D().reglages = D().reglages || []; const k = cleSynth();
    D().reglages = D().reglages.filter(r => r.id !== k);
    if (!reinit) D().reglages.push({ id: k, valeur: { analyse: (document.getElementById('rup-an') || {}).value, actions: (document.getElementById('rup-ac') || {}).value } });
    A().saveData(); page(); return auto;
  }
  function imprimerSynth() {
    const sy = calculSynthese(etat.up, etat.per, etat.cours), auto = analyseAuto(sy), sv = lireSynth() || {}, u = ficheUP(etat.up);
    const lib = global.Evaluations.libellePeriode(periodes().filter(p => cleP(p) === etat.per)[0] || periodes()[0]);
    const nl = (t) => esc(t || '').replace(/\n/g, '<br>');
    imprimer('Synthèse — ' + etat.up,
      '<h3 style="text-align:center;color:#006633">SYNTHÈSE DE L’ÉVALUATION — ' + esc(lib) + '</h3><p style="text-align:center">Unité pédagogique « ' + esc(etat.up) + ' » — Cours : ' + esc(etat.cours || 'tous') + ' — Année scolaire ' + esc(annee()) + '</p>'
      + tableSynth(sy) + '<h4>Analyse</h4><p>' + nl(sv.analyse !== undefined ? sv.analyse : auto.analyse) + '</p><h4>Actions envisagées</h4><p>' + nl(sv.actions !== undefined ? sv.actions : auto.actions) + '</p>'
      + '<p style="margin-top:24px;text-align:right">Le RUP : ' + esc(u.rup || '') + '</p>');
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

  /* ------------------------------------------------------------------ épreuves de l'UP (format APC de « Pédagogie ») */
  const EP_TYPES = [['mensuelle', 'Évaluations mensuelles'], ['trimestrielle', 'Évaluations sommatives trimestrielles'], ['passage', 'Évaluation de passage'],
    ['cep_blanc', 'Examens blancs du CEP'], ['diagnostique', 'Évaluation diagnostique'], ['revision', 'Révisions générales'], ['passage_blanc', 'Examens de passage blancs']];
  const EP_STATUTS = [['proposee', 'Proposée'], ['retenue', 'Retenue par l’UP'], ['ecartee', 'Écartée']];
  const EP = { cache: {}, vue: [] };
  etat.epCours = 'CM2'; etat.epType = 'mensuelle'; etat.epPer = '';
  const epCle = () => 'rupEp|' + etat.up + '|' + annee();
  function lireEp() { return ((D().reglages || []).filter(r => r.id === epCle())[0] || {}).valeur || {}; }
  async function chargerEp(cours) {
    if (EP.cache[cours]) return EP.cache[cours];
    try {
      const ix = await (await fetch('data/pedagogie/index.json')).json();
      const d = await (await fetch('data/pedagogie/' + cours + '.json?v=' + ix.version)).json();
      EP.cache[cours] = d.epreuves || [];
    } catch (e) { EP.cache[cours] = null; }
    return EP.cache[cours];
  }
  function vueEpreuves() {
    setTimeout(rendreEp, 0);
    return '<h3>Épreuves de l’unité pédagogique</h3><p class="aide">Épreuves au format APC (sujet, corrigé, grille), générées d’après la planification annuelle : mensuelles, sommatives, fin d’année (passage) et examens blancs. L’UP retient ou écarte chaque épreuve et fixe la date ; l’épreuve se modifie dans « Pédagogie ».</p><div id="rup-ep">Chargement des épreuves…</div>';
  }
  async function rendreEp() {
    const el = document.getElementById('rup-ep'); if (!el) return;
    const liste = await chargerEp(etat.epCours);
    if (!liste) { el.innerHTML = '<p>Épreuves indisponibles : ouvrez « Pédagogie » une fois en ligne pour les charger.</p>'; return; }
    const types = EP_TYPES.filter(t => liste.some(e => e.type === t[0]));
    if (!types.some(t => t[0] === etat.epType)) etat.epType = (types[0] || [''])[0];
    const pers = []; liste.filter(e => e.type === etat.epType).forEach(e => { if (!pers.some(p => p[0] === e.periode)) pers.push([e.periode, e.periode_lib]); });
    if (!pers.some(p => p[0] === etat.epPer)) etat.epPer = (pers[0] || [''])[0];
    const sauve = lireEp();
    const lignes = liste.filter(e => e.periode === etat.epPer).sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    EP.vue = lignes;
    const opt = (l, v) => l.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
    el.innerHTML = '<div class="form-row"><div class="form-group"><label>Cours</label><select onchange="Rup.epChoix(\'c\',this.value)">' + opt(['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'].map(c => [c, c]), etat.epCours) + '</select></div>'
      + '<div class="form-group"><label>Type d’évaluation</label><select onchange="Rup.epChoix(\'t\',this.value)">' + opt(types, etat.epType) + '</select></div>'
      + '<div class="form-group"><label>Période</label><select onchange="Rup.epChoix(\'p\',this.value)">' + opt(pers, etat.epPer) + '</select></div></div>'
      + '<table class="liste-classe"><thead><tr><th>Épreuve</th><th>Durée</th><th>Choix de l’UP</th><th>Date prévue</th><th>Remarque</th></tr></thead><tbody>'
      + lignes.map((e, i) => { const s = sauve[e.cle] || {}; return '<tr><td><b>' + esc(e.discipline) + '</b></td><td>' + esc(e.duree || '') + '</td>'
        + '<td><select id="rup-ep-st-' + i + '">' + opt(EP_STATUTS, s.st || 'proposee') + '</select></td>'
        + '<td><input type="date" id="rup-ep-dt-' + i + '" value="' + esc(s.date || '') + '"></td>'
        + '<td><input id="rup-ep-rq-' + i + '" maxlength="300" value="' + esc(s.rq || '') + '"></td></tr>'; }).join('') + '</tbody></table>'
      + '<p style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="Rup.epEnregistrer()">Enregistrer les choix</button>'
      + '<button class="btn btn-secondary" onclick="Rup.epImprimerJeu(false)">Imprimer les sujets</button>'
      + '<button class="btn btn-secondary" onclick="Rup.epImprimerJeu(true)">Imprimer les corrigés</button>'
      + '<button class="btn btn-secondary" onclick="Rup.epOuvrir()">Ouvrir / modifier dans Pédagogie</button>'
      + '<button class="btn btn-secondary" onclick="Rup.epRecap()">Récapitulatif des épreuves retenues</button></p>';
  }
  function epChoix(k, v) { if (k === 'c') { etat.epCours = v; etat.epPer = ''; } else if (k === 't') { etat.epType = v; etat.epPer = ''; } else etat.epPer = v; rendreEp(); }
  function epEnregistrer() {
    const sauve = lireEp();
    EP.vue.forEach((e, i) => {
      const st = (document.getElementById('rup-ep-st-' + i) || {}).value || 'proposee', dt = (document.getElementById('rup-ep-dt-' + i) || {}).value || '', rq = (document.getElementById('rup-ep-rq-' + i) || {}).value || '';
      if (st === 'proposee' && !dt && !rq) delete sauve[e.cle];
      else sauve[e.cle] = { st, date: dt, rq: rq.slice(0, 300), cours: e.cours, lib: e.periode_lib + ' — ' + e.discipline };
    });
    D().reglages = D().reglages || []; const k = epCle();
    D().reglages = D().reglages.filter(r => r.id !== k); D().reglages.push({ id: k, valeur: sauve });
    A().saveData(); rendreEp();
  }
  async function epImprimerJeu(corrige) {
    epEnregistrer();
    const adapt = global.PedagogieCS && global.PedagogieCS.adaptateur;
    if (!global.Pedagogie || !adapt || !(await global.Pedagogie.imprimerJeu(adapt(), etat.epCours, etat.epPer, corrige))) alert('Épreuves introuvables : ouvrez « Pédagogie » une fois connecté.');
  }
  function epOuvrir() {
    epEnregistrer();
    try {
      localStorage.setItem('ped.onglet', 'epreuves');
      let f = {}; try { f = JSON.parse(localStorage.getItem('ped.filtres') || '{}') || {}; } catch (e) { f = {}; }
      f.cours = etat.epCours; f.coursManuel = 1; f.etype = etat.epType; f.eper = etat.epPer; localStorage.setItem('ped.filtres', JSON.stringify(f));
    } catch (e) { /* stockage indisponible */ }
    A().showPage('pedagogie', document.querySelector('.menu-item[data-page="pedagogie"]'));
  }
  function epRecap() {
    epEnregistrer();
    const s = lireEp(), u = ficheUP(etat.up), cs = Object.keys(s).filter(k => s[k].st === 'retenue').sort((a, b) => fr(a, b));
    imprimer('Épreuves retenues — ' + etat.up,
      '<h3 style="text-align:center;color:#006633">ÉPREUVES RETENUES PAR L’UNITÉ PÉDAGOGIQUE</h3><p style="text-align:center">UP « ' + esc(etat.up) + ' » — année scolaire ' + esc(annee()) + '</p>'
      + '<table class="liste-classe" style="width:100%"><thead><tr><th>Cours</th><th>Évaluation — épreuve</th><th>Date prévue</th><th>Remarque</th></tr></thead><tbody>'
      + (cs.length ? cs.map(k => '<tr><td>' + esc(s[k].cours || k.split('-')[0]) + '</td><td>' + esc(s[k].lib || k) + '</td><td>' + esc(s[k].date ? s[k].date.split('-').reverse().join('/') : '') + '</td><td>' + esc(s[k].rq || '') + '</td></tr>').join('')
        : '<tr><td colspan="4">Aucune épreuve retenue.</td></tr>') + '</tbody></table>'
      + '<p style="margin-top:24px;text-align:right">Le RUP : ' + esc(u.rup || '') + '</p>');
  }

  /* ------------------------------------------------------------------ bilan de fin d'année et perspectives */
  const SUGG = {
    comm_orale: ['Communication orale : conduire la situation de départ et l’oral en classe', 'Jeux de rôles et dialogues pour faire parler tous les apprenants'],
    comprehension: ['Compréhension de l’écrit : démarche d’une séquence de lecture', 'Questionnement d’un texte : items de compréhension, de langue et d’appréciation'],
    expression_ecrite: ['Production d’écrits : de la phrase au texte, avec la grille critériée', 'Remédiation en expression écrite à partir des productions des apprenants'],
    dictee: ['Dictée : préparation, correction collective et remédiation orthographique', 'Grammaire et orthographe en situation : accords et conjugaison'],
    maths: ['Résolution de problèmes : démarche de la situation-problème', 'Calcul mental et numération : consolider les acquis de base', 'Géométrie et mesures : manipulation et construction de figures'],
    est: ['Éducation scientifique et technologique : démarche d’investigation', 'Expérimentation avec le matériel local en EST'],
    es: ['Éducation sociale : morale, civisme, histoire et géographie par la stratégie d’enquête', 'Évaluer en éducation sociale : situations et grilles'],
    ea_vivant: ['Éducation artistique (arts vivants) : chant, danse et théâtre en classe'],
    ea_plastique: ['Éducation artistique (arts plastiques) : dessin, couture et travaux manuels avec le matériel local'],
    eps: ['EPS : déroulement d’une leçon (activités préparatoires, réalisation, retour au calme)'],
    anglais: ['Anglais au primaire : comprendre et parler à partir de situations simples']
  };
  const nbr = (v) => { const x = parseInt(v, 10); return isFinite(x) && x > 0 ? x : 0; };
  /** Taux de réussite cumulé par matière sur toutes les évaluations de l'année (les plus faibles d'abord). */
  function aggMatieres(up) {
    const agg = {};
    periodes().forEach(p => { calculSynthese(up, cleP(p), '').parMat.forEach(r => { const a = agg[r.cle] || (agg[r.cle] = { cle: r.cle, lib: r.lib, att: 0, comp: 0 }); a.att += r.att.T; a.comp += r.comp.T; }); });
    return Object.keys(agg).map(k => { const a = agg[k]; a.taux = tx(a.att, a.comp); return a; }).filter(a => a.comp > 0).sort((x, y) => x.taux - y.taux);
  }
  /** Suggestions de thèmes d'animation : matières dont le taux de réussite est inférieur à 60 % (au moins les trois plus faibles). */
  function suggestions(up) {
    const m = aggMatieres(up), faibles = m.filter(a => a.taux < 60), liste = faibles.length ? faibles : m.slice(0, 3);
    const out = [];
    liste.forEach(a => (SUGG[a.cle] || []).forEach(t => out.push({ cle: a.cle, lib: a.lib, taux: a.taux, theme: t })));
    return out;
  }
  const kThemes = () => 'rupThemes|' + etat.up + '|' + annee();
  const kFin = () => 'rupFin|' + etat.up + '|' + annee();
  const lireReg = (k) => ((D().reglages || []).filter(r => r.id === k)[0] || {}).valeur;
  const ecrireReg = (k, v) => { D().reglages = (D().reglages || []).filter(r => r.id !== k); D().reglages.push({ id: k, valeur: v }); A().saveData(); };
  const anneeSuiv = () => { const m = /^(\d{4})-(\d{4})$/.exec(annee()); return m ? (+m[1] + 1) + '-' + (+m[2] + 1) : ''; };
  const LIGNES_FIN = [['passage', 'Passage (évaluation sommative n° 3)'], ['blanc', 'Examen blanc du CEP'], ['cep', 'CEP (résultats de la session)']];
  /** Valeurs par défaut : passage d'après les notes saisies, inscrits au CEP d'après les fiches CEP des écoles de l'UP. */
  function finParDefaut() {
    const o = { passage: {}, blanc: {}, cep: {} };
    try {
      const t = calculSynthese(etat.up, 'SOMMATIVE-3', '').tot;
      o.passage = { iG: t.ins.G, iF: t.ins.F, pG: t.comp.G, pF: t.comp.F, aG: t.att.G, aF: t.att.F };
    } catch (e) { /* notes indisponibles */ }
    const ids = ecolesDe(etat.up).map(e => e.id), c = (D().cep || []).filter(x => ids.indexOf(x.ecoleId) >= 0);
    if (c.length) o.cep = { iG: c.filter(x => x.sexe !== 'F').length, iF: c.filter(x => x.sexe === 'F').length };
    return o;
  }
  const FIN_CH = ['iG', 'iF', 'pG', 'pF', 'aG', 'aF'];
  function vueBilan() {
    const sg = suggestions(etat.up), th = lireReg(kThemes()), fin = Object.assign(finParDefaut(), lireReg(kFin()) || {});
    const textTh = th !== undefined ? th : sg.map(s => s.theme).filter((t, i, a) => a.indexOf(t) === i).join('\n');
    let h = '<h3>Suggestions d’animations pédagogiques</h3><p class="aide">Remplies d’après les résultats de l’année : disciplines dont le taux de réussite est le plus faible.</p>';
    h += sg.length ? '<table class="liste-classe"><thead><tr><th>Discipline</th><th>Réussite</th><th>Thème suggéré</th><th></th></tr></thead><tbody>'
      + sg.map((s, i) => '<tr><td>' + esc(s.lib) + '</td><td>' + fpct(s.taux) + '</td><td>' + esc(s.theme) + '</td><td><button class="btn btn-secondary" onclick="Rup.bilanProgrammer(' + i + ')">Programmer</button></td></tr>').join('') + '</tbody></table>'
      : '<p>Aucune note saisie dans les écoles de l’UP : les suggestions apparaîtront dès la saisie des évaluations.</p>';
    h += '<h3>Thèmes d’animation pour l’année ' + esc(anneeSuiv()) + '</h3><p class="aide">Liste modifiable, proposée d’après les suggestions ; une ligne par thème.</p>'
      + '<textarea id="rup-th" rows="6" style="width:100%">' + esc(textTh) + '</textarea>'
      + '<p style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="Rup.bilanThemes(\'save\')">Enregistrer les thèmes</button>'
      + '<button class="btn btn-secondary" onclick="Rup.bilanThemes(\'auto\')">Remplir d’après les suggestions</button>'
      + '<button class="btn btn-secondary" onclick="Rup.bilanThemes(\'print\')">Imprimer</button></p>';
    h += '<h3>Résultats de fin d’année</h3><p class="aide">Passage : calculé d’après les notes ; examen blanc et CEP : à saisir. Les pourcentages se calculent seuls.</p>'
      + '<div style="overflow-x:auto"><table class="liste-classe"><thead><tr><th>Évaluation</th><th>Inscrits G</th><th>Inscrits F</th><th>Présentés G</th><th>Présentés F</th><th>Admis G</th><th>Admis F</th><th>Réussite G</th><th>Réussite F</th><th>Réussite</th></tr></thead><tbody>'
      + LIGNES_FIN.map(([k, lib]) => { const v = fin[k] || {}, pG = nbr(v.pG), pF = nbr(v.pF), aG = nbr(v.aG), aF = nbr(v.aF);
        return '<tr><td>' + esc(lib) + '</td>' + FIN_CH.map(c => '<td><input type="number" min="0" style="width:64px" id="rup-fin-' + k + '-' + c + '" value="' + (v[c] === undefined || v[c] === null ? '' : esc(v[c])) + '"></td>').join('')
          + '<td>' + fpct(tx(aG, pG)) + '</td><td>' + fpct(tx(aF, pF)) + '</td><td><b>' + fpct(tx(aG + aF, pG + pF)) + '</b></td></tr>'; }).join('') + '</tbody></table></div>'
      + '<p style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="Rup.bilanFin(\'save\')">Enregistrer les résultats</button><button class="btn btn-secondary" onclick="Rup.bilanFin(\'print\')">Imprimer le bilan</button></p>';
    return h;
  }
  function bilanProgrammer(i) {
    const s = suggestions(etat.up)[i]; if (!s) return;
    D().rupSeances = D().rupSeances || [];
    if (!D().rupSeances.some(x => x.up === etat.up && x.annee === annee() && x.theme === s.theme)) D().rupSeances.push({ id: A().uid(), up: etat.up, annee: annee(), date: '', type: 'Animation pédagogique', theme: s.theme, lieu: '', prevue: true, executee: false, observations: 'Suggérée d’après les résultats en ' + s.lib + ' (' + fpct(s.taux) + ').', presents: [] });
    A().saveData(); alert('Thème programmé : retrouvez-le dans « Animation pédagogique » pour fixer la date.');
  }
  function bilanThemes(a) {
    const el = document.getElementById('rup-th'); if (!el) return;
    if (a === 'auto') { el.value = suggestions(etat.up).map(s => s.theme).filter((t, i, x) => x.indexOf(t) === i).join('\n'); return; }
    ecrireReg(kThemes(), el.value);
    if (a === 'print') { const u = ficheUP(etat.up);
      imprimer('Thèmes — ' + etat.up, '<h3 style="text-align:center;color:#006633">THÈMES D’ANIMATION PÉDAGOGIQUE — ANNÉE ' + esc(anneeSuiv()) + '</h3><p style="text-align:center">Unité pédagogique « ' + esc(etat.up) + ' »</p><ol>'
        + el.value.split('\n').filter(t => t.trim()).map(t => '<li>' + esc(t.trim()) + '</li>').join('') + '</ol><p style="margin-top:24px;text-align:right">Le RUP : ' + esc(u.rup || '') + '</p>'); }
    else alert('Thèmes enregistrés.');
  }
  function bilanFin(a) {
    const v = {}; LIGNES_FIN.forEach(([k]) => { v[k] = {}; FIN_CH.forEach(c => { const e = document.getElementById('rup-fin-' + k + '-' + c); if (e && e.value !== '') v[k][c] = nbr(e.value); }); });
    ecrireReg(kFin(), v);
    if (a !== 'print') { page(); return; }
    const u = ficheUP(etat.up);
    imprimer('Bilan de fin d’année — ' + etat.up, '<h3 style="text-align:center;color:#006633">BILAN DE FIN D’ANNÉE — RÉSULTATS</h3><p style="text-align:center">Unité pédagogique « ' + esc(etat.up) + ' » — année scolaire ' + esc(annee()) + '</p>'
      + '<table class="liste-classe" style="width:100%"><thead><tr><th>Évaluation</th><th>Inscrits</th><th>Présentés</th><th>Admis</th><th>Réussite G</th><th>Réussite F</th><th>Réussite</th></tr></thead><tbody>'
      + LIGNES_FIN.map(([k, lib]) => { const o = v[k] || {}, pG = nbr(o.pG), pF = nbr(o.pF), aG = nbr(o.aG), aF = nbr(o.aF);
        return '<tr><td>' + esc(lib) + '</td><td>' + (nbr(o.iG) + nbr(o.iF)) + '</td><td>' + (pG + pF) + '</td><td>' + (aG + aF) + '</td><td>' + fpct(tx(aG, pG)) + '</td><td>' + fpct(tx(aF, pF)) + '</td><td><b>' + fpct(tx(aG + aF, pG + pF)) + '</b></td></tr>'; }).join('') + '</tbody></table>'
      + '<p style="margin-top:24px;text-align:right">Le RUP : ' + esc(u.rup || '') + '</p>');
  }

  global.Extra = global.Extra || { pages: {} };
  global.Extra.pages.rup = page;
  global.Rup = { page, stats, membres, choisirUP: (n) => { etat.up = n; page(); }, onglet: (o) => { etat.onglet = o; page(); },
    formSeance, enregistrerSeance, supprimerSeance, imprimerMembres, imprimerEmargement, imprimerParticipation,
    choisirPer: (v) => { etat.per = v; page(); }, choisirCours: (v) => { etat.cours = v; page(); }, enregistrerSynth: () => { majSynth(false); }, resetSynth: () => { majSynth(true); }, imprimerSynth, calculSynthese, analyseAuto,
    epChoix, epEnregistrer, epImprimerJeu, epOuvrir, epRecap,
    bilanProgrammer, bilanThemes, bilanFin,
    emarger, majLigne, majObs, retirer, ajouter, signer, signerRup, enregistrerFeuille };
})(window);
