/* Adaptateur CS Pobè : le magasin « dosp » du module de statistiques est la collection data.statsCs de l'application. */
const A = () => window.AppBridge;
const liste = () => { const d = A().data; d.statsCs = d.statsCs || []; return d.statsCs; };
export const db = {
  all: async (s) => (s === 'dosp' ? liste().slice() : []),
  get: async (s, id) => (s === 'dosp' ? liste().find(r => r.id === id) : undefined),
  put: async (s, o) => { if (s !== 'dosp') return; const l = liste(), i = l.findIndex(r => r.id === o.id); if (i >= 0) l[i] = o; else l.push(o); A().saveData(); },
  del: async (s, id) => { if (s !== 'dosp') return; const d = A().data; d.statsCs = liste().filter(r => r.id !== id); A().saveData(); },
};
