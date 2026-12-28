/* République du Bénin — MEMP — CS Pobè
   Statistiques des candidats au CEP (session de juin) : candidats de l'école (« CEP » et « CEP + entrée en 6e ») et candidats libres (« Vie active » : garçons de 16 ans et plus,
   filles de 17 ans et plus) destinés au registre de la DDEMP, école par école, par secteur et pour la circonscription ; reprise des fiches d'inscription ;
   exports Excel, Word et PDF. Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const App = () => global.AppBridge, esc = (v) => App().echapper(v);
  const SESSION = 'juin 2027', OPT_VA = 'Candidat libre (Vie active)', OPT_CEP = 'CEP', OPT_6E = 'CEP + entrée en 6e';
  const AGE_MIN = { M: 16, F: 17 };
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
  const ecolesPrim = () => (App().data.ecoles || []).filter(e => e.type === 'EPP' || e.type === 'EPPRIV').sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
  /** Décompte des fiches d'inscription (une fiche = un candidat) */
  function depuisFiches(id) {
    const r = { cepG: 0, cepF: 0, sixG: 0, sixF: 0, vaG: 0, vaF: 0, horsAge: [] };
    (App().data.cep || []).filter(c => c.ecoleId == id && String(c.session || '') === String(anneeExamen())).forEach(c => {
      const f = c.sexe === 'F' ? 'F' : 'G', o = c.option || OPT_6E;
      if (o === OPT_VA) {
        r['va' + f]++;
        const an = parseInt(String(c.dateNaiss || '').slice(0, 4), 10), age = an ? anneeExamen() - an : null;
        if (age !== null && age < AGE_MIN[c.sexe === 'F' ? 'F' : 'M']) r.horsAge.push((c.nom || '') + ' ' + (c.prenoms || '') + ' (' + age + ' ans)');
      } else if (o === OPT_CEP) r['cep' + f]++; else r['six' + f]++;
    });
    return r;
  }
  function ligne(e) {
    const c = fiche(e.id), cm2 = cm2De(e.id), v = (k) => n(c[k]);
    const cg = v('cepG'), cf = v('cepF'), sg = v('sixG'), sf = v('sixF'), ag = v('vaG'), af = v('vaF');
    const saisi = ['cepG', 'cepF', 'sixG', 'sixF', 'vaG', 'vaF'].some(k => rempli(c[k]));
    return { e, c, cm2, saisi, cg, cf, sg, sf, ag, af, offG: cg + sg, offF: cf + sf, off: cg + cf + sg + sf, lib: ag + af, tot: cg + cf + sg + sf + ag + af, fiches: depuisFiches(e.id) };
  }
  const lignes = () => ecolesPrim().map(ligne).filter(l => l.cm2 > 0 || l.saisi || l.fiches.cepG + l.fiches.cepF + l.fiches.sixG + l.fiches.sixF + l.fiches.vaG + l.fiches.vaF > 0);
  function somme(L) {
    const s = { ecoles: L.length, cm2: 0, offG: 0, offF: 0, off: 0, agG: 0, agF: 0, lib: 0, totG: 0, totF: 0, tot: 0, cmBase: 0, cmOff: 0 };
    L.forEach(l => { s.cm2 += l.cm2; s.offG += l.offG; s.offF += l.offF; s.off += l.off; s.agG += l.ag; s.agF += l.af; s.lib += l.lib;
      if (l.saisi) { s.cmBase += l.cm2; s.cmOff += l.off; } });
    s.totG = s.offG + s.agG; s.totF = s.offF + s.agF; s.tot = s.off + s.lib; return s;
  }
  const taux = (s) => (s.cmBase ? (Math.round(s.cmOff / s.cmBase * 1000) / 10) + ' %' : '—');
  const GROUPES = [['EPP', 'Primaire public'], ['EPPRIV', 'Primaire privé'], [null, 'Ensemble de la circonscription']];
  function syntheseHtml(L, plain) {
    const th = '<tr><th>Ensemble</th><th>Écoles</th><th>CM2</th><th>Candidats de l’école G</th><th>Candidats de l’école F</th><th>Candidats de l’école total</th><th>Candidats libres (vie active) G</th><th>Candidats libres F</th><th>Candidats libres total (registre DDEMP)</th><th>Taux de présentation (candidats de l’école / CM2)</th></tr>';
    return '<table' + (plain ? ' border="1" cellspacing="0" cellpadding="4"' : '') + '><thead>' + th + '</thead><tbody>' + GROUPES.map(([t, lib]) => {
      const s = somme(L.filter(l => !t || l.e.type === t)), b = (x) => t ? x : '<b>' + x + '</b>';
      return '<tr>' + [lib, s.ecoles, s.cm2, s.offG, s.offF, s.off, s.agG, s.agF, s.lib, taux(s)].map(x => '<td>' + b(typeof x === 'number' ? U(x) : esc(x)) + '</td>').join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  function detailHtml(L, plain) {
    return '<table' + (plain ? ' border="1" cellspacing="0" cellpadding="3"' : '') + '><thead><tr><th>École</th><th>Secteur</th><th>CM2</th><th>CEP G</th><th>CEP F</th><th>CEP + 6e G</th><th>CEP + 6e F</th><th>Candidats de l’école</th><th>Vie active G</th><th>Vie active F</th><th>Candidats libres</th></tr></thead><tbody>'
      + L.map(l => '<tr><td>' + esc(l.e.nom) + '</td><td>' + (l.e.type === 'EPP' ? 'Public' : 'Privé') + '</td><td>' + l.cm2 + '</td><td>' + l.cg + '</td><td>' + l.cf + '</td><td>' + l.sg + '</td><td>' + l.sf + '</td><td>' + l.off + '</td><td>' + l.ag + '</td><td>' + l.af + '</td><td>' + l.lib + '</td></tr>').join('') + '</tbody></table>';
  }
  function rendu() {
    const el = document.getElementById('cepCandidats'); if (!el) return;
    const L = lignes(), actif = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    const champ = (l, k) => '<td><input type="number" min="0" style="width:58px" data-k="' + l.e.id + ':' + k + '" value="' + esc(l.c[k] === undefined ? '' : l.c[k]) + '" onchange="CepCandidats.maj(\'' + l.e.id + '\',\'' + k + '\',this.value)"></td>';
    const hors = []; L.forEach(l => l.fiches.horsAge.forEach(x => hors.push(l.e.nom + ' : ' + x)));
    el.innerHTML = '<h3 style="margin:26px 0 6px;color:#006633;">Candidats au CEP, session de ' + esc(SESSION) + ' : candidats de l’école et candidats libres</h3>'
      + '<p class="petit muet">Les candidats de l’école = candidats « ' + OPT_CEP + ' » + candidats « ' + OPT_6E + ' ». Les candidats « Vie active » sont des candidats libres, destinés au registre de la DDEMP : ils ne comptent pas dans les candidats de l’école (garçons de 16 ans et plus, filles de 17 ans et plus l’année de l’examen). '
      + 'Saisissez les nombres déclarés par chaque école, ou reprenez-les des fiches d’inscription.</p>'
      + '<div style="margin:8px 0"><button class="btn btn-info btn-sm" onclick="CepCandidats.reprendre()">Reprendre les fiches d’inscription</button> '
      + '<button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'xlsx\')">Excel</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'docx\')">Word</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.exporter(\'pdf\')">PDF</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.listeNominative(\'xlsx\')">Registre des candidats libres DDEMP (Excel)</button> <button class="btn btn-warning btn-sm" onclick="CepCandidats.listeNominative(\'pdf\')">Registre des candidats libres (PDF)</button></div>'
      + '<div class="table-container"><div class="table-scroll">' + syntheseHtml(L, false) + '</div></div>'
      + '<div class="table-container" style="margin-top:12px"><div class="table-scroll"><table><thead><tr><th>École</th><th>Secteur</th><th>CM2</th><th>CEP G</th><th>CEP F</th><th>CEP + 6e G</th><th>CEP + 6e F</th><th>Candidats de l’école</th><th>Vie active G</th><th>Vie active F</th><th>Candidats libres</th><th>Fiches saisies</th></tr></thead><tbody>'
      + L.map(l => { const f = l.fiches, nf = f.cepG + f.cepF + f.sixG + f.sixF + f.vaG + f.vaF;
        return '<tr><td>' + esc(l.e.nom) + '</td><td>' + (l.e.type === 'EPP' ? 'Public' : 'Privé') + '</td><td>' + l.cm2 + '</td>' + champ(l, 'cepG') + champ(l, 'cepF') + champ(l, 'sixG') + champ(l, 'sixF')
          + '<td><b>' + l.off + '</b></td>' + champ(l, 'vaG') + champ(l, 'vaF') + '<td><b>' + l.lib + '</b></td><td>' + (nf || '—') + '</td></tr>'; }).join('')
      + '</tbody></table></div></div>'
      + (hors.length ? '<div class="alert alert-warning" style="margin-top:10px"><b>Candidats libres (vie active) sous l’âge requis</b> (il faut : garçon de 16 ans et plus, fille de 17 ans et plus, l’année de l’examen) : ' + hors.map(esc).join(' ; ') + '</div>' : '');
    if (actif) { const i = el.querySelector('[data-k="' + actif + '"]'); if (i) i.focus(); }
  }
  function maj(id, k, valeur) {
    const c = fiche(id); c[k] = valeur === '' ? '' : n(valeur);
    /* Les candidats de l'école (tableau existant) = CEP + entrée en 6e ; les candidats libres (vie active) vont au registre de la DDEMP */
    c.candidatsG = n(c.cepG) + n(c.sixG); c.candidatsF = n(c.cepF) + n(c.sixF);
    if (!['cepG', 'cepF', 'sixG', 'sixF'].some(x => rempli(c[x]))) { c.candidatsG = ''; c.candidatsF = ''; }
    App().saveData(); rendu(); if (global.renderCM2) { try { global.renderCM2(); } catch (e) { /* page non affichée */ } }
  }
  function reprendre() {
    if (!confirm('Remplacer les nombres saisis par le décompte des fiches d’inscription, pour les écoles qui ont des fiches ?')) return;
    ecolesPrim().forEach(e => { const f = depuisFiches(e.id); if (f.cepG + f.cepF + f.sixG + f.sixF + f.vaG + f.vaF === 0) return;
      const c = fiche(e.id); ['cepG', 'cepF', 'sixG', 'sixF', 'vaG', 'vaF'].forEach(k => { c[k] = f[k]; });
      c.candidatsG = f.cepG + f.sixG; c.candidatsF = f.cepF + f.sixF; });
    App().saveData(); rendu();
  }
  function exporter(mode) {
    const L = lignes(), titre = 'Candidats au CEP session ' + SESSION + ' — circonscription scolaire de Pobè';
    const html = '<h2 style="color:#006633">' + esc(titre) + '</h2><p>Candidats de l’école = CEP + CEP et entrée en 6e. Candidats libres = Vie active (garçons de 16 ans et plus, filles de 17 ans et plus), inscrits au registre de la Direction Départementale des Enseignements Maternel et Primaire (DDEMP).</p><h3>Synthèse</h3>' + syntheseHtml(L, true) + '<h3>Par école</h3>' + detailHtml(L, true);
    global.DocExport.telecharger(mode, titre, html, 'Candidats_CEP_' + SESSION.replace(/ /g, '_'));
  }
  /** Registre des candidats libres (vie active), destiné à la DDEMP, d'après les fiches d'inscription */
  function listeNominative(mode) {
    const d = App().data, an = String(anneeExamen());
    const L = (d.cep || []).filter(c => String(c.session || '') === an && c.option === OPT_VA).map(c => ({ c, e: (d.ecoles || []).find(x => x.id == c.ecoleId) || {} }))
      .sort((x, y) => String(x.c.nom || '').localeCompare(String(y.c.nom || ''), 'fr'));
    if (!L.length) { alert('Aucun candidat libre (vie active) dans les fiches d’inscription de la session ' + an + '.'); return; }
    const age = (c) => { const a = parseInt(String(c.dateNaiss || '').slice(0, 4), 10); return a ? anneeExamen() - a : ''; };
    const titre = 'Registre des candidats libres (vie active) au CEP, session de juin ' + an + ' — circonscription scolaire de Pobè';
    const html = '<h2 style="color:#006633">' + esc(titre) + '</h2><p>Destiné au registre de la DDEMP. Conditions : garçon de 16 ans et plus, fille de 17 ans et plus, l’année de l’examen.</p><table border="1" cellspacing="0" cellpadding="3"><thead><tr><th>N°</th><th>Nom</th><th>Prénoms</th><th>Sexe</th><th>Date de naissance</th><th>Âge l’année de l’examen</th><th>École ou lieu de présentation</th></tr></thead><tbody>'
      + L.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(x.c.nom || '') + '</td><td>' + esc(x.c.prenoms || '') + '</td><td>' + esc(x.c.sexe || '') + '</td><td>' + esc(App().formatDate ? App().formatDate(x.c.dateNaiss) : x.c.dateNaiss || '') + '</td><td>' + age(x.c) + '</td><td>' + esc(x.e.nom || '') + '</td></tr>').join('') + '</tbody></table>';
    global.DocExport.telecharger(mode, titre, html, 'Registre_candidats_libres_DDEMP');
  }
  function monter() {
    const page = document.getElementById('cm2'); if (!page || document.getElementById('cepCandidats')) return;
    const bloc = document.createElement('div'); bloc.id = 'cepCandidats'; page.append(bloc);
    new MutationObserver(() => { if (!page.classList.contains('hidden')) rendu(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
    if (!page.classList.contains('hidden')) rendu();
  }
  global.CepCandidats = { maj, reprendre, exporter, listeNominative, rendu, depuisFiches };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monter); else monter();
})(window);
