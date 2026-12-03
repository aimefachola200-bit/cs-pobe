/* République du Bénin — MEMP — CS Pobè
   Liste du personnel de la circonscription (data/personnel-pobe.js, 276 agents) et nettoyage des doublons.
   Une seule fois par version de la liste :
   - chaque agent absent est ajouté à son école ; s'il existe déjà (même personne), seuls ses champs vides sont complétés ;
   - les directeurs du cahier de contrôle de la DDEMP (data/directeurs-maj.js) sont fusionnés en une seule fiche, dans leur école ;
   - dans une école du cahier, un autre « Directeur » est retiré (retraite) ou, s'il figure dans la liste du personnel, placé à son poste actuel ;
   - les doublons d'une même école sont fusionnés (la fiche la plus complète est gardée, rien n'est perdu).
   Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const VERSION = 3;
  const normNom = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/[^A-Z0-9/]+/g, ' ')
    .replace(/\b(EPP|EPM|EPV|EP|EM|ECOLE|LE|LA|LES|L|DE|DU|D|DES|ET)\b/g, ' ').replace(/\s+/g, '');
  const toks = (nom, pre) => new Set(String((nom || '') + ' ' + (pre || '')).normalize('NFKD').replace(/[̀-ͯ]/g, '').toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(x => x && x !== 'EPSE' && x !== 'EPOUSE'));
  const memePersonne = (a, b) => { const i = [...a].filter(x => b.has(x)).length; return i >= 2 && i >= 0.8 * Math.min(a.size, b.size); };
  const maternelle = (e) => /^EM/.test(e.type || '') || /^EM\b/i.test(e.nom || '');
  const vide = (v) => v === undefined || v === null || v === '';
  const estDir = (p) => /^direct/i.test(p.fonction || '');
  function installer(ctx) {
    const { data, saveData, uid } = ctx, L = global.PERSONNEL_POBE;
    if (!L || (global.Config && global.Config.estEcole && global.Config.estEcole())) return null;
    if (!(data.ecoles || []).length) return null;
    data.reglages = data.reglages || [];
    let r = data.reglages.find(x => x.id === 'personnelPobe');
    if (r && r.valeur >= VERSION) return null;
    const M = global.DIRECTEURS_MAJ || { ecoles: {}, retire: [], personnel: [] };
    const parCle = {}; data.ecoles.forEach(e => { parCle[(maternelle(e) ? 'M:' : 'P:') + normNom(e.nom)] = e; });
    const cleDe = {}; Object.keys(parCle).forEach(k => { cleDe[parCle[k].id] = k; });
    const vides = new Set((M.vide || []).map(k => parCle[k] && parCle[k].id).filter(Boolean));
    const dirCahier = {}; Object.entries(M.ecoles || {}).forEach(([k, n]) => { if (parCle[k] && n.d) dirCahier[parCle[k].id] = toks(n.d, ''); });
    const tousCahier = Object.values(dirCahier);
    const retires = (M.retire || []).map(x => toks(x.nom, x.prenoms));
    data.personnel = data.personnel || [];
    const st = { ajoutes: 0, completes: 0, fusionnes: 0, retires: 0, deplaces: 0 };
    const score = (p) => Object.values(p).filter(v => !vide(v)).length;
    const fusion = (garde, autre) => { for (const [k, v] of Object.entries(autre)) if (vide(garde[k]) && !vide(v) && k !== 'id') garde[k] = v; };

    // 1) la liste du fichier : sans les anciens directeurs, ni le directeur du cahier hors de son école
    const cand = [];
    L.forEach(a => {
      const e = a.ecole ? parCle[a.ecole] : null; if (a.ecole && !e) return;
      const t = toks(a.nom, a.prenoms);
      if (estDir(a) && e && (vides.has(e.id) || dirCahier[e.id] && !memePersonne(dirCahier[e.id], t))) return;   // ancien directeur : retiré
      if (retires.some(x => memePersonne(x, t))) return;
      const dirAilleurs = tousCahier.some(d => memePersonne(d, t)) && !(e && dirCahier[e.id] && memePersonne(dirCahier[e.id], t));
      cand.push({ a, e, t, dirAilleurs });
    });
    // 2) ajout ou complément
    cand.forEach(({ a, e, t, dirAilleurs }) => {
      if (dirAilleurs) return;                                     // son poste de directeur vient du cahier (directeurs-maj)
      const ici = data.personnel.filter(x => memePersonne(t, toks(x.nom, x.prenoms)));
      const base = ici.find(x => e && x.ecoleId === e.id) || (e ? null : ici[0]);
      const champs = { sexe: a.sexe, corps: a.corps, statut: a.statut, grade: a.grade, matricule: a.matricule, telephone: a.telephone, dateNaissance: a.dateNaissance, lieuNaiss: a.lieuNaiss, datePriseServiceFP: a.datePriseServiceFP, datePriseServiceEcole: a.datePriseServiceEcole, datePriseServiceDept: a.datePriseServiceDept, indice: a.indice };
      if (base) {
        Object.entries(champs).forEach(([k, v]) => { if (!vide(v) && vide(base[k])) { base[k] = v; } });
        if (vide(base.fonction) && a.fonction) base.fonction = a.fonction;
        st.completes++;
      } else if (e && a.ancienne && parCle[a.ancienne] && ici.some(x => x.ecoleId === parCle[a.ancienne].id)) {
        // agent muté (fichier 2026) : sa fiche passe de l'ancienne école à la nouvelle, sans doublon
        const x = ici.find(y => y.ecoleId === parCle[a.ancienne].id); Object.entries(champs).forEach(([k, v]) => { if (!vide(v) && vide(x[k])) x[k] = v; });
        x.ecoleId = e.id; if (a.fonction) x.fonction = a.fonction; st.deplaces++;
      } else if (ici.length && e && ici.some(x => !x.ecoleId || estDir(x) && dirCahier[x.ecoleId] && !memePersonne(dirCahier[x.ecoleId], t))) {
        // ancien directeur d'une autre école, ou agent sans école : placé à son poste actuel
        const x = ici[0]; Object.entries(champs).forEach(([k, v]) => { if (!vide(v) && vide(x[k])) x[k] = v; });
        x.ecoleId = e.id; x.fonction = a.fonction || x.fonction; st.deplaces++;
      } else if (!ici.length) {
        const o = Object.assign({ id: uid(), categorie: 'Enseignant', nom: (a.nom + ' ' + (a.prenoms || '')).trim(), prenoms: '', fonction: a.fonction || '' }, champs);
        if (e) o.ecoleId = e.id; else if (a.service) o.service = a.service;
        data.personnel.push(o); st.ajoutes++;
      }
    });
    // 3) anciens directeurs restés dans une école du cahier : retirés (ou déplacés plus haut)
    data.personnel = data.personnel.filter(p => {
      if (!estDir(p) || !dirCahier[p.ecoleId]) return true;
      if (memePersonne(dirCahier[p.ecoleId], toks(p.nom, p.prenoms))) return true;
      st.retires++; return false;
    });
    // 4) un directeur du cahier = une seule fiche, dans son école
    Object.entries(dirCahier).forEach(([eid, t]) => {
      const mm = data.personnel.filter(p => memePersonne(t, toks(p.nom, p.prenoms)));
      if (mm.length < 2) return;
      const garde = mm.filter(p => p.ecoleId === eid).sort((x, y) => score(y) - score(x))[0] || mm.sort((x, y) => score(y) - score(x))[0];
      const sup = new Set();
      mm.forEach(p => { if (p !== garde) { fusion(garde, p); sup.add(p); } });
      data.personnel = data.personnel.filter(p => !sup.has(p)); st.fusionnes += sup.size;
    });
    // 5) doublons dans une même école (ou un même service)
    const vus = {}, sup = new Set();
    data.personnel.slice().sort((x, y) => score(y) - score(x)).forEach(p => {
      const k = p.ecoleId || ('s:' + (p.service || '')), t = toks(p.nom, p.prenoms), l = vus[k] || (vus[k] = []);
      const d = l.find(x => memePersonne(x.t, t));
      if (d) { fusion(d.p, p); sup.add(p); } else l.push({ p, t });
    });
    if (sup.size) { data.personnel = data.personnel.filter(p => !sup.has(p)); st.fusionnes += sup.size; }
    // 6) « nom et prénoms » dans une seule case (comme la fiche de l'application) : le nom seul ne s'affiche plus
    data.personnel.forEach(p => { if (!vide(p.prenoms)) { const pre = String(p.prenoms).trim(); if (pre && String(p.nom || '').toUpperCase().indexOf(pre.toUpperCase()) < 0) p.nom = (String(p.nom || '') + ' ' + pre).trim(); p.prenoms = ''; } });
    if (!r) { r = { id: 'personnelPobe' }; data.reglages.push(r); }
    r.valeur = VERSION; saveData();
    return st;
  }
  global.PersonnelPobe = { installer };
})(window);
