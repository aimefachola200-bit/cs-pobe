/* République du Bénin — MEMP — CS Pobè
   Directeurs remplacés (liste officielle des directeurs 2026-2027 de la CS) : data/directeurs-maj.js. Une seule fois par version de la liste :
   - dans chaque école citée, le directeur et son numéro REMPLACENT ceux de la fiche (retraites, mutations) ;
   - dans le personnel, les anciens directeurs sont retirés et les nouveaux ajoutés ou, s'ils y figurent déjà (adjoint, autre école), mis à jour : aucun doublon ;
   - les autres champs saisis (matricule, dates, notes…) sont gardés.
   Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const VERSION = 2;
  const normNom = (t) => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/[^A-Z0-9/]+/g, ' ')
    .replace(/\b(EPP|EPM|EPV|EP|EM|ECOLE|LE|LA|LES|L|DE|DU|D|DES|ET)\b/g, ' ').replace(/\s+/g, '');
  const toks = (nom, pre) => new Set(String((nom || '') + ' ' + (pre || '')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(x => x && x !== 'EPSE' && x !== 'EPOUSE'));
  const memePersonne = (a, b) => { const i = [...a].filter(x => b.has(x)).length; return i >= 2 && i >= 0.8 * Math.min(a.size, b.size); };
  const maternelle = (e) => /^EM/.test(e.type || '') || /^EM\b/i.test(e.nom || '');
  function installer(ctx) {
    const { data, saveData, uid } = ctx, M = global.DIRECTEURS_MAJ;
    if (!M || (global.Config && global.Config.estEcole && global.Config.estEcole())) return null;
    if (!(data.ecoles || []).length) return null;   // les écoles de départ s'installent d'abord
    data.reglages = data.reglages || [];
    let r = data.reglages.find(x => x.id === 'directeursMaj');
    if (r && r.valeur >= VERSION) return null;
    const parCle = {}; data.ecoles.forEach(e => { parCle[(maternelle(e) ? 'M:' : 'P:') + normNom(e.nom)] = e; });
    let ne = 0, nr = 0, na = 0, nm = 0;
    Object.entries(M.ecoles).forEach(([k, n]) => { const e = parCle[k]; if (!e) return; e.directeur = n.d; e.contact_directeur = n.c; ne++; });
    const couvertes = new Set(Object.keys(M.ecoles).map(k => parCle[k] && parCle[k].id).filter(Boolean));
    data.personnel = data.personnel || [];
    const ecoleDe = (k) => parCle[k];
    // 1) anciens directeurs retirés (seulement ceux qui sont encore « Directeur »)
    const aRetirer = M.retire.map(x => toks(x.nom, x.prenoms));
    const nouveaux = M.personnel.map(p => ({ p, t: toks(p.nom, p.prenoms) }));
    data.personnel = data.personnel.filter(p => {
      if (!/^direct/i.test(p.fonction || '')) return true;
      const t = toks(p.nom, p.prenoms);
      if (nouveaux.some(n => memePersonne(n.t, t))) return true;   // il reste directeur (peut-être ailleurs) : mis à jour plus bas
      if (aRetirer.some(a => memePersonne(a, t))) { nr++; return false; }
      if (couvertes.has(p.ecoleId)) { nr++; return false; }       // école de la liste : seul le directeur de la liste reste
      return true;
    });
    // 2) nouveaux directeurs : ajoutés ou mis à jour (une seule fiche par personne)
    nouveaux.forEach(({ p, t }) => {
      const e = ecoleDe(p.ecole); if (!e) return;
      const dej = data.personnel.filter(x => memePersonne(t, toks(x.nom, x.prenoms)));
      const base = dej[0];
      const champs = { fonction: p.fonction, ecoleId: e.id, sexe: p.sexe, corps: p.corps, statut: p.statut, grade: p.grade };
      if (base) {
        Object.entries(champs).forEach(([k, v]) => { if (v) base[k] = v; });
        base.nom = (p.nom + ' ' + (p.prenoms || '')).trim(); base.prenoms = '';   // « nom et prénoms » dans une seule case, comme la fiche de l'application
        if (p.telephone) base.telephone = p.telephone;
        // doublons de la même personne : on ne garde que la première fiche
        if (dej.length > 1) { const sup = new Set(dej.slice(1)); data.personnel = data.personnel.filter(x => !sup.has(x)); nr += sup.size; }
        nm++;
      } else {
        data.personnel.push(Object.assign({ id: uid(), nom: (p.nom + ' ' + (p.prenoms || '')).trim(), prenoms: '', categorie: 'Enseignant', telephone: p.telephone || '' }, champs)); na++;
      }
    });
    if (!r) { r = { id: 'directeursMaj' }; data.reglages.push(r); }
    r.valeur = VERSION;
    saveData();
    return { ecoles: ne, retires: nr, ajoutes: na, misAJour: nm };
  }
  global.DirecteursMaj = { installer };
})(window);
