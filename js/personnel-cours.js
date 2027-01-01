/* République du Bénin — MEMP — CS Pobè — Personnel du privé (hors carrière) et personnel par section / cours
   • Le personnel des écoles privées est à part : il n'entre ni dans la gestion de carrière, ni dans les départs à la retraite
     (un directeur retraité de la fonction publique reste directeur de son école privée, avec ou sans la mention « retraité ») ;
   • « Personnel par cours » : maternelle par section (petits, moyens, grands), primaire du CI au CM2, par zone pédagogique (H, F, T).
   Conception : Maître Aimé FACHOLA — Tél. +229 01 96 51 03 33 */
(function (global) {
  'use strict';
  const A = () => global.AppBridge;
  const D = () => A().data;
  const esc = (t) => A().echapper(t == null ? '' : String(t));
  const fr = (a, b) => String(a).localeCompare(String(b), 'fr', { sensitivity: 'base' });
  const etat = { secteur: 'tous' };
  const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ecoleDe = (p) => (D().ecoles || []).filter(e => String(e.id) === String(p.ecoleId))[0] || null;
  const zoneDe = (e) => (e && (e.zone_ped || e.zone)) || '';
  /* agent du privé : statut « Privé » ou école privée */
  function estPrive(p) {
    if (/^priv/.test(sansAccent(p && p.statut))) return true;
    const e = p && ecoleDe(p);
    return !!(e && /PRIV$/.test(String(e.type || '')));
  }
  const RUBS = [['PS', 'Maternelle — petite section'], ['MS', 'Maternelle — moyenne section'], ['GS', 'Maternelle — grande section'],
    ['CI', 'CI'], ['CP', 'CP'], ['CE1', 'CE1'], ['CE2', 'CE2'], ['CM1', 'CM1'], ['CM2', 'CM2'], ['AUTRE', 'Sans classe / autres fonctions']];
  function rubriques(p) {
    const t = sansAccent((p.coursTenus || '') + ' ' + (p.cours || '')), out = [];
    if (/\b(ps|sp|petits?e?s?|petite section)\b/.test(t)) out.push('PS');
    if (/\b(ms|moyens?n?e?s?|moyenne section)\b/.test(t)) out.push('MS');
    if (/\b(gs|sg|grands?e?s?|grande section)\b/.test(t)) out.push('GS');
    ['ci', 'cp', 'ce1', 'ce2', 'cm1', 'cm2'].forEach(c => { if (new RegExp('\\b' + c + '\\b').test(t)) out.push(c.toUpperCase()); });
    return out.length ? out : ['AUTRE'];
  }
  const actifs = () => (D().personnel || []).filter(p => global.Carriere.estActif(p) && (p.categorie || 'Enseignant') === 'Enseignant');
  const TD = 'border:1px solid #999;padding:3px 6px;text-align:center';
  const fmtDate = (d) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? String(d) : x.toLocaleDateString('fr-FR'); };
  const table = (tetes, lignes, totalPremier) => '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>'
    + tetes.map(c => '<th style="' + TD + ';background:#006633;color:#fff">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>'
    + lignes.map((r, i) => '<tr>' + r.map((c, j) => '<td style="' + TD + (j === 0 ? ';text-align:left' : '') + (totalPremier && i === lignes.length - 1 ? ';background:#d9eadf;font-weight:bold' : '') + '">' + esc(c) + '</td>').join('') + '</tr>').join('')
    + '</tbody></table></div>';
  function exporter(mode, titre, html, nom) {
    if (mode === 'xlsx') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(global.XlsxEcrire.depuisHtmlBlob('\uFEFF<html><head><meta charset="utf-8"></head><body><h3>' + esc(titre) + '</h3>' + html + '</body></html>'));
      a.download = nom + '.xlsx'; document.body.append(a); a.click(); setTimeout(() => a.remove(), 1500);
    } else global.DocExport.telecharger(mode, titre, html, nom);
  }
  const barre = (cle) => '<p style="display:flex;gap:6px;flex-wrap:wrap">' + ['pdf:PDF', 'docx:Word', 'xlsx:Excel'].map(x => { const [m, l] = x.split(':'); return '<button class="btn btn-secondary" onclick="PersonnelCours.exporter(\'' + m + '\',\'' + cle + '\')">' + l + '</button>'; }).join(' ') + '</p>';

  /* ------------------------------------------------------------ personnel par cours */
  function donneesCours() {
    let l = actifs();
    if (etat.secteur === 'public') l = l.filter(p => !estPrive(p));
    if (etat.secteur === 'prive') l = l.filter(estPrive);
    const zones = [...new Set(l.map(p => zoneDe(ecoleDe(p))).filter(Boolean))].sort(fr);
    if (l.some(p => !zoneDe(ecoleDe(p)))) zones.push('');
    const L = l.map(p => ({ p, rub: rubriques(p), zone: zoneDe(ecoleDe(p)), ecole: (ecoleDe(p) || {}).nom || '' }));
    const cpt = (r, z, sx) => L.filter(x => x.rub.includes(r) && (z === null || x.zone === z) && (!sx || x.p.sexe === sx)).length;
    const tetes = ['Section / cours'];
    zones.forEach(z => { const n = z || 'Sans zone'; tetes.push(n + ' H', n + ' F', n + ' T'); });
    tetes.push('Total H', 'Total F', 'Total T');
    const ligne = (r, lib) => { const c = [lib]; zones.forEach(z => c.push(cpt(r, z, 'M'), cpt(r, z, 'F'), cpt(r, z, ''))); c.push(cpt(r, null, 'M'), cpt(r, null, 'F'), cpt(r, null, '')); return c; };
    const tot = ['Ensemble des agents']; zones.forEach(z => { const a = L.filter(x => x.zone === z); tot.push(a.filter(x => x.p.sexe === 'M').length, a.filter(x => x.p.sexe === 'F').length, a.length); });
    tot.push(L.filter(x => x.p.sexe === 'M').length, L.filter(x => x.p.sexe === 'F').length, L.length);
    return { L, tetes, lignes: RUBS.map(([r, lib]) => ligne(r, lib)).concat([tot]) };
  }
  const htmlCours = (d) => '<h4>Personnel par section (maternelle) et par cours (primaire)</h4>' + table(d.tetes, d.lignes, true)
    + RUBS.map(([r, lib]) => { const a = d.L.filter(x => x.rub.includes(r)).sort((x, y) => fr(x.ecole, y.ecole) || fr(x.p.nom || '', y.p.nom || '')); if (!a.length) return '';
      return '<h4>' + esc(lib) + ' — ' + a.length + ' agent(s)</h4>' + table(['N°', 'Nom et prénoms', 'Sexe', 'Fonction', 'École', 'Zone', 'Secteur'],
        a.map((x, i) => [i + 1, ((x.p.nom || '') + ' ' + (x.p.prenoms || '')).trim(), x.p.sexe || '', x.p.fonction || '', x.ecole, x.zone, estPrive(x.p) ? 'Privé' : 'Public']), false); }).join('');
  function pageCours() {
    const el = document.getElementById('personnelCours'); if (!el) return;
    const d = donneesCours();
    el.innerHTML = '<div class="page-header"><h2>Personnel par section et par cours</h2></div><div class="card">'
      + '<p class="ped-aide">Rubrique d’après les « cours tenus » de la fiche de chaque agent (un agent d’une classe multigrade compte dans chacun de ses cours). Maternelle : petite, moyenne, grande section ; primaire : CI à CM2.</p>'
      + '<p><label>Secteur : <select onchange="PersonnelCours.secteur(this.value)">' + [['tous', 'Public et privé'], ['public', 'Public seulement'], ['prive', 'Privé seulement']].map(o => '<option value="' + o[0] + '"' + (etat.secteur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label></p>'
      + barre('cours') + htmlCours(d) + '</div>';
  }
  /* ------------------------------------------------------------ personnel du privé */
  function donneesPrive() {
    const l = actifs().filter(estPrive).map(p => ({ p, e: ecoleDe(p) })).sort((a, b) => fr((a.e || {}).nom || '', (b.e || {}).nom || '') || fr(a.p.nom || '', b.p.nom || ''));
    const tetes = ['N°', 'Nom et prénoms', 'Sexe', 'Fonction', 'École', 'Zone', 'Matricule', 'Grade', 'Naissance', 'Téléphone', 'Cours tenus'];
    return { l, tetes, lignes: l.map((x, i) => [i + 1, ((x.p.nom || '') + ' ' + (x.p.prenoms || '')).trim(), x.p.sexe || '', x.p.fonction || '', (x.e || {}).nom || '', zoneDe(x.e), x.p.matricule || '', x.p.grade || '', fmtDate(x.p.dateNaissance) || x.p.anneeNaissance || '', x.p.telephone || '', x.p.coursTenus || x.p.cours || '']) };
  }
  function pagePrive() {
    const el = document.getElementById('personnelPrive'); if (!el) return;
    const d = donneesPrive();
    el.innerHTML = '<div class="page-header"><h2>Personnel du privé (hors carrière)</h2></div><div class="card">'
      + '<p class="ped-aide">Les agents des écoles privées sont à part : ils ne figurent ni dans la gestion de carrière ni dans les départs à la retraite. Un directeur retraité de la fonction publique reste directeur de son école privée. <b>' + d.l.length + '</b> agent(s).</p>'
      + barre('prive') + table(d.tetes, d.lignes, false) + '</div>';
  }
  const cache = () => ({ cours: ['PERSONNEL PAR SECTION ET PAR COURS', () => htmlCours(donneesCours()), 'Personnel_par_cours'], prive: ['PERSONNEL DU PRIVÉ (HORS CARRIÈRE)', () => { const d = donneesPrive(); return table(d.tetes, d.lignes, false); }, 'Personnel_prive'] });
  function exp(mode, cle) { const c = cache()[cle]; exporter(mode, c[0], c[1](), c[2] + '_' + A().anneeActive()); }
  global.Extra = global.Extra || { pages: {} };
  global.Extra.pages.personnelCours = pageCours;
  global.Extra.pages.personnelPrive = pagePrive;
  global.PersonnelCours = { exporter: exp, secteur: (v) => { etat.secteur = v; pageCours(); } };
  global.PersonnelPrive = { estPrive, rubriques };
})(window);
