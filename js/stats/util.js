/* Adaptateur CS Pobè : les fonctions utilitaires attendues par le module de statistiques (même code que memp-cp). */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'disabled' || k === 'checked' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const A = () => window.AppBridge;
export const uid = () => A().uid();
export const nowISO = () => new Date().toISOString();
export const currentSchoolYear = () => A().anneeActive();
export const readAsBuffer = (f) => f.arrayBuffer();
export function toast(msg, kind, ms) {
  const t = h('div', { class: 'xtoast on ' + (kind || ''), style: { position: 'fixed', bottom: '16px', left: '50%', transform: 'translateX(-50%)', background: kind === 'warn' ? '#b45309' : '#006633', color: '#fff', padding: '10px 16px', borderRadius: '8px', zIndex: 99999, maxWidth: '90vw', fontSize: '14px' } }, msg);
  document.body.append(t); setTimeout(() => t.remove(), ms || 4500);
}
export const confirmBox = async (msg) => confirm(msg);
