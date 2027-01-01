/* Personnel des rapports de rentrée 2026-2027 pour le poste d'une école (Mon école) : seul le personnel de l'école du poste est repris
   (agents ajoutés s'ils manquent, champs vides complétés : sexe, matricule, grade, diplômes, indice, cours tenus, année de naissance) ;
   rien n'est écrasé ni retiré. Les fiches de rentrée, de recensement et de fin d'année se remplissent d'après cette liste.
   S'exécute à l'ouverture tant que l'école du poste est reconnue ; données : data/personnel-rentree.js (fichier commun aux écoles de Pobè). */
(function (global) {
  'use strict';
  /* Fusion du personnel des rapports de rentrée 2026-2027 (CS Pobè, zones 1 et 3) dans la liste du personnel de l'application.
     Règles : on n'écrase jamais une valeur déjà saisie ; on complète les champs vides (sexe, matricule, grade, diplômes, indice,
     cours tenus, année de naissance) ; un agent absent de l'école est ajouté ; la même personne n'est jamais ajoutée deux fois. */
  const N = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/\bSTE\b/g, 'SAINTE');
  const T = (s) => N(s).replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(x => x && x !== 'EPSE' && x !== 'EPOUSE' && x !== 'EP');
  const STOP = /\b(EPP|EPM|EPV|EP|EM|EMC|EMPP|CSP|ECOLE|MATERNELLE|PUBLIQUE|LE|LA|LES|L|DE|DU|D|DES|ET)\b/g;
  const cleEcole = (nom, maternelle) => (maternelle ? 'M:' : 'P:') + N(nom).replace(/'/g, ' ').replace(STOP, ' ').replace(/[^A-Z0-9/]+/g, '');
  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);
  const pre = (x, y) => x === y || (x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x)));
  /** rec = {nom, pre} de la fiche ; full = « nom et prénoms » de l'agent déjà enregistré */
  function memePersonne(rec, full) {
    const R = T(rec.nom), P = T(full); if (!R.length || !P.length) return false;
    if (!R.every(r => P.some(p => pre(r, p)))) return false;
    const autres = P.filter(p => !R.some(r => pre(r, p))), G = T(rec.pre || '');
    const longs = G.filter(g => g.length >= 3);
    if (longs.length && autres.some(a => a.length >= 3)) return longs.some(g => autres.some(a => pre(g, a)));
    const ini = G.map(g => g[0]); if (ini.length && autres.length) return ini.some(i => autres.some(a => a[0] === i));
    return true;
  }
  const memeMatricule = (rec, mat, full) => !!rec.mat && !!mat && String(rec.mat).trim() === String(mat).trim() && sim(T(rec.nom + ' ' + (rec.pre || '')).join(''), T(full).join('')) >= 0.6;
  const vide = (v) => v === undefined || v === null || v === '';
  const CLASSES = (r) => (r.cl || []).join(', ');

  const VERSION = 'rentree-2026-5';
  const STATUT = (s, priv) => (priv ? 'PRIVE' : s === 'Privé' ? 'PRIVE' : s === 'Aspirant' ? 'Stagiaire' : s || '');
  function installer(ctx) {
    const { data, saveData, uid } = ctx, D = global.PERSONNEL_RENTREE;
    if (!D || !global.Config || !global.Config.estEcole()) return null;
    const poste = (data.ecoles || []).filter(e => e.posteLocal)[0]; if (!poste) return null;
    data.reglages = data.reglages || [];
    let r = data.reglages.find(x => x.id === 'personnelRentree');
    const marque = VERSION + '|' + poste.id;
    if (r && r.valeur === marque) return null;
    const mat = /^EM\b/i.test(poste.nom || '') || /^EM/.test(poste.type || '') || /MATERN/i.test(poste.nom || '');
    const cle = cleEcole(poste.nom, mat);
    const idx = []; D.ecoles.forEach((x, i) => { for (const n of [x.n].concat(x.al || [])) if (n && cleEcole(n, x.o === 'M') === cle) { idx.push(i); break; } });
    if (!idx.length) return null;   // école inconnue de la circonscription de Pobè : rien à reprendre
    data.personnel = data.personnel || [];
    const ici = () => data.personnel.filter(p => !p.ecoleId || p.ecoleId === poste.id);
    let ajoutes = 0, completes = 0;
    for (const rec of D.pers) {
      if (idx.indexOf(rec.e) < 0 || rec.inc || rec.ret) continue;
      const priv = D.ecoles[rec.e].s === 'Privé', plein = (p) => (p.nom || '') + ' ' + (p.prenoms || '');
      const liste = ici();
      const p = liste.find(x => memeMatricule(rec, x.matricule, plein(x))) || liste.find(x => memePersonne(rec, plein(x)));
      if (p) {
        let ch = false;
        if (!p.ecoleId) { p.ecoleId = poste.id; ch = true; }
        if (rec.sx && !p.sexe) { p.sexe = rec.sx; ch = true; }
        for (const [k, v] of [['matricule', rec.mat], ['grade', rec.gr], ['diplomeAca', rec.da], ['diplomePro', rec.dp], ['indice', rec.ix], ['cours', (rec.cl || [])[0]], ['coursTenus', CLASSES(rec)], ['qualite', rec.q], ['anneeNaissance', rec.an]]) if (rempli(p, k, v)) ch = true;
        if (!p.statut && rec.st) { p.statut = STATUT(rec.st, priv); ch = true; }
        if (ch) completes++;
      } else {
        data.personnel.push({ id: uid(), categorie: 'Enseignant', nom: (rec.nom + ' ' + (rec.pre || '')).trim(), prenoms: '', sexe: rec.sx || '', fonction: rec.fn === 'D' ? 'Directeur' : 'Adjoint',
          statut: STATUT(rec.st, priv), grade: rec.gr || '', matricule: rec.mat || '', diplomeAca: rec.da || '', diplomePro: rec.dp || '', indice: rec.ix || '',
          cours: (rec.cl || [])[0] || '', coursTenus: CLASSES(rec), qualite: rec.q || '', anneeNaissance: rec.an || '', ecoleId: poste.id, source: 'rapport-rentree-2026' });
        ajoutes++;
      }
    }
    if (!r) { r = { id: 'personnelRentree' }; data.reglages.push(r); }
    r.valeur = marque; r.rapport = { date: new Date().toISOString(), ajoutes, completes };
    saveData();
    return { ajoutes, completes };
  }
  global.PersonnelRentreeEcole = { installer, memePersonne, cleEcole };
})(window);
