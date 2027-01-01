/* République du Bénin — MEMP — CS Pobè : Statistiques de la circonscription (apprenants, personnel, classes et sections, zones, public / privé, CEP 2027 et 2028).
   Même module que memp-cp (dossier js/stats/), branché sur les données de cette application par de petits adaptateurs.
   Conception : Maître Aimé FACHOLA — Tél. +229 01 96 51 03 33 */
(function (global) {
  'use strict';
  const CSS = '#statsCs .card{background:#fff;border:1px solid #d9e2dc;border-radius:10px;padding:12px;margin:10px 0}'
    + '#statsCs .cards{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#statsCs .stat{background:#eef6f1;border:1px solid #cfe3d6;border-radius:8px;padding:8px 12px;min-width:130px}'
    + '#statsCs .stat b{display:block;font-size:20px;color:#006633}#statsCs .stat span{font-size:11px;color:#444}#statsCs .sub{color:#555;font-size:12px;margin:4px 0}'
    + '#statsCs .btn{border:1px solid #006633;background:#fff;color:#006633;border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12px}#statsCs .btn.primary{background:#006633;color:#fff}'
    + '#statsCs .tbl-tools{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}#statsCs select,#statsCs input{font-size:12px;padding:4px}'
    + '#statsCs table.eff{border-collapse:collapse;width:100%}#statsCs table.eff th{background:#006633;color:#fff;padding:4px;font-size:11px}#statsCs table.eff td{border:1px solid #bbb;padding:3px 5px;text-align:center}';
  async function page() {
    const el = document.getElementById('statsCs'); if (!el) return;
    if (!document.getElementById('statsCsCss')) { const s = document.createElement('style'); s.id = 'statsCsCss'; s.textContent = CSS; document.head.append(s); }
    el.innerHTML = '<div class="page-header"><h2>Statistiques de la circonscription</h2></div>';
    const zone = document.createElement('div'); el.append(zone);
    try {
      const M = await import('./stats/views-stats.js');
      await M.render('statscs', { user: { role: 'CCS', username: 'cs', codeCs: 'CSPOBE', nomCs: 'POBE' }, el: zone, title: (t, s) => { const h2 = el.querySelector('h2'); if (h2) h2.textContent = t; }, status: () => {}, go: () => {} });
    } catch (e) { console.error(e); zone.innerHTML = '<p style="color:#c00">Les statistiques n’ont pas pu être chargées : ' + String(e.message || e).replace(/</g, '&lt;') + '</p>'; }
  }
  global.Extra = global.Extra || { pages: {} };
  global.Extra.pages.statsCs = page;
})(window);
