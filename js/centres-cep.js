/* République du Bénin — MEMP — Centres de composition du CEP
   Chaîne : école de provenance → centre de composition → circonscription scolaire.
   • Écoles ayant le CM2 : dégagées des effectifs de l'année (CM2 modifiable avec motif) ;
   • chaque centre reçoit ses écoles de provenance (changeant chaque saison) ;
   • CENTRE : 3 tableaux — (1) écoles de provenance et candidats inscrits (officiels, libres, dont handicapés, par sexe),
     (2) ont composé et admis par école, (3) synthèse du centre avec taux ;
   • CIRCONSCRIPTION : 2 tableaux — (1) récapitulatif des centres (inscrits seuls, sans nom d'école),
     (2) synthèse totale avec taux (inscrits, ont composé, admis, par sexe, dont handicapés par sexe) ;
   • exports PDF, Word et Excel.
   Données : data.centresCep (centres de l'année), data.provCep (école de provenance : centre, CM2, saisies).
   Conception : Maître Aimé FACHOLA — Tél. +229 01 96 51 03 33 */
(function (global) {
  'use strict';
  const A = () => global.AppBridge;
  const D = () => A().data;
  const esc = (t) => A().echapper(t == null ? '' : String(t));
  const fr = (a, b) => String(a).localeCompare(String(b), 'fr', { sensitivity: 'base' });
  const annee = () => A().anneeActive();
  const POBE = ['POBE-CENTRE', 'POBE-NORD', 'OKE-OLA', 'OKE-ATA', 'ONIGBOLO', 'TOWE', 'POBE/C', 'ZONE RESIDENTIELLE'];
  const OFFICIEL = {"annee":"2026-2027","centres":[{"c":"POBE-NORD","nom":"AIFI Elie","tel":"0141131891"},{"c":"POBE/C","nom":"ONIOSSOU A. Philippe","tel":"0197769565"},{"c":"OKE-OLA","nom":"HINDENOU S. Firmin","tel":"0197144059"},{"c":"ONIGBOLO","nom":"ODIN Elisabeth","tel":"0160091288"},{"c":"TOWE","nom":"AHLONSOU Barthélémy","tel":"0195525947"},{"c":"ZONE RESIDENTIELLE","nom":"LAWANI Béatrice","tel":"0196263602"},{"c":"POBE-CENTRE","nom":"AHOLOUKPE Pierre","tel":"0196150656"},{"c":"OKE-ATA","nom":"ODJO Hilaire","tel":"0140314144"}],"ecoles":[["OKE-ATA","EPP OKE ATA/A","EPP OKE-ATA/A"],["OKE-ATA","EPP OKE ATA/B","EPP OKE-ATA/B"],["OKE-ATA","EPP OKE ATA/C","EPP OKE-ATA/C"],["OKE-ATA","EPP LE PLATEAU/A","EPP LE PLATEAU/A"],["OKE-ATA","LE COEUR DU ROI","EPP COEUR DU ROI"],["OKE-ATA","SAINTE TRINITE","EPV LA SAINTE TRINITÉ"],["OKE-ATA","FOURSQUARE","EPP FOURSQUARE"],["OKE-ATA","CATHOLIQUE SAINTE CLAIRE DE POBE","EPP CATHOLIQUE Ste CLAIRE"],["OKE-ATA","GRAIN DE SOLEIL","EPP GRAIN DE SOLEIL"],["OKE-ATA","DAMACY/A","EPP DAMACY/A"],["OKE-ATA","DAMACY/B","EPP DAMACY/B"],["OKE-OLA","EPP IGBO-ITCHE-OGOUBA","EPP IGBO ITCHE OGOUBA"],["OKE-OLA","EPP ITA-ATINGA","EPP ITA-ATINGA"],["OKE-OLA","EPP OKE-OLA/A","EPP OKE-OLA/A"],["OKE-OLA","EPP OKE-OLA/B","EPP OKE-OLA/B"],["OKE-OLA","EPP OKE-OLA/C","EPP OKE-OLA/C"],["OKE-OLA","EPP OKE-OLA/D","EPP OKE-OLA/D"],["OKE-OLA","EPP OSSOMOU II","EPP OSSOMOU II"],["OKE-OLA","AL AMIR","EPP MAKAZ AL AMIR"],["OKE-OLA","APOSTOLIQUE","EPP APOSTOLIQUE"],["OKE-OLA","DIVINS TRESORS","EPV DIVINS TRESORS"],["OKE-OLA","IMMACULEE CONCEPTION","EPP IMMACULEE CONCEPTION"],["OKE-OLA","LA CONFIANCE TALALA DE POBE","EPP LA CONFIANCE"],["OKE-OLA","LA LICORNE","EPV LA LICORNE"],["OKE-OLA","LA LUMIERE DU PLATEAU","EPP LA LUMIERE DU PLATEAU"],["OKE-OLA","LA RELANCE ADJEGOUNLE","EPP LA RELANCE"],["OKE-OLA","LA RELANCE AYERE","EPP LA RELANCE (Annexe Ayere)"],["OKE-OLA","LES TRESORS","EPP LES TRÉSORS"],["OKE-OLA","NONVIDE BOUSSARI/A","EPP NONVIDE BOUSSARI/A"],["OKE-OLA","LES VAINQUEURS","EPV Les Vainqueurs"],["ONIGBOLO","EPP ABIGNANKPAN","EPP ABIGNANKPAN"],["ONIGBOLO","EPP IGBO-EWE","EPP IGBO EWE"],["ONIGBOLO","EPP IGBO-OLOCHOUMARE","EPP IGBO-OLOCHOU MARE"],["ONIGBOLO","EPP IGBO-OSSOU","EPP IGBO-OSSOU"],["ONIGBOLO","EPP ILLOULOFFIN","EPP ILLOULOFIN"],["ONIGBOLO","EPP ITCHOHOU-KETTY","EPP ITCHOHOU-KETTY"],["ONIGBOLO","EPP ISSABA","EPP ISSABA"],["ONIGBOLO","EPP ILLEKPA","EPP ILLEKPA"],["ONIGBOLO","EPP GBANAGO","EPP GBANAGO"],["ONIGBOLO","EPP KADJOLA","EPP KADJOLA"],["ONIGBOLO","EPP ONIGBOLO USINE/A","EPP ONIGBOLO-USINE/A"],["ONIGBOLO","EPP ONIGBOLO USINE/B","EPP ONIGBOLO-USINE/B"],["ONIGBOLO","EPP ONIGBOLO USINE/C","EPP ONIGBOLO-USINE/C"],["ONIGBOLO","EPP ONIGBOLO VILLAGE","EPP ONIGBOLO VILLAGE"],["ONIGBOLO","EPP GBAGUI","EPP GBAGUI"],["ONIGBOLO","EPP ARAROMI","EPP ARAROMI"],["ONIGBOLO","EPP OUIGNAN ILE","EPP OUIGNAN ILE"],["ONIGBOLO","EPP IDJAKOU","EPP IDJAKOU"],["ONIGBOLO","LA SAGESSE D’ONIGBOLO","EPP LA SAGESSE-ONIGBOLO"],["ONIGBOLO","OLAC","EPP OLAC"],["POBE/C","EPP ISSALE AFFIN DOUANE Ex POBE/C","EPP ISSALE AFFIN DOUANE(Ex POBE/C)"],["POBE/C","EPP LA RIVIERE DE POBE","EPP LA RIVIERE DE POBE"],["POBE/C","EPP IGANA/A","EPP IGANA/A"],["POBE/C","EPP IGANA/B","EPP IGANA/B"],["POBE/C","EPP ITCHOUGBO-IGBO-DEFE","EPP ITCHOUGBO IGBO-DEFE"],["POBE/C","LA GLOIRE MARIALE","EPP LA GLOIRE MARIALE"],["POBE/C","TERRE PROMISE","EPP TERRE PROMISE"],["POBE/C","IMAM BAKINDAYA","EPP IMAM BAKINDAYA"],["POBE-CENTRE","EPP IBERE-OKEITA/A","EPP IBERE-OKEITA/A"],["POBE-CENTRE","EPP IBERE-OKEITA/B","EPP IBERE-OKEITA/B"],["POBE-CENTRE","EPP ITA DELEYE OBELE","EPP ITA-ADELEYE-OBELE"],["POBE-CENTRE","EPP ILLEMON","EPP ILLEMON"],["POBE-CENTRE","EPP POBE/A","EPP POBE/A"],["POBE-CENTRE","EPP POBE/B","EPP POBE/B"],["POBE-CENTRE","EPP AHOYEYE","EPP AHOYEYE"],["POBE-CENTRE","LES LYS NDA","EPV LES LYS NDA"],["POBE-CENTRE","LA GLOIRE DIVINE D'IGANA","EPV LA GLOIRE DIVINE"],["POBE-NORD","EPP POBE NORD/A","EPP POBE NORD/A"],["POBE-NORD","EPP POBE NORD/B","EPP POBE NORD/B"],["POBE-NORD","EPP POBE ADJEGOUNLE/A","EPP POBE-ADJEGOUNLE/A"],["POBE-NORD","EPP POBE ADJEGOUNLE/B","EPP POBE-ADJEGOUNLE/B"],["POBE-NORD","EPP POBE ADJEGOUNLE/C","EPP POBE-ADJEGOUNLE/C"],["POBE-NORD","EPP IGBO-OKO","EPP IGBO-OKO"],["POBE-NORD","EPP AKPANMAN","EPP AKPANMAN"],["POBE-NORD","EPP EGUELOU","EPP EGUELOU"],["POBE-NORD","AL-AMAL/A","EPV AL-AMAL/A"],["POBE-NORD","AL-AMAL/B","EPV AL-AMAL/B"],["TOWE","EPP AKPATE","EPP AKPATE"],["TOWE","EPP AKPATE AYEKOU","EPP AKPATE-AYEKOU"],["TOWE","EPP IGBO OTCHO","EPP IGBO-OTCHO"],["TOWE","EPP IGA","EPP IGA"],["TOWE","EPP IGBO-EDE","EPP IGBO-EDE"],["TOWE","EPP IGBO-EDE-ORILE","EPP IGBO-EDE ORILE"],["TOWE","EPP IGBO-EDE-TCHAFFOU","EPP IGBO-EDE-CHAFFOU"],["TOWE","EPP IBATE","EPP IBATE"],["TOWE","EPP KAHE","EPP KAHE"],["TOWE","EPP OTETAN/A","EPP OTETAN (EX OTETAN/A)"],["TOWE","EPP OTETAN/B","EPP OTETAN (EX OTETAN/B)"],["TOWE","EPP MOSSAFEDJO","EPP MOSSAFEDJO"],["TOWE","EPP TOWE/A","EPP TOWE/A"],["TOWE","EPP TOWE/B","EPP TOWE/B"],["TOWE","LA LUMIERE D’OTETAN","EPP LA LUMIERE DU SAVOIR"],["TOWE","EPP ISSOKOU-ONIWERE","EPP ISSOKOU-ONIWERE"],["ZONE RESIDENTIELLE","EPP AKOUHO/A","EPP AKOUHO/A"],["ZONE RESIDENTIELLE","EPP AKOUHO/B","EPP AKOUHO/B"],["ZONE RESIDENTIELLE","EPP AGBAROU","EPP AGBAROU"],["ZONE RESIDENTIELLE","EPP IGBODOGUI","EPP IGBODOGUI"],["ZONE RESIDENTIELLE","EPP OSSOMOU",""],["ZONE RESIDENTIELLE","EPP ZONE RESIDENTIELLE/A","EPP ZONE RESIDENTIELLE/A"],["ZONE RESIDENTIELLE","EPP ZONE RESIDENTIELLE/B","EPP ZONE RESIDENTIELLE/B"],["ZONE RESIDENTIELLE","NONVIDE BOUSSARI/B","EPP NONVIDE BOUSSARI/B"],["ZONE RESIDENTIELLE","CELESTE LA PROVIDENCIA","EPV Céleste La Providencia"],["ZONE RESIDENTIELLE","LA VOIE DU SUCCES","EPV LA VOIE DU SUCCES"],["ZONE RESIDENTIELLE","LE REVEIL DU PLATEAU","EPP LE RÉVEIL DU PLATEAU"],["ZONE RESIDENTIELLE","LA BONNE SEMENCE","EPV LA BONNE SEMENCE"],["ZONE RESIDENTIELLE","ESPOIR DE POBE","EPV ESPOIR"]]};   // liste officielle des centres du CEP 2027 (CS de Pobè, 3120)
  const cleEcole = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/^(EPP|EPV|EPU)\s+/, '').replace(/[^A-Z0-9]/g, '');
  /* 3120 : une seule fois par appareil, crée les 8 centres officiels de 2026-2027 avec leur responsable et affecte chaque école
     à son centre ; une affectation déjà faite à la main n'est jamais écrasée. */
  function chargerOfficiel() {
    if (annee() !== OFFICIEL.annee || D().centresOfficiel2026) return;
    D().centresOfficiel2026 = true;
    D().centresCep = D().centresCep || []; D().provCep = D().provCep || [];
    OFFICIEL.centres.forEach((c, i) => {
      let x = D().centresCep.filter(k => k.annee === OFFICIEL.annee && cleEcole(k.nom) === cleEcole(c.c))[0];
      if (!x) { x = { id: A().uid(), annee: OFFICIEL.annee, nom: c.c, ordre: i }; D().centresCep.push(x); }
      x.ordre = i; if (!x.resp && !x.tel) { x.resp = c.nom; x.tel = c.tel; }
    });
    const idx = {};
    (D().ecoles || []).filter(estPrimaire).forEach(e => { (idx[cleEcole(e.nom)] = idx[cleEcole(e.nom)] || []).push(e); });
    OFFICIEL.ecoles.forEach(o => {
      const e = [cleEcole(o[2]), cleEcole(o[1])].filter(Boolean).map(k => idx[k]).filter(l => l && l.length === 1)[0];
      if (!e) return;
      const r = recSure(e[0].id);
      if (!r.centre) r.centre = o[0];
    });
    A().saveData();
  }
  const etat = { onglet: 'cs', cm2seul: true };
  const n0 = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) && n > 0 ? n : 0; };
  const pc = (a, b) => (b ? (Math.round(1000 * a / b) / 10).toString().replace('.', ',') + ' %' : '—');

  /* ------------------------------------------------------------------ données */
  function centres() {
    chargerOfficiel();
    D().centresCep = D().centresCep || [];
    let l = D().centresCep.filter(c => c.annee === annee());
    if (!l.length) {
      const prec = D().centresCep.filter(c => c.annee !== annee());
      const noms = prec.length ? prec.map(c => c.nom).filter((v, i, a) => a.indexOf(v) === i) : POBE;
      noms.forEach((nom, i) => D().centresCep.push({ id: A().uid(), annee: annee(), nom, ordre: i }));
      A().saveData();
      l = D().centresCep.filter(c => c.annee === annee());
    }
    const cle = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (l.some(c => cle(c.nom) === 'POBENORD')) {   // liste de Pobè : ajoute les centres manquants (3109)
      ['POBE/C', 'ZONE RESIDENTIELLE'].forEach((nom) => { if (!l.some(c => cle(c.nom) === cle(nom))) { const n = { id: A().uid(), annee: annee(), nom, ordre: l.length }; D().centresCep.push(n); l.push(n); A().saveData(); } });
    }
    return l.sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || fr(a.nom, b.nom));
  }
  const rec = (ecoleId) => (D().provCep || []).filter(r => r.annee === annee() && String(r.ecoleId) === String(ecoleId))[0] || null;
  function recSure(ecoleId) {
    D().provCep = D().provCep || [];
    let r = rec(ecoleId);
    if (!r) { r = { id: A().uid(), annee: annee(), ecoleId: ecoleId, centre: '' }; D().provCep.push(r); }
    return r;
  }
  const estPrimaire = (e) => e.type === 'EPP' || e.type === 'EPPRIV';
  function cm2Base(e) {
    const f = (D().effectifs || []).filter(x => String(x.ecoleId) === String(e.id) && (!x.annee || x.annee === annee()))[0];
    if (f && (n0(f.c_cm2_G) + n0(f.c_cm2_F))) return { g: n0(f.c_cm2_G), f: n0(f.c_cm2_F), src: 'effectifs' };
    const c = global.CepZone ? global.CepZone.cepEcole(e, annee()) : null;
    if (c && c.fiche && (c.insc[0] + c.insc[1])) return { g: c.insc[0], f: c.insc[1], src: 'CEP' };
    return { g: 0, f: 0, src: '' };
  }
  function cm2Eff(e) {
    const b = cm2Base(e), r = rec(e.id) || {};
    return { g: r.cm2g !== undefined && r.cm2g !== null && r.cm2g !== '' ? n0(r.cm2g) : b.g, f: r.cm2f !== undefined && r.cm2f !== null && r.cm2f !== '' ? n0(r.cm2f) : b.f, base: b };
  }
  const ecolesPrimaires = () => (D().ecoles || []).filter(estPrimaire).sort((a, b) => fr(a.nom || '', b.nom || ''));
  const ecolesCM2 = () => ecolesPrimaires().filter(e => { const c = cm2Eff(e); return c.g + c.f > 0; });

  /** Chiffres d'une école de provenance (valeur saisie, sinon valeur calculée). */
  function ligne(e) {
    const r = rec(e.id) || {}, cm = cm2Eff(e), cep = global.CepZone ? global.CepZone.cepEcole(e, annee()) : { comp: [0, 0], adm: [0, 0] };
    const v = (k, d) => (r[k] === undefined || r[k] === null || r[k] === '' ? d : n0(r[k]));
    const L = { ecole: e, nom: e.nom || '' };
    L.off_g = v('off_g', cm.g); L.off_f = v('off_f', cm.f); L.off_hg = v('off_hg', 0); L.off_hf = v('off_hf', 0);
    L.lib_g = v('lib_g', 0); L.lib_f = v('lib_f', 0); L.lib_hg = v('lib_hg', 0); L.lib_hf = v('lib_hf', 0);
    L.ins_g = L.off_g + L.lib_g; L.ins_f = L.off_f + L.lib_f; L.ins_hg = L.off_hg + L.lib_hg; L.ins_hf = L.off_hf + L.lib_hf;
    L.comp_g = v('comp_g', cep.comp[0]); L.comp_f = v('comp_f', cep.comp[1]); L.comp_hg = v('comp_hg', 0); L.comp_hf = v('comp_hf', 0);
    L.adm_g = v('adm_g', cep.adm[0]); L.adm_f = v('adm_f', cep.adm[1]); L.adm_hg = v('adm_hg', 0); L.adm_hf = v('adm_hf', 0);
    return L;
  }
  const CLES = ['off_g', 'off_f', 'off_hg', 'off_hf', 'lib_g', 'lib_f', 'lib_hg', 'lib_hf', 'ins_g', 'ins_f', 'ins_hg', 'ins_hf',
    'comp_g', 'comp_f', 'comp_hg', 'comp_hf', 'adm_g', 'adm_f', 'adm_hg', 'adm_hf'];
  function somme(ls) { const t = {}; CLES.forEach(k => { t[k] = ls.reduce((s, l) => s + (l[k] || 0), 0); }); t.n = ls.length; return t; }
  const ecolesDuCentre = (nom) => ecolesPrimaires().filter(e => { const r = rec(e.id); return r && r.centre === nom; });
  const lignesCentre = (nom) => ecolesDuCentre(nom).map(ligne);

  /* ------------------------------------------------------------------ tableaux (même spécification pour écran, PDF, Word, Excel) */
  const GFT = ['G', 'F', 'T'];
  const trio = (t, k) => [t[k + '_g'], t[k + '_f'], t[k + '_g'] + t[k + '_f']];
  const hand = (t, k) => [t[k + '_hg'], t[k + '_hf'], t[k + '_hg'] + t[k + '_hf']];
  function specInscrits(titre, libCol, lignes, note) {
    const row = (nom, t) => [nom].concat(trio(t, 'off'), trio(t, 'lib'), trio(t, 'ins'), hand(t, 'ins'));
    return { titre, head: [[[libCol, 1, 2], ['Candidats officiels', 3, 1], ['Candidats libres', 3, 1], ['Total inscrits', 3, 1], ['Dont handicapés', 3, 1]], GFT.concat(GFT, GFT, GFT).map(x => [x, 1, 1])],
      rows: lignes.map(l => row(l.nom, l.t || l)), total: row('TOTAL', somme(lignes.map(l => l.t || l))), note };
  }
  function specResultats(titre, lignes) {
    const row = (nom, t) => { const c = trio(t, 'comp'), a = trio(t, 'adm'); return [nom].concat(c, hand(t, 'comp'), a, hand(t, 'adm'), [pc(a[0], c[0]), pc(a[1], c[1]), pc(a[2], c[2])]); };
    return { titre, head: [[['École de provenance', 1, 2], ['Ont composé', 3, 1], ['Dont handicapés', 3, 1], ['Admis', 3, 1], ['Dont handicapés', 3, 1], ['Taux de réussite (admis / ont composé)', 3, 1]], GFT.concat(GFT, GFT, GFT, GFT).map(x => [x, 1, 1])],
      rows: lignes.map(l => row(l.nom, l)), total: row('TOTAL', somme(lignes)) };
  }
  function specSynthese(titre, t) {
    const I = trio(t, 'ins'), C = trio(t, 'comp'), Ad = trio(t, 'adm'), IH = hand(t, 'ins'), CH = hand(t, 'comp'), AH = hand(t, 'adm');
    const taux = (a, b) => a.map((x, i) => pc(x, b[i]));
    return { titre, head: [[['Indicateur', 1, 2], ['Ensemble des candidats', 3, 1], ['Dont handicapés', 3, 1]], ['Garçons', 'Filles', 'Total', 'Garçons', 'Filles', 'Total'].map(x => [x, 1, 1])],
      rows: [['Candidats inscrits'].concat(I, IH), ['Candidats ayant composé'].concat(C, CH), ['Candidats admis'].concat(Ad, AH),
        ['Taux de présence (ont composé / inscrits)'].concat(taux(C, I), taux(CH, IH)),
        ['Taux de réussite (admis / ont composé)'].concat(taux(Ad, C), taux(AH, CH)),
        ['Taux d’admission (admis / inscrits)'].concat(taux(Ad, I), taux(AH, IH))], total: null };
  }
  const TD = 'border:1px solid #444;padding:3px 6px;text-align:center;font-size:11px';
  function htmlSpec(s) {
    let h = '<h4 style="margin:14px 0 4px;color:#006633">' + esc(s.titre) + '</h4><div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%"><thead>';
    s.head.forEach(r => { h += '<tr>' + r.map(c => '<th style="' + TD + ';background:#006633;color:#fff"' + (c[1] > 1 ? ' colspan="' + c[1] + '"' : '') + (c[2] > 1 ? ' rowspan="' + c[2] + '"' : '') + '>' + esc(c[0]) + '</th>').join('') + '</tr>'; });
    h += '</thead><tbody>';
    const lg = (r, tot) => '<tr>' + r.map((c, i) => '<td style="' + TD + (i === 0 ? ';text-align:left' : '') + (tot ? ';background:#d9eadf;font-weight:bold' : '') + '">' + esc(c) + '</td>').join('') + '</tr>';
    s.rows.forEach(r => { h += lg(r, false); });
    if (s.total) h += lg(s.total, true);
    return h + '</tbody></table></div>' + (s.note ? '<p style="font-size:11px;color:#555">' + esc(s.note) + '</p>' : '');
  }
  function specsCentre(nom) {
    const ls = lignesCentre(nom), t = somme(ls);
    return [specInscrits('Tableau 1 — Écoles de provenance et candidats inscrits — centre ' + nom, 'École de provenance', ls),
      specResultats('Tableau 2 — Candidats ayant composé et admis, par école — centre ' + nom, ls),
      specSynthese('Tableau 3 — Synthèse du centre ' + nom + ' : effectifs et taux', t)];
  }
  function specsCS() {
    const cs = centres().map(c => { const ls = lignesCentre(c.nom); return Object.assign({ nom: c.nom, n: ls.length }, somme(ls)); });
    const T = somme(cs);
    return [specInscrits('Tableau 1 — Récapitulatif des centres de composition : candidats inscrits', 'Centre de composition', cs),
      specSynthese('Tableau 2 — Synthèse totale de la circonscription : effectifs et taux', T)];
  }

  /* ------------------------------------------------------------------ exports */
  function entete() { try { return A().enteteDocument({}); } catch (e) { return '<h3 style="text-align:center">RÉPUBLIQUE DU BÉNIN</h3>'; } }
  function docHtml(centre) {
    const specs = centre ? specsCentre(centre) : specsCS();
    const titre = centre ? 'CEP ' + annee() + ' — CENTRE DE COMPOSITION « ' + centre + ' »' : 'CEP ' + annee() + ' — CENTRES DE COMPOSITION : SYNTHÈSE DE LA CIRCONSCRIPTION';
    return { titre, html: '<div>' + entete() + '<h3 style="text-align:center;color:#006633">' + esc(titre) + '</h3>' + specs.map(htmlSpec).join('') + '</div>' };
  }
  const nomFic = (centre) => 'CEP_' + (centre ? 'centre_' + centre.replace(/[^A-Za-z0-9]+/g, '_') : 'synthese_CS') + '_' + annee();
  function exporter(mode, centre) {
    const d = docHtml(centre || '');
    if (mode === 'xlsx') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(global.XlsxEcrire.depuisHtmlBlob('\uFEFF<html><head><meta charset="utf-8"></head><body>' + d.html + '</body></html>'));
      a.download = nomFic(centre) + '.xlsx'; document.body.append(a); a.click(); setTimeout(() => a.remove(), 1500);
    } else global.DocExport.telecharger(mode, d.titre, d.html, nomFic(centre));
  }

  /* ------------------------------------------------------------------ actions */
  const reaff = () => page();
  function maj(ecoleId, k, v) {
    const r = recSure(ecoleId);
    if (v === '' || v === null) delete r[k]; else r[k] = n0(v);
    A().saveData(); reaff();
  }
  function majMotif(ecoleId, v) { recSure(ecoleId).motif = v; A().saveData(); }
  function affecter(ecoleId, centre) { if (!ecoleId) return; recSure(ecoleId).centre = centre; A().saveData(); reaff(); }
  function reinit(ecoleId) { const r = rec(ecoleId); if (!r) return; const c = r.centre; Object.keys(r).forEach(k => { if (!/^(id|annee|ecoleId|centre)$/.test(k)) delete r[k]; }); r.centre = c; A().saveData(); reaff(); }
  function majResp(id, k, v) { const c = (D().centresCep || []).filter(x => String(x.id) === String(id))[0]; if (c) { c[k] = String(v || '').trim(); A().saveData(); } }
  function ajouterCentre() {
    const el = document.getElementById('cc-nouveau'); const nom = (el && el.value || '').trim().toUpperCase(); if (!nom) return;
    if (centres().some(c => c.nom === nom)) { alert('Ce centre existe déjà.'); return; }
    D().centresCep.push({ id: A().uid(), annee: annee(), nom, ordre: centres().length }); A().saveData(); reaff();
  }
  function supprimerCentre(nom) {
    if (!confirm('Supprimer le centre « ' + nom + ' » ? Ses écoles seront retirées du centre (leurs saisies sont conservées).')) return;
    D().centresCep = D().centresCep.filter(c => !(c.annee === annee() && c.nom === nom));
    (D().provCep || []).forEach(r => { if (r.annee === annee() && r.centre === nom) r.centre = ''; });
    if (etat.onglet === 'c:' + nom) etat.onglet = 'cs';
    A().saveData(); reaff();
  }
  function reprendrePobe() {
    POBE.forEach(nom => { if (!centres().some(c => c.nom === nom)) D().centresCep.push({ id: A().uid(), annee: annee(), nom, ordre: centres().length }); });
    A().saveData(); reaff();
  }
  const onglet = (o) => { etat.onglet = o; reaff(); };
  const filtre = (v) => { etat.cm2seul = !!v; reaff(); };

  /* ------------------------------------------------------------------ écrans */
  const BT = (txt, js) => '<button class="btn btn-secondary" onclick="' + js + '">' + txt + '</button> ';
  const barreExport = (centre) => { const c = centre ? ',\'' + esc(centre).replace(/'/g, '\\\'') + '\'' : ''; return '<p style="display:flex;gap:6px;flex-wrap:wrap">'
    + BT('PDF', 'CentresCep.exporter(\'pdf\'' + c + ')') + BT('Word', 'CentresCep.exporter(\'docx\'' + c + ')') + BT('Excel', 'CentresCep.exporter(\'xlsx\'' + c + ')') + '</p>'; };
  const inp = (id, k, val, defaut) => '<input type="number" min="0" style="width:52px" value="' + (val === undefined || val === null ? '' : val) + '" placeholder="' + defaut + '" onchange="CentresCep.maj(\'' + id + '\',\'' + k + '\',this.value)">';

  function vueCS() {
    return '<p class="ped-aide">Compilation des centres : aucun nom d’école ici. Chaque centre a son propre onglet (3 tableaux).</p>' + barreExport('') + specsCS().map(htmlSpec).join('');
  }
  function vueCentre(nom) {
    const ls = lignesCentre(nom), deja = ecolesDuCentre(nom).map(e => String(e.id));
    const libres = ecolesCM2().filter(e => { const r = rec(e.id); return !(r && r.centre); });
    const cc = centres().filter(c => c.nom === nom)[0] || {};
    let h = barreExport(nom) + '<p><b>Responsable du centre :</b> ' + esc(cc.resp || '—') + (cc.tel ? ' · ' + esc(cc.tel) : '') + '</p>' + specsCentre(nom).map(htmlSpec).join('');
    h += '<h4 style="margin:18px 0 4px;color:#006633">Ajouter une école de provenance au centre</h4><p><select id="cc-add"><option value="">— école ayant le CM2, sans centre —</option>'
      + libres.map(e => '<option value="' + esc(e.id) + '">' + esc(e.nom) + '</option>').join('') + '</select> '
      + '<button class="btn btn-success" onclick="CentresCep.affecter(document.getElementById(\'cc-add\').value,\'' + esc(nom).replace(/'/g, '\\\'') + '\')">+ Ajouter</button></p>';
    h += '<h4 style="margin:12px 0 4px;color:#006633">Saisie par école de provenance (case vide = valeur calculée)</h4>'
      + '<div style="overflow-x:auto"><table class="liste-classe" style="font-size:11px"><thead><tr><th rowspan="2">École</th><th colspan="4">Officiels G · F · dont hand. G · F</th><th colspan="4">Libres G · F · dont hand. G · F</th><th colspan="4">Ont composé G · F · hand. G · F</th><th colspan="4">Admis G · F · hand. G · F</th><th rowspan="2"></th></tr><tr>' + '<th>G</th><th>F</th><th>hG</th><th>hF</th>'.repeat(4) + '</tr></thead><tbody>';
    ls.forEach(l => {
      const id = String(l.ecole.id), r = rec(id) || {};
      h += '<tr><td style="text-align:left">' + esc(l.nom) + '</td>';
      ['off', 'lib', 'comp', 'adm'].forEach(p => ['g', 'f', 'hg', 'hf'].forEach(s => { h += '<td>' + inp(id, p + '_' + s, r[p + '_' + s], l[p + '_' + s]) + '</td>'; }));
      h += '<td><button class="btn btn-secondary" onclick="CentresCep.reinit(\'' + id + '\')">Réinit.</button> <button class="btn btn-secondary" onclick="CentresCep.affecter(\'' + id + '\',\'\')">Retirer</button></td></tr>';
    });
    return h + (ls.length ? '' : '<tr><td colspan="18">Aucune école dans ce centre : ajoutez-en ci-dessus.</td></tr>') + '</tbody></table></div>';
  }
  function vueEcoles() {
    const cs = centres(), liste = etat.cm2seul ? ecolesCM2() : ecolesPrimaires();
    const nb = ecolesCM2().length, sans = ecolesCM2().filter(e => { const r = rec(e.id); return !(r && r.centre); }).length;
    let h = '<p class="ped-aide">Écoles primaires ayant des élèves au CM2 cette année (effectifs de l’année). L’effectif CM2 est modifiable (avec le motif : redoublants, transferts, candidats libres rattachés…). <b>' + nb + '</b> école(s) avec CM2 — <b>' + sans + '</b> sans centre.</p>'
      + '<p><label><input type="checkbox"' + (etat.cm2seul ? ' checked' : '') + ' onchange="CentresCep.filtre(this.checked)"> Seulement les écoles ayant le CM2</label></p>'
      + '<div style="overflow-x:auto"><table class="liste-classe" style="font-size:12px"><thead><tr><th>École</th><th>CM2 (effectifs) G / F</th><th>CM2 retenu G</th><th>CM2 retenu F</th><th>Motif de la modification</th><th>Centre de composition</th></tr></thead><tbody>';
    liste.forEach(e => {
      const id = String(e.id), r = rec(id) || {}, c = cm2Eff(e);
      h += '<tr><td style="text-align:left">' + esc(e.nom) + '</td><td>' + c.base.g + ' / ' + c.base.f + (c.base.src ? ' <small>(' + c.base.src + ')</small>' : '') + '</td>'
        + '<td>' + inp(id, 'cm2g', r.cm2g, c.base.g) + '</td><td>' + inp(id, 'cm2f', r.cm2f, c.base.f) + '</td>'
        + '<td><input style="width:170px" value="' + esc(r.motif || '') + '" onchange="CentresCep.majMotif(\'' + id + '\',this.value)"></td>'
        + '<td><select onchange="CentresCep.affecter(\'' + id + '\',this.value)"><option value="">—</option>' + cs.map(x => '<option' + (r.centre === x.nom ? ' selected' : '') + '>' + esc(x.nom) + '</option>').join('') + '</select></td></tr>';
    });
    return h + (liste.length ? '' : '<tr><td colspan="6">Aucune école : saisissez d’abord les effectifs (CM2) des écoles.</td></tr>') + '</tbody></table></div>';
  }
  function vueCentres() {
    return '<p class="ped-aide">Les centres de la circonscription de Pobè sont préchargés ; vous pouvez en ajouter, en supprimer, selon la saison.</p>'
      + '<ul>' + centres().map(c => '<li>' + esc(c.nom) + ' — ' + ecolesDuCentre(c.nom).length + ' école(s) · responsable : <input style="width:170px" placeholder="Nom" value="' + esc(c.resp || '') + '" onchange="CentresCep.majResp(\'' + esc(c.id) + '\',\'resp\',this.value)"> <input style="width:110px" placeholder="Téléphone" value="' + esc(c.tel || '') + '" onchange="CentresCep.majResp(\'' + esc(c.id) + '\',\'tel\',this.value)"> <button class="btn btn-secondary" onclick="CentresCep.supprimerCentre(\'' + esc(c.nom).replace(/'/g, '\\\'') + '\')">Supprimer</button></li>').join('') + '</ul>'
      + '<p><input id="cc-nouveau" placeholder="Nom du centre"> <button class="btn btn-success" onclick="CentresCep.ajouterCentre()">+ Ajouter</button> ' + BT('Reprendre les centres de Pobè', 'CentresCep.reprendrePobe()') + '</p>';
  }
  function page() {
    const el = document.getElementById('centresCep'); if (!el) return;
    const cs = centres();
    if (etat.onglet.indexOf('c:') === 0 && !cs.some(c => 'c:' + c.nom === etat.onglet)) etat.onglet = 'cs';
    const tabs = [['cs', 'Circonscription (synthèse)']].concat(cs.map(c => ['c:' + c.nom, c.nom]), [['ecoles', 'Écoles ayant le CM2'], ['centres', 'Gérer les centres']]);
    let h = '<div class="page-header"><h2>Centres de composition du CEP — ' + esc(annee()) + '</h2></div><div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">'
      + tabs.map(t => '<button class="btn ' + (t[0] === etat.onglet ? 'btn-primary' : 'btn-secondary') + '" onclick="CentresCep.onglet(this.dataset.o)" data-o="' + esc(t[0]) + '">' + esc(t[1]) + '</button>').join('') + '</div>';
    h += etat.onglet === 'cs' ? vueCS() : etat.onglet === 'ecoles' ? vueEcoles() : etat.onglet === 'centres' ? vueCentres() : vueCentre(etat.onglet.slice(2));
    el.innerHTML = h + '</div>';
  }
  global.Extra = global.Extra || { pages: {} };
  global.Extra.pages.centresCep = page;
  global.CentresCep = { page, onglet, filtre, maj, majMotif, affecter, reinit, ajouterCentre, majResp, supprimerCentre, reprendrePobe, exporter, specsCS, specsCentre, ecolesCM2, centres };
})(window);
