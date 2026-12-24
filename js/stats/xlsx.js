/* Adaptateur CS Pobè : lecture de classeurs (toutes les feuilles) et écriture (XlsxEcrire) pour le module de statistiques. */
const colIndex = (ref) => { const l = String(ref || '').replace(/[0-9]/g, ''); let n = 0; for (const c of l) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; };
export async function readXlsx(buffer) {
  const { fichiers } = await window.ModeleXlsx.lire(buffer), td = new TextDecoder();
  const parse = (p) => (fichiers[p] ? new DOMParser().parseFromString(td.decode(fichiers[p]), 'application/xml') : null);
  const wb = parse('xl/workbook.xml'); if (!wb) throw new Error('Fichier Excel invalide');
  const rels = parse('xl/_rels/workbook.xml.rels'), relMap = {};
  rels && [...rels.getElementsByTagName('Relationship')].forEach(r => { relMap[r.getAttribute('Id')] = r.getAttribute('Target'); });
  const ss = [], sx = parse('xl/sharedStrings.xml');
  if (sx) [...sx.getElementsByTagName('si')].forEach(si => { ss.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')); });
  const out = [];
  for (const s of [...wb.getElementsByTagName('sheet')]) {
    const rid = s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || s.getAttribute('r:id');
    let target = (relMap[rid] || '').replace(/^\//, ''); if (!target.startsWith('xl/')) target = 'xl/' + target;
    const doc = parse(target); if (!doc) continue;
    const rows = [];
    [...doc.getElementsByTagName('row')].forEach(row => {
      const ri = parseInt(row.getAttribute('r'), 10) - 1, arr = [];
      [...row.getElementsByTagName('c')].forEach(c => {
        const ci = colIndex(c.getAttribute('r')), t = c.getAttribute('t'); let val = '';
        if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        else { const v = c.getElementsByTagName('v')[0]; if (v) val = t === 's' ? (ss[+v.textContent] ?? '') : v.textContent; }
        arr[ci] = val;
      });
      rows[ri] = arr;
    });
    for (let i = 0; i < rows.length; i++) rows[i] = rows[i] ? Array.from(rows[i], v => v ?? '') : [];
    out.push({ name: s.getAttribute('name'), rows });
  }
  return out;
}
export async function htmlVersXlsx(html, nomFeuille = 'Tableau') { return window.XlsxEcrire.depuisHtmlBlob(html, nomFeuille); }
/** classeur multi-feuilles minimal (conversion PDF -> Excel) */
export class XlsxBook {
  constructor() { this.sheets = []; }
  sheet(name) { const f = { name, rows: [], set(r, c, v) { (this.rows[r] = this.rows[r] || [])[c] = v; return this; }, width() { return this; } }; this.sheets.push(f); return f; }
  async toBlob() { return window.XlsxEcrire.classeur(this.sheets.map(s => ({ nom: s.name, entete: 0, lignes: Array.from(s.rows, r => Array.from(r || [], v => v ?? '')) }))); }
}
