/* République du Bénin — MEMP — CS Pobè : personnel des rapports de rentrée 2026-2027 (zones 1 et 3). Une seule fois par version du fichier :
   les agents absents sont ajoutés à leur école (privé compris), les champs vides des agents déjà présents sont complétés (sexe, matricule, grade,
   diplômes, indice, cours tenus, année de naissance) ; rien n'est écrasé. Les fiches de rentrée, de recensement et de fin d'année se remplissent
   ensuite d'après cette liste. Données : data/personnel-rentree.js. */
(function (global) {
  'use strict';
  /* (module commun) Fusion du personnel des rapports de rentrée 2026-2027 (CS Pobè, zones 1 et 3) dans la liste du personnel de l'application.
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
  /** A = adaptateur de l'application : ecoles(), cleDe(ecole), ecoleId(p), plein(p), mat(p), sexe(p), completer(p, rec, ecole), creer(rec, ecole) */
  function fusionner(liste, D, A) {
    const st = { ecolesTrouvees: 0, ajoutes: 0, completes: 0, sexes: 0, sansEcole: 0, ignores: 0, conflitsSexe: [], absents: [] };
    const idx = new Map(); for (const e of A.ecoles()) idx.set(A.cleDe(e), e);
    const ecs = D.ecoles.map(x => { for (const n of [x.n].concat(x.al || [])) { const e = n && idx.get(cleEcole(n, x.o === 'M')); if (e) return e; } return null; });
    st.ecolesTrouvees = new Set(ecs.filter(Boolean).map(e => e.id)).size;
    if (st.ecolesTrouvees < 20) { st.ignore = true; return st; }
    for (const rec of D.pers) {
      if (rec.inc) { st.ignores++; continue; }
      const ecole = ecs[rec.e]; if (!ecole) { st.sansEcole++; st.absents.push(D.ecoles[rec.e].f); continue; }
      const ici = liste.filter(p => A.ecoleId(p) === ecole.id);
      const plein = (p) => A.plein(p);
      let p = ici.find(x => memeMatricule(rec, A.mat(x), plein(x))) || ici.find(x => memePersonne(rec, plein(x)));
      if (!p && rec.mat) { const ail = liste.find(x => memeMatricule(rec, A.mat(x), plein(x))); if (ail) p = ail; }
      if (p) { const r = A.completer(p, rec, ecole); if (r.change) st.completes++; if (r.sexe) st.sexes++; if (r.conflit) st.conflitsSexe.push(r.conflit); }
      else { liste.push(A.creer(rec, ecole)); st.ajoutes++; }
    }
    return st;
  }
  const rempli = (o, k, v) => { if (!vide(v) && vide(o[k])) { o[k] = v; return true; } return false; };

  const VERSION = 'rentree-2026-1';
  const STATUT = (s) => (s === 'Privé' ? 'PRIVE' : s === 'Aspirant' ? 'Stagiaire' : s || '');
  function installer(ctx) {
    const { data, saveData, uid } = ctx, D = global.PERSONNEL_RENTREE;
    if (!D || (global.Config && global.Config.estEcole && global.Config.estEcole())) return null;
    if (!(data.ecoles || []).length) return null;
    data.reglages = data.reglages || [];
    let r = data.reglages.find(x => x.id === 'personnelRentree');
    if (r && r.valeur === VERSION) return null;
    data.personnel = data.personnel || [];
    const A = {
      ecoles: () => data.ecoles, cleDe: (e) => cleEcole(e.nom, /^EM/.test(e.type || '') || /^EM\b/i.test(e.nom || '')),
      ecoleId: (p) => p.ecoleId, plein: (p) => (p.nom || '') + ' ' + (p.prenoms || ''), mat: (p) => p.matricule,
      completer(p, rec, e) {
        let ch = false, sexe = false, conflit = null;
        if (rec.sx) { if (!p.sexe) { p.sexe = rec.sx; ch = sexe = true; } else if (p.sexe !== rec.sx) conflit = (p.nom || '') + ' (' + e.nom + ') : ' + p.sexe + ' (liste) / ' + rec.sx + ' (fiche de rentrée)'; }
        const m = [['matricule', rec.mat], ['grade', rec.gr], ['diplomeAca', rec.da], ['diplomePro', rec.dp], ['indice', rec.ix], ['cours', (rec.cl || [])[0]], ['coursTenus', CLASSES(rec)], ['qualite', rec.q], ['anneeNaissance', rec.an]];
        for (const [k, v] of m) if (rempli(p, k, v)) ch = true;
        if (!p.statut && rec.st) { p.statut = STATUT(rec.st); ch = true; }
        return { change: ch, sexe, conflit };
      },
      creer: (rec, e) => ({ id: uid(), categorie: 'Enseignant', nom: (rec.nom + ' ' + (rec.pre || '')).trim(), prenoms: '', sexe: rec.sx || '', fonction: rec.fn === 'D' ? 'Directeur' : 'Adjoint',
        statut: STATUT(D.ecoles[rec.e].s === 'Privé' ? 'Privé' : rec.st), grade: rec.gr || '', matricule: rec.mat || '', diplomeAca: rec.da || '', diplomePro: rec.dp || '', indice: rec.ix || '',
        cours: (rec.cl || [])[0] || '', coursTenus: CLASSES(rec), qualite: rec.q || '', anneeNaissance: rec.an || '', ecoleId: e.id, source: 'rapport-rentree-2026' }),
    };
    const st = fusionner(data.personnel, D, A);
    if (st.ignore) return st;
    if (!r) { r = { id: 'personnelRentree' }; data.reglages.push(r); }
    r.valeur = VERSION; r.rapport = { date: new Date().toISOString(), ajoutes: st.ajoutes, completes: st.completes, sexes: st.sexes, conflits: st.conflitsSexe, ecolesAbsentes: [...new Set(st.absents)] };
    saveData();
    return st;
  }
  global.PersonnelRentree = { installer, fusionner, memePersonne, cleEcole };
})(window);
