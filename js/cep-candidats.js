/* République du Bénin — MEMP — CS Pobè
   Statistiques des candidats au CEP (session de juin) : les candidats d'une école sont les candidats « CEP + entrée en 6e » et « Vie active »
   (élèves encore scolarisés rattrapés par le critère d'âge : garçon de 16 ans et plus, fille de 17 ans et plus l'année de l'examen) ;
   les candidats libres (candidats autonomes, non scolarisés) ne sont pas des candidats de l'école : ils sont inscrits au registre de la DDEMP. Décompte école par école, par secteur et pour la circonscription ; reprise des fiches d'inscription ; exports Excel, Word et PDF.
   Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const App = () => global.AppBridge, esc = (v) => App().echapper(v);
  const SESSION = 'juin 2027', OPT_6E = 'CEP + entrée en 6e', OPT_VA = 'Vie active', OPT_LIB = 'Candidat libre';
  const AGE_MIN = { M: 16, F: 17 };
  const CHAMPS = ['sixG', 'sixF', 'vaG', 'vaF', 'libG', 'libF'];
  const n = (x) => { const k = parseInt(x, 10); return Number.isFinite(k) && k > 0 ? k : 0; };
  const rempli = (x) => x !== '' && x !== undefined && x !== null;
  const U = (k) => String(k).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const anneeExamen = () => parseInt(String(App().anneeActive()).slice(-4), 10) || new Date().getFullYear();
  const releve = (id) => (App().data.effectifs || []).filter(e => e.ecoleId == id && (!e.annee || e.annee === App().anneeActive()))[0] || null;
  const cm2De = (id) => { const r = releve(id); return r ? n(r.c_cm2_G) + n(r.c_cm2_F) : 0; };
  function fiche(id) {
    const d = App().data; d.cepSession = d.cepSession || [];
    let c = d.cepSession.filter(x => x.ecoleId == id && x.session === SESSION)[0];
    if (!c) { c = { id: App().uid(), ecoleId: id, session: SESSION, candidatsG: '', candidatsF: '' }; d.cepSession.push(c); }
    return c;
  }
  const modeEcole = () => !!(global.Config && global.Config.estEcole && global.Config.estEcole());
  const posteSeul = (e, tous) => !modeEcole() || !tous.some(x => x.posteLocal) || e.posteLocal;   // édition « Mon école » : l'école du poste seulement
  const ecolesPrim = () => (App().data.ecoles || []).filter((e, i, t) => (e.type === 'EPP' || e.type === 'EPPRIV') && posteSeul(e, t)).sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
  const categorie = (o) => (o === OPT_LIB ? 'lib' : (o === OPT_VA || o === 'Candidat libre (Vie active)') ? 'va' : 'six');
  const ageDe = (c) => { const an = parseInt(String(c.dateNaiss || '').slice(0, 4), 10); return an ? anneeExamen() - an : null; };
  /** Décompte des fiches d'inscription (une fiche = un candidat) */
  function depuisFiches(id) {
    const r = { sixG: 0, sixF: 0, vaG: 0, vaF: 0, libG: 0, libF: 0, horsAge: [], vaAge: [] };
    (App().data.cep || []).filter(c => c.ecoleId == id && String(c.session || '') === String(anneeExamen())).forEach(c => {
      const f = c.sexe === 'F' ? 'F' : 'G', k = categorie(c.option || OPT_6E);
      r[k + f]++;
      const age = ageDe(c), seuil = AGE_MIN[c.sexe === 'F' ? 'F' : 'M'], nom = (c.nom || '') + ' ' + (c.prenoms || '') + ' (' + age + ' ans)';
      if (age !== null && (k === 'lib' || k === 'va') && age < seuil) r.horsAge.push(nom + (k === 'va' ? ' — vie active' : ' — libre'));   // sous l'âge requis
      if (age !== null && k === 'six' && age >= seuil) r.vaAge.push(nom);   // atteint l'âge de la vie active mais inscrit « CEP + entrée en 6e »
    });
    return r;
  }
  const total = (f) => CHAMPS.reduce((s, k) => s + f[k], 0);
  function ligne(e) {
    const c = fiche(e.id), cm2 = cm2De(e.id), v = (k) => n(c[k] === undefined ? 0 : c[k]);
    const saisi = CHAMPS.some(k => rempli(c[k])), sg = v('sixG') + v('cepG'), sf = v('sixF') + v('cepF'), ag = v('vaG'), af = v('vaF'), lg = v('libG'), lf = v('libF');
    const ecG = sg + ag, ecF = sf + af;   // candidats de l'école
    return { e, c, cm2, saisi, sg, sf, ag, af, lg, lf, ecG, ecF, ec: ecG + ecF, lib: lg + lf, fiches: depuisFiches(e.id) };
  }
  const lignes = () => ecolesPrim().map(ligne).filter(l => l.cm2 > 0 || l.saisi || total(l.fiches) > 0);
  function somme(L) {
    const s = { ecoles: L.length, cm2: 0, ecG: 0, ecF: 0, ec: 0, lg: 0, lf: 0, lib: 0, base: 0, pres: 0 };
    L.forEach(l => { s.cm2 += l.cm2; s.ecG += l.ecG; s.ecF += l.ecF; s.ec += l.ec; s.lg += l.lg; s.lf += l.lf; s.lib += l.lib; if (l.saisi) { s.base += l.cm2; s.pres += l.ec; } });
    return s;
  }
  const taux = (s) => (s.base ? (Math.round(s.pres / s.base * 1000) / 10) + ' %' : '—');
  const GROUPES = [['EPP', 'Primaire public'], ['EPPRIV', 'Primaire privé'], [null, 'Ensemble de la circonscription']];
  function syntheseHtml(L, plain) {
    const th = '<tr><th>Ensemble</th><th>Écoles</th><th>CM2</th><th>Candidats de l’école G</th><th>Candidats de l’école F</th><th>Candidats de l’école total</th><th>Candidats libres G</th><th>Candidats libres F</th><th>Candidats libres total (registre DDEMP)</th><th>Taux de présentation (candidats de l’école / CM2)</th></tr>';
    return '<table' + (plain ? ' border="1" cellspacing="0" cellpadding="4"' : '') + '><thead>' + th + '</thead><tbody>' + GROUPES.map(([t, lib]) => {
      const s = somme(L.filter(l => !t || l.e.type === t)), b = (x) => t ? x : '<b>' + x + '</b>';
      return '<tr>' + [lib, s.ecoles, s.cm2, s.ecG, s.ecF, s.ec, s.lg, s.lf, s.lib, taux(s)].map(x => '<td>' + b(typeof x === 'number' ? U(x) : esc(x)) + '</td>').join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  function detailHtml(L, plain) {
    return '<table' + (plain ? ' border="1" cellspacing="0" cellpadding="3"' : '') + '><thead><tr><th>École</th><th>Secteur</th><th>CM2</th><th>CEP + 6e G</th><th>CEP + 6e F</th><th>Vie active G</th><th>Vie active F</th><th>Candidats de l’école</th><th>Candidats libres G</th><th>Candidats libres F</th></tr></thead><tbody>'
      + L.map(l => '<tr><td>' + esc(l.e.nom) + '</td><td>' + (l.e.type === 'EPP' ? 'Public' : 'Privé') + '</td><td>' + l.cm2 + '</td><td>' + l.sg + '</td><td>' + l.sf + '</td><td>' + l.ag + '</td><td>' + l.af + '</td><td>' + l.ec + '</td><td>' + l.lg + '</td><td>' + l.lf + '</td></tr>').join('') + '</tbody></table>';
  }
  function rendu() {
    const el = document.getElementById('cepCandidats'); if (!el) return;
    const L = lignes(), actif = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    const champ = (l, k) => '<td><input type="number" min="0" style="width:56px" data-k="' + l.e.id + ':' + k + '" value="' + esc(l.c[k] === undefined ? '' : l.c[k]) + '" onchange="CepCandidats.maj(\'' + l.e.id + '\',\'' + k + '\',this.value)"></td>';
    const hors = [], vaA = []; L.forEach(l => { l.fiches.horsAge.forEach(x => hors.push(l.e.nom + ' : ' + x)); l.fiches.vaAge.forEach(x => vaA.push(l.e.nom + ' : ' + x)); });
    el.innerHTML = '<h3 style="margin:26px 0 6px;color:#006633;">Candidats au CEP, session de ' + esc(SESSION) + '</h3>'
      + '<p class="petit muet">Les candidats d’une école = « ' + OPT_6E + ' » + « ' + OPT_VA + ' » (élèves encore scolarisés rattrapés par le critère d’âge : garçon de 16 ans et plus, fille de 17 ans et plus l’année de l’examen). Les candidats libres sont des candidats autonomes, non scolarisés : '
      + 'ils ne sont pas des candidats de l’école et sont inscrits au registre de la DDEMP. Saisissez les nombres déclarés, ou reprenez-les des fiches d’inscription.</p>'
      + '<div style="margin:8px 0"><button class="btn btn-info btn-sm" onclick="CepCandidats.reprendre()">Reprendre les fiches d’inscription</button> '
      + '<button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'xlsx\')">Excel</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'docx\')">Word</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'pdf\')">PDF</button> '
      + '<button class="btn btn-success btn-sm" onclick="CepCandidats.modeleDdemp(\'xlsx\')">Modèle DDEMP (Excel)</button> <button class="btn btn-success btn-sm" onclick="CepCandidats.modeleDdemp(\'pdf\')">Modèle DDEMP (PDF)</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.registre(\'xlsx\')">Registre des candidats libres DDEMP (Excel)</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.registre(\'pdf\')">Registre (PDF)</button></div>'
      + '<div class="table-container"><div class="table-scroll">' + syntheseHtml(L, false) + '</div></div>'
      + '<div class="table-container" style="margin-top:12px"><div class="table-scroll"><table><thead><tr><th>École</th><th>Secteur</th><th>CM2</th><th>CEP + 6e G</th><th>CEP + 6e F</th><th>Vie active G</th><th>Vie active F</th><th>Candidats de l’école</th><th>Libres G</th><th>Libres F</th><th>Candidats libres</th><th>Fiches saisies</th></tr></thead><tbody>'
      + L.map(l => '<tr><td>' + esc(l.e.nom) + '</td><td>' + (l.e.type === 'EPP' ? 'Public' : 'Privé') + '</td><td>' + l.cm2 + '</td>' + champ(l, 'sixG') + champ(l, 'sixF') + champ(l, 'vaG') + champ(l, 'vaF')
        + '<td><b>' + l.ec + '</b></td>' + champ(l, 'libG') + champ(l, 'libF') + '<td><b>' + l.lib + '</b></td><td>' + (total(l.fiches) || '—') + '</td></tr>').join('')
      + '</tbody></table></div></div>'
      + (hors.length ? '<div class="alert alert-warning" style="margin-top:10px"><b>Candidats vie active ou libres sous l’âge requis</b> (garçon de 16 ans et plus, fille de 17 ans et plus, l’année de l’examen) : ' + hors.map(esc).join(' ; ') + '</div>' : '')
      + (vaA.length ? '<div class="alert alert-info" style="margin-top:10px"><b>Ont l’âge de la vie active mais sont inscrits « ' + OPT_6E + ' »</b> : ' + vaA.map(esc).join(' ; ') + '</div>' : '');
    if (actif) { const i = el.querySelector('[data-k="' + actif + '"]'); if (i) i.focus(); }
  }
  function maj(id, k, valeur) {
    const c = fiche(id); c[k] = valeur === '' ? '' : n(valeur);
    /* Les candidats de l'école (tableau existant) = CEP + entrée en 6e + vie active ; les candidats libres vont au registre de la DDEMP */
    c.candidatsG = n(c.sixG) + n(c.vaG); c.candidatsF = n(c.sixF) + n(c.vaF);
    if (!['sixG', 'sixF', 'vaG', 'vaF'].some(x => rempli(c[x]))) { c.candidatsG = ''; c.candidatsF = ''; }
    App().saveData(); rendu(); if (global.renderCM2) { try { global.renderCM2(); } catch (e) { /* page non affichée */ } }
  }
  function reprendre() {
    if (!confirm('Remplacer les nombres saisis par le décompte des fiches d’inscription, pour les écoles qui ont des fiches ?')) return;
    ecolesPrim().forEach(e => { const f = depuisFiches(e.id); if (total(f) === 0) return;
      const c = fiche(e.id); CHAMPS.forEach(k => { c[k] = f[k]; });
      c.candidatsG = f.sixG + f.vaG; c.candidatsF = f.sixF + f.vaF; });
    App().saveData(); rendu();
  }
  function exporter(mode) {
    const L = lignes(), titre = 'Candidats au CEP session ' + SESSION + ' — circonscription scolaire de Pobè';
    const html = '<h2 style="color:#006633">' + esc(titre) + '</h2><p>Candidats de l’école = CEP + entrée en 6e et Vie active (âge : garçon 16 ans et plus, fille 17 ans et plus). Candidats libres (candidats autonomes, non scolarisés) : inscrits au registre de la Direction Départementale des Enseignements Maternel et Primaire (DDEMP), hors candidats de l’école.</p><h3>Synthèse</h3>' + syntheseHtml(L, true) + '<h3>Par école</h3>' + detailHtml(L, true);
    global.DocExport.telecharger(mode, titre, html, 'Candidats_CEP_' + SESSION.replace(/ /g, '_'));
  }

  /** Fiche « Statistique du CEP » au modèle de la DDEMP : N°, centre, école, CEP + ES (G F T), vie active (G F T), total (G F T), observations. */
  function modeleDdemp(mode) {
    const L = lignes();
    if (!L.length) { alert('Aucune école avec des candidats à présenter.'); return; }
    const an = String(App().anneeActive()), prov = (App().data.provCep || []).filter(r => r.annee === an);
    const centreDe = (id) => { const r = prov.filter(x => String(x.ecoleId) === String(id))[0]; return (r && r.centre) || ''; };
    const groupes = {}; L.forEach(l => { const c = centreDe(l.e.id) || 'Centre non renseigné'; (groupes[c] = groupes[c] || []).push(l); });
    const noms = Object.keys(groupes).sort((a, b) => (a === 'Centre non renseigné') - (b === 'Centre non renseigné') || a.localeCompare(b, 'fr'));
    const U2 = (x) => (App().formatNombre ? App().formatNombre(x) : String(x));
    let k = 0; const T = { sg: 0, sf: 0, ag: 0, af: 0 }, rows = [];
    noms.forEach((nom) => groupes[nom].sort((a, b) => String(a.e.nom).localeCompare(String(b.e.nom), 'fr')).forEach((l, i) => {
      k++; T.sg += l.sg; T.sf += l.sf; T.ag += l.ag; T.af += l.af;
      const tg = l.sg + l.ag, tf = l.sf + l.af;
      rows.push('<tr><td>' + k + '</td><td>' + (i === 0 ? '<b>' + esc(nom) + '</b>' : '') + '</td><td>' + esc(l.e.nom) + '</td><td>' + l.sg + '</td><td>' + l.sf + '</td><td>' + (l.sg + l.sf) + '</td><td>' + l.ag + '</td><td>' + l.af + '</td><td>' + (l.ag + l.af) + '</td><td>' + tg + '</td><td>' + tf + '</td><td>' + (tg + tf) + '</td><td></td></tr>');
    }));
    const tg = T.sg + T.ag, tf = T.sf + T.af;
    rows.push('<tr><td></td><td colspan="2"><b>TOTAL CS</b></td>' + [T.sg, T.sf, T.sg + T.sf, T.ag, T.af, T.ag + T.af, tg, tf, tg + tf].map(x => '<td><b>' + x + '</b></td>').join('') + '<td></td></tr>');
    const titre = 'Statistique du CEP, session de ' + SESSION + ' — circonscription scolaire de Pobè';
    const html = '<p>DDEMP : Plateau<br>Circonscription scolaire de Pobè</p><h2 style="color:#006633;text-align:center">' + esc(titre) + '</h2>'
      + '<table border="1" cellspacing="0" cellpadding="3"><thead><tr><th rowspan="2">N°</th><th rowspan="2">Centre</th><th rowspan="2">École</th><th colspan="3">CEP + ES</th><th colspan="3">Vie active</th><th colspan="3">Total</th><th rowspan="2">Observations</th></tr>'
      + '<tr><th>G</th><th>F</th><th>T</th><th>G</th><th>F</th><th>T</th><th>G</th><th>F</th><th>T</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>'
      + '<p style="margin-top:18px">Candidats de l’école uniquement (CEP + entrée en 6e et vie active) ; les candidats libres relèvent du registre de la DDEMP.</p>'
      + '<p style="text-align:right;margin-top:24px">Le Chef de la Circonscription Scolaire</p>';
    global.DocExport.telecharger(mode, titre, html, 'Statistique_CEP_' + SESSION.replace(/ /g, '_'));
  }
  /** Registre des candidats libres, destiné à la DDEMP, d'après les fiches d'inscription */
  function registre(mode) {
    const d = App().data, an = String(anneeExamen());
    const L = (d.cep || []).filter(c => String(c.session || '') === an && c.option === OPT_LIB)
      .sort((x, y) => String(x.nom || '').localeCompare(String(y.nom || ''), 'fr'));
    if (!L.length) { alert('Aucun candidat libre dans les fiches d’inscription de la session ' + an + '.'); return; }
    const titre = 'Registre des candidats libres au CEP, session de juin ' + an + ' — circonscription scolaire de Pobè';
    const html = '<h2 style="color:#006633">' + esc(titre) + '</h2><p>Destiné au registre de la DDEMP. Candidats autonomes, non scolarisés. Âge requis : garçon de 16 ans et plus, fille de 17 ans et plus, l’année de l’examen.</p><table border="1" cellspacing="0" cellpadding="3"><thead><tr><th>N°</th><th>Nom</th><th>Prénoms</th><th>Sexe</th><th>Date de naissance</th><th>Âge l’année de l’examen</th><th>Lieu de naissance</th><th>Centre</th></tr></thead><tbody>'
      + L.map((c, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(c.nom || '') + '</td><td>' + esc(c.prenoms || '') + '</td><td>' + esc(c.sexe || '') + '</td><td>' + esc(App().formatDate ? App().formatDate(c.dateNaiss) : c.dateNaiss || '') + '</td><td>' + (ageDe(c) === null ? '' : ageDe(c)) + '</td><td>' + esc(c.lieuNaiss || '') + '</td><td>' + esc(c.centre || '') + '</td></tr>').join('') + '</tbody></table>';
    global.DocExport.telecharger(mode, titre, html, 'Registre_candidats_libres_DDEMP');
  }
  function monter() {
    const page = document.getElementById(modeEcole() ? 'cep' : 'cm2'); if (!page || document.getElementById('cepCandidats')) return;
    const bloc = document.createElement('div'); bloc.id = 'cepCandidats'; page.append(bloc);
    new MutationObserver(() => { if (!page.classList.contains('hidden')) rendu(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
    if (!page.classList.contains('hidden')) rendu();
  }
  global.CepCandidats = { maj, reprendre, exporter, registre, modeleDdemp, rendu, depuisFiches };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monter); else monter();
})(window);
