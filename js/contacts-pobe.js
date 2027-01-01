/* République du Bénin — MEMP — CS Pobè
   Contacts : numéros des directeurs (data/contacts-pobe.js, liste des directeurs 2026-2027) et téléphones des agents (fichier du personnel 2026),
   posés une seule fois dans les cases VIDES. Un numéro saisi à la main n'est jamais remplacé.
   Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const VERSION = 1;
  const normNom = (t) => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/[^A-Z0-9/]+/g, ' ')
    .replace(/\b(EPP|EPM|EPV|EP|EM|ECOLE|LE|LA|LES|L|DE|DU|D|DES|ET)\b/g, ' ').replace(/\s+/g, '');
  const cleP = (p) => [...new Set(String((p.nom || '') + ' ' + (p.prenoms || '')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(x => x && x !== 'EPSE'))].sort().join(' ');
  const maternelle = (e) => /^EM/.test(e.type || '') || /^EM\b/i.test(e.nom || '');
  function installer(ctx) {
    const { data, saveData } = ctx;
    if (!global.CONTACTS_POBE || (global.Config && global.Config.estEcole && global.Config.estEcole())) return { ecoles: 0, agents: 0 };
    data.reglages = data.reglages || [];
    let r = data.reglages.find(x => x.id === 'contactsPobe');
    if (r && r.valeur >= VERSION) return { ecoles: 0, agents: 0 };
    let ne = 0, np = 0;
    (data.ecoles || []).forEach(e => {
      if (e.contact_directeur) return;
      const c = global.CONTACTS_POBE[(maternelle(e) ? 'M:' : 'P:') + normNom(e.nom)];
      if (c) { e.contact_directeur = c; ne++; }
    });
    const T = global.TELEPHONES_AGENTS_POBE || {};
    (data.personnel || []).forEach(p => {
      if (p.telephone) return;
      const t = T[cleP(p)];
      if (t) { p.telephone = t; np++; }
    });
    if (!r) { r = { id: 'contactsPobe' }; data.reglages.push(r); }
    r.valeur = VERSION;
    saveData();
    return { ecoles: ne, agents: np };
  }
  global.ContactsPobe = { installer, normNom, cleP };
})(window);
