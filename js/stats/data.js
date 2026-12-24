/* Adaptateur CS Pobè : « écoles de la CS » telles que le module de statistiques les attend (zone, secteur, cycle). */
export async function scoped(store) {
  if (store !== 'schools') return [];
  return (window.AppBridge.data.ecoles || []).map(e => {
    const n = String(e.zone_ped || '').replace(/\D/g, '');
    return { id: e.id, nom: e.nom, nomCs: 'POBE', codeCs: 'CSPOBE', numZone: n, codeZone: n ? 'CSPOBE-ZP0' + n : '', secteur: /PRIV/.test(e.type || '') ? 'Privé' : 'Public', cycle: /^EM/.test(e.type || '') ? 'Maternelle' : 'Primaire', up: e.unite_ped || '' };
  });
}
export async function addLog() {}
