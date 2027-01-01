/* République du Bénin — MEMP — CS Pobè / Mon école : fiches de rentrée 2026-2027 préremplies (zones 1, 2 et 3).
   Pour chaque école : relevé d'effectifs (par cours et par sexe, redoublants, sans acte, handicapés ; sections pour la maternelle), locaux (salles,
   bureaux), mobilier, manuels et équipements, rapport de rentrée, identité de l'école. Cases vides seulement : rien n'est écrasé, rien n'est dupliqué.
   Édition « Mon école » : seule l'école du poste est préremplie. Une seule fois par version du fichier. Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const VERSION = 'fiches-rentree-2026-2', CL = ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'], SX = ['G', 'F'];
  const N = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/\bSTE\b/g, 'SAINTE');
  const STOP = /\b(EPP|EPM|EPV|EP|EM|EMC|EMPP|CSP|ECOLE|MATERNELLE|PUBLIQUE|LE|LA|LES|L|DE|DU|D|DES|ET)\b/g;
  const cleEcole = (nom, maternelle) => (maternelle ? 'M:' : 'P:') + N(nom).replace(/'/g, ' ').replace(STOP, ' ').replace(/[^A-Z0-9/]+/g, '');
  const estM = (e) => /^EM/.test(e.type || '') || /^EM\b/i.test(e.nom || '');
  const n0 = (x) => { const k = parseInt(x, 10); return Number.isFinite(k) && k > 0 ? k : 0; };
  const vide = (x) => x === undefined || x === null || x === '';
  function installer(ctx) {
    const data = ctx.data, J = global.FICHES_RENTREE_2026; if (!J || !data.ecoles || !data.ecoles.length) return null;
    const ecoleMode = !!(global.Config && global.Config.estEcole && global.Config.estEcole());
    const poste = ecoleMode ? data.ecoles.find(e => e.posteLocal) : null;
    if (ecoleMode && !poste) return null;
    data.reglages = data.reglages || [];
    const cle = ecoleMode ? 'fichesRentree' : 'fichesRentree', marque = VERSION + (poste ? '|' + poste.id : '');
    let reg = data.reglages.find(r => r.id === cle);
    if (reg && reg.valeur === marque) return null;
    const idx = new Map(data.ecoles.map(e => [cleEcole(e.nom, estM(e)), e]));
    const trouve = J.ecoles.map(x => { for (const n of [x.n].concat(x.al || [])) { const e = n && idx.get(cleEcole(n, x.o === 'M')); if (e) return e; } return null; });
    if (!ecoleMode && new Set(trouve.filter(Boolean).map(e => e.id)).size < 20) return null;
    const annee = J.annee, bilan = { effectifs: 0, locaux: 0, mobilier: 0, rapports: 0, identite: 0, ecoles: 0 };
    J.ecoles.forEach((x, i) => {
      const e = trouve[i]; if (!e || (poste && e.id !== poste.id)) return;
      bilan.ecoles++;
      const v = x.v, mat = x.o === 'M';
      /* ---- effectifs ---- */
      const nouv = {};
      if (mat) {
        for (const [sc, c] of [['sp', 'pet'], ['sg', 'gra']]) for (const g of SX) {
          const d = v[`rep.debut.${c}_${g}`], b = v[`rep.besoin.${c}_${g}`];
          if (!vide(d)) { nouv[`s_eff_${sc}_${g}`] = n0(d); nouv[`rent_debut_${sc}_${g}`] = n0(d); }
          if (!vide(b)) nouv[`rent_besoin_${sc}_${g}`] = n0(b);
        }
      } else {
        for (const c of CL) for (const g of SX) { const d = v[`eff.nb.${c}_${g}`]; if (!vide(d)) nouv[`c_${c.toLowerCase()}_${g}`] = n0(d); }
        const som = (k) => CL.reduce((s, c) => s + SX.reduce((t, g) => t + n0(v[`eff.${k}.${c}_${g}`]), 0), 0);
        const has = (k) => CL.some(c => SX.some(g => !vide(v[`eff.${k}.${c}_${g}`])));
        if (has('handic')) nouv.handicapes = som('handic'); if (has('red')) nouv.redoublants = som('red'); if (has('sans_acte')) nouv.sansActe = som('sans_acte');
      }
      if (Object.keys(nouv).length) {
        let r = data.effectifs.find(y => y.ecoleId == e.id && (!y.annee || y.annee === annee));
        const neuf = !r;
        /* 3127 : un relevé venu des anciens effectifs de la CS (2024-2025) et jamais retouché est remplacé par les effectifs du rapport de rentrée 2026-2027 */
        if (r && r._officiel && r._empreinte && r._empreinte === JSON.stringify(Object.keys(r).filter(k => /^(c_|s_eff_|total)/.test(k)).sort().map(k => [k, +r[k] || 0]))) {
          Object.keys(r).forEach(k => { if (/^(c_|s_eff_|rent_debut_|rent_besoin_|total)/.test(k)) delete r[k]; });
          r._officiel = false; delete r._empreinte; r.source = 'rapport-rentree-2026';
        }
        if (!r) { r = { id: ctx.uid(), ecoleId: e.id, annee, ages: {}, source: 'rapport-rentree-2026' }; data.effectifs.push(r); }
        let n = 0;
        for (const [k, val] of Object.entries(nouv)) if (!n0(r[k])) { if (r[k] !== val) { r[k] = val; n++; } }
        if (mat) {
          const g = (sx) => ['sp', 'sg'].reduce((s, sc) => s + n0(r[`s_eff_${sc}_${sx}`]), 0);
          if (!n0(r.totalG) && !n0(r.totalF)) { r.totalG = g('G'); r.totalF = g('F'); r.total = r.totalG + r.totalF; }
        } else {
          const g = (sx) => CL.reduce((s, c) => s + n0(r[`c_${c.toLowerCase()}_${sx}`]), 0);
          if (!n0(r.totalG) && !n0(r.totalF)) { r.totalG = g('G'); r.totalF = g('F'); r.total = r.totalG + r.totalF; }
        }
        if (n || neuf) bilan.effectifs++;
      }
      /* ---- locaux (si l'école n'en a encore aucun) ---- */
      if (!data.infrastructures.some(y => y.ecoleId == e.id)) {
        let k = 0;
        for (const [lib, type] of [['salles', 'Salle de classe'], ['bureau', 'Bureau']]) {
          for (const [suf, murs, etat, toit] of [['def', 'En dur', 'Bon', 'Tôles'], ['prov', 'Semi-dur/banco', 'Acceptable', ''], ['sans', 'Sans mur', 'Mauvais', 'Sans toit']]) {
            for (let j = 0; j < n0(v[`infra.${lib}.${suf}`]); j++) { data.infrastructures.push({ id: ctx.uid(), ecoleId: e.id, typeLocal: type, natureMurs: murs, etat, natureToit: toit, source: 'rapport-rentree-2026' }); k++; }
          }
        }
        if (k) bilan.locaux++;
      }
      /* ---- mobilier, manuels, équipements (si l'école n'en a encore aucun) ---- */
      if (!data.mobilier.some(y => y.ecoleId == e.id)) {
        const L = []; const add = (categorie, designation, quantite, classe) => { if (n0(quantite)) L.push({ id: ctx.uid(), ecoleId: e.id, categorie, designation, quantite: n0(quantite), etat: 'Bon', classe: classe || '', source: 'rapport-rentree-2026' }); };
        if (!mat) {
          for (const [k, lib, cat] of [['table_chaise', 'Table + chaise', 'Mobilier élèves'], ['tb2', 'Table-banc à 2 places', 'Mobilier élèves'], ['tb3', 'Table-banc à 3 places et plus', 'Mobilier élèves'], ['bureau', 'Bureau du maître + chaise', 'Mobilier enseignant']])
            for (const c of CL) add(cat, lib, v[`mob.${k}.${c}`], c);
          for (const [k, lib] of [['fr', 'Manuel de français'], ['math', 'Manuel de maths']]) for (const c of CL) add('Manuel scolaire', lib, v[`man.${k}.${c}`], c);
        } else {
          for (const [k, lib, cat] of [['bur_ens', 'Bureaux enseignants', 'Mobilier enseignant'], ['ch_ens', 'Chaises enseignants', 'Mobilier enseignant'], ['armoires', 'Armoires et placards', 'Mobilier enseignant'],
            ['tables_jeux', 'Tables de jeux', 'Mobilier élèves'], ['tablettes', 'Tablettes', 'Mobilier élèves'], ['ch_enf', 'Chaises pour enfants', 'Mobilier élèves'], ['tables_enf', 'Tables pour enfants', 'Mobilier élèves'], ['nattes', 'Nattes', 'Mobilier élèves']])
            add(cat, lib, v[`mob.nb.${k}`], 'Toutes');
          for (const [k, lib] of [['paeapem', 'Programmes PAEAPEM'], ['guides', 'Guides pédagogiques'], ['recueils', 'Recueils de jeux']]) add('Ouvrage pédagogique', lib, v[`matped.nb.${k}`], 'Toutes');
          for (const [k, lib] of [['tourniquet', 'Tourniquet'], ['cage', 'Cage à écureuil'], ['escalier', 'Escalier de géant'], ['toboggan', 'Toboggan'], ['bac', 'Bac à sable'], ['balancoire', 'Balançoire'], ['corde', 'Corde à grimper'], ['tunnel', 'Tunnel'], ['poutre', 'Poutre d’équilibre'], ['filet', 'Ensemble filet échelle']]) add('Équipement didactique', lib, v[`ext.nb.${k}`], 'Toutes');
          for (const [k, lib] of [['peinture', 'Piste de peinture'], ['encastrement', 'Encastrement'], ['puzzle', 'Puzzle'], ['graphisme', 'Matériel de graphisme et de dessin'], ['chevalet', 'Tableau sur chevalet'], ['muraux', 'Tableaux muraux'], ['presentoir', 'Présentoir'], ['bricolage', 'Matériel de bricolage']]) add('Équipement didactique', lib, v[`int.nb.${k}`], 'Toutes');
        }
        if (L.length) { L.forEach(m => data.mobilier.push(m)); bilan.mobilier++; }
      }
      /* ---- rapport de rentrée (si l'école n'en a pas pour l'année) ---- */
      if (!data.rapports.some(y => y.ecoleId == e.id && y.anneeScolaire === annee)) {
        const r = data.effectifs.find(y => y.ecoleId == e.id && (!y.annee || y.annee === annee));
        const tot = r ? (n0(r.total) || n0(r.totalG) + n0(r.totalF)) : 0;
        if (tot) {
          const ens = (data.personnel || []).filter(p => p.ecoleId == e.id && p.categorie === 'Enseignant' && !/MUTE|DECEDE|RETRAITE|DETACHE/.test(p.situation || '')).length;
          data.rapports.push({ id: ctx.uid(), ecoleId: e.id, anneeScolaire: annee, date: '', auteur: e.directeur || '', effectifDebut: tot, nbEnseignants: ens, situation: '', difficultes: '', suggestions: '', source: 'rapport-rentree-2026' });
          bilan.rapports++;
        }
      }
      /* ---- identité de l'école (cases vides) ---- */
      let ch = false; const maj = (k, val) => { if (!vide(val) && vide(e[k])) { e[k] = val; ch = true; } };
      maj('annee_creation', v.annee_creation); maj('telephone', v.telephone || v.contact_directeur); maj('email', v.email); maj('fondateur', v.fondateur);
      if (!mat) { maj('classes_autorisees', v.classes_autorisees ? n0(v.classes_autorisees) : ''); maj('classes_existantes', v.salles_existantes ? n0(v.salles_existantes) : ''); }
      if (ch) bilan.identite++;
    });
    if (!reg) { reg = { id: cle }; data.reglages.push(reg); }
    reg.valeur = marque; reg.rapport = { date: new Date().toISOString(), ...bilan };
    ctx.saveData();
    return bilan;
  }
  global.FichesRentree = { installer, cleEcole };
})(window);
