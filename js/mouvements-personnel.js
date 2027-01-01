/* République du Bénin — MEMP — CS Pobè
   Mouvements du personnel : déplacer un agent d'une école à une autre, retirer un agent (mutation hors circonscription, décès, retraite, détachement)
   ou ajouter un nouvel arrivant. Chaque mouvement est inscrit au journal ; l'agent retiré n'est pas effacé, il quitte les listes et les fiches
   (situation de carrière) et peut être remis en poste. Conception : Maître Aimé FACHOLA */
(function (global) {
  'use strict';
  const App = () => global.AppBridge, esc = (v) => App().echapper(v);
  const MOTIFS = [['MUTE', 'Muté hors circonscription'], ['DECEDE', 'Décédé'], ['RETRAITE', 'Admis à la retraite'], ['DETACHE', 'Détaché ou en disponibilité']];
  const STATUTS = ['FE', 'ACDPE', 'ACDPCTD', 'AME', 'APE', 'ACE', 'Stagiaire', 'PRIVE'];
  const COURS = ['', 'CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2', 'CI, CP', 'CE1, CE2', 'CM1, CM2', 'Petits', 'Grands', 'Petits, Grands'];
  let onglet = 'deplacer', filtre = '';
  const aujourdhui = () => new Date().toISOString().slice(0, 10);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const ecoles = () => (App().data.ecoles || []).slice().sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
  const actif = (p) => (global.Carriere ? global.Carriere.estActif(p) : true);
  const agents = (ecoleId) => (App().data.personnel || []).filter(p => String(p.ecoleId) === String(ecoleId) && actif(p) && (p.categorie || 'Enseignant') === 'Enseignant')
    .sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
  function journal() {
    const d = App().data; d.reglages = d.reglages || [];
    let r = d.reglages.find(x => x.id === 'journalMouvements'); if (!r) { r = { id: 'journalMouvements', valeur: [] }; d.reglages.push(r); }
    if (!Array.isArray(r.valeur)) r.valeur = []; return r.valeur;
  }
  function noter(type, agent, de, vers, date, ref, obs) {
    journal().push({ id: App().uid(), date: date || aujourdhui(), saisi: new Date().toISOString(), type, agent, de: de || '', vers: vers || '', reference: ref || '', observation: obs || '' });
  }
  const optEcoles = (sel) => '<option value="">— Choisir une école —</option>' + ecoles().map(e => '<option value="' + esc(e.id) + '"' + (String(e.id) === String(sel) ? ' selected' : '') + '>' + esc(e.nom) + '</option>').join('');
  const optAgents = (ecoleId) => '<option value="">— Choisir l’agent —</option>' + agents(ecoleId).map(p => '<option value="' + esc(p.id) + '">' + esc(p.nom + (p.fonction ? ' (' + p.fonction + ')' : '')) + '</option>').join('');
  const v = (id) => ((document.getElementById(id) || {}).value || '').trim();
  const champ = (label, html) => '<div class="form-group"><label>' + label + '</label>' + html + '</div>';

  function formulaire() {
    if (onglet === 'deplacer') {
      return '<h3>Déplacer un agent à l’intérieur de la circonscription</h3><div class="form-grid">'
        + champ('École actuelle', '<select id="mvDe" onchange="Mouvements.majAgents()">' + optEcoles(filtre) + '</select>')
        + champ('Agent', '<select id="mvAgent">' + optAgents(filtre) + '</select>')
        + champ('École d’accueil', '<select id="mvVers">' + optEcoles('') + '</select>')
        + champ('Cours tenu dans l’école d’accueil', '<select id="mvCours">' + COURS.map(c => '<option>' + c + '</option>').join('') + '</select>')
        + champ('Date d’effet', '<input type="date" id="mvDate" value="' + aujourdhui() + '">')
        + champ('Référence de l’acte', '<input id="mvRef">') + '</div>'
        + '<p class="petit muet">L’école quittée est conservée dans l’historique de l’agent.</p><button class="btn btn-primary" onclick="Mouvements.valider()">Enregistrer le déplacement</button>';
    }
    if (onglet === 'retirer') {
      return '<h3>Retirer un agent des listes</h3><div class="form-grid">'
        + champ('École', '<select id="mvDe" onchange="Mouvements.majAgents()">' + optEcoles(filtre) + '</select>')
        + champ('Agent', '<select id="mvAgent">' + optAgents(filtre) + '</select>')
        + champ('Motif', '<select id="mvMotif">' + MOTIFS.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join('') + '</select>')
        + champ('Date d’effet', '<input type="date" id="mvDate" value="' + aujourdhui() + '">')
        + champ('Référence de l’acte', '<input id="mvRef">') + champ('Observation (ex. nouvelle circonscription)', '<input id="mvObs">') + '</div>'
        + '<p class="petit muet">L’agent n’est pas effacé : il sort des listes et des fiches, et reste consultable avec « Toutes situations ».</p><button class="btn btn-danger" onclick="Mouvements.valider()">Enregistrer le retrait</button>';
    }
    if (onglet === 'ajouter') {
      return '<h3>Ajouter un nouvel agent (arrivée ou recrutement)</h3><div class="form-grid">'
        + champ('Nom et prénoms *', '<input id="mvNom">') + champ('Sexe *', '<select id="mvSexe"><option value="">—</option><option value="M">Masculin</option><option value="F">Féminin</option></select>')
        + champ('Matricule', '<input id="mvMat">') + champ('Statut', '<select id="mvStatut">' + STATUTS.map(s => '<option>' + s + '</option>').join('') + '</select>')
        + champ('Fonction', '<select id="mvFonction"><option>Adjoint</option><option>Directeur</option></select>')
        + champ('École d’affectation *', '<select id="mvVers">' + optEcoles('') + '</select>')
        + champ('Cours tenu', '<select id="mvCours">' + COURS.map(c => '<option>' + c + '</option>').join('') + '</select>')
        + champ('Diplôme académique', '<input id="mvDa">') + champ('Diplôme professionnel', '<input id="mvDp">') + champ('Grade', '<input id="mvGrade">')
        + champ('Provenance', '<select id="mvProv"><option>Autre circonscription</option><option>Nouveau recrutement</option><option>Retour de détachement</option><option>Autre</option></select>')
        + champ('Date de prise de service', '<input type="date" id="mvDate" value="' + aujourdhui() + '">')
        + champ('Référence de l’acte', '<input id="mvRef">') + '</div><button class="btn btn-primary" onclick="Mouvements.valider()">Ajouter l’agent</button>';
    }
    const L = journal().slice().sort((a, b) => String(b.saisi).localeCompare(String(a.saisi)));
    return '<h3>Journal des mouvements</h3>' + (L.length ? '<div class="table-container"><table><thead><tr><th>Date</th><th>Mouvement</th><th>Agent</th><th>De</th><th>Vers / motif</th><th>Référence</th></tr></thead><tbody>'
      + L.map(m => '<tr><td>' + esc(App().formatDate ? App().formatDate(m.date) : m.date) + '</td><td>' + esc(m.type) + '</td><td>' + esc(m.agent) + '</td><td>' + esc(m.de) + '</td><td>' + esc(m.vers) + '</td><td>' + esc(m.reference) + (m.observation ? ' — ' + esc(m.observation) : '') + '</td></tr>').join('')
      + '</tbody></table></div>' : '<p class="muet">Aucun mouvement enregistré.</p>');
  }
  function rendu() {
    const el = document.getElementById('mouvements'); if (!el) return;
    const T = [['deplacer', 'Déplacer'], ['retirer', 'Retirer'], ['ajouter', 'Ajouter'], ['journal', 'Journal']];
    el.innerHTML = '<div class="page-title"><span>Mouvements du personnel</span></div><div class="tabs">'
      + T.map(t => '<div class="tab' + (t[0] === onglet ? ' active' : '') + '" onclick="Mouvements.onglet(\'' + t[0] + '\')">' + t[1] + '</div>').join('') + '</div><div class="card" style="padding:14px">' + formulaire() + '</div>';
  }
  function majAgents() { filtre = v('mvDe'); const s = document.getElementById('mvAgent'); if (s) s.innerHTML = optAgents(filtre); }
  function valider() {
    const d = App().data, date = v('mvDate'), ref = v('mvRef');
    if (onglet === 'ajouter') {
      const nom = v('mvNom'), ecole = v('mvVers');
      if (!nom || !ecole || !v('mvSexe')) { alert('Renseignez le nom, le sexe et l’école d’affectation.'); return; }
      const mat = v('mvMat');
      const dbl = (d.personnel || []).find(p => (mat && String(p.matricule || '').trim() === mat) || norm(p.nom) === norm(nom));
      if (dbl && !confirm('Un agent « ' + dbl.nom + ' » existe déjà (' + App().nomEcole(dbl.ecoleId) + ', ' + (global.Carriere ? global.Carriere.situationDe(dbl).libelle : '') + ').\nAjouter quand même ?')) return;
      const p = { id: App().uid(), categorie: 'Enseignant', nom, prenoms: '', sexe: v('mvSexe'), matricule: mat, statut: v('mvStatut'), fonction: v('mvFonction'), grade: v('mvGrade'), cours: v('mvCours').split(',')[0].trim(), coursTenus: v('mvCours'),
        diplomeAca: v('mvDa'), diplomePro: v('mvDp'), ecoleId: ecole, situation: 'EN_POSTE', datePriseServiceEcole: date, provenance: v('mvProv'), referenceSituation: ref, source: 'mouvement' };
      d.personnel.push(p); noter('Arrivée', nom, v('mvProv'), App().nomEcole(ecole), date, ref, ''); App().saveData(); onglet = 'journal'; rendu(); return;
    }
    const p = (d.personnel || []).find(x => String(x.id) === v('mvAgent'));
    if (!p) { alert('Choisissez l’agent.'); return; }
    if (onglet === 'deplacer') {
      const vers = v('mvVers'); if (!vers) { alert('Choisissez l’école d’accueil.'); return; }
      if (String(vers) === String(p.ecoleId)) { alert('L’agent est déjà dans cette école.'); return; }
      const de = App().nomEcole(p.ecoleId);
      p.historique = (p.historique || []).concat([{ ecoleId: p.ecoleId, ecoleNom: de, jusquau: date, reference: ref }]);
      p.ecoleId = vers; p.datePriseServiceEcole = date || p.datePriseServiceEcole; p.situation = 'EN_POSTE';
      if (v('mvCours')) { p.cours = v('mvCours').split(',')[0].trim(); p.coursTenus = v('mvCours'); }
      noter('Déplacement', p.nom, de, App().nomEcole(vers), date, ref, '');
    } else {
      const m = v('mvMotif'), lib = (MOTIFS.find(x => x[0] === m) || [0, m])[1], de = App().nomEcole(p.ecoleId);
      p.situation = m; p.dateSituation = date; p.referenceSituation = ref; p.observationSituation = v('mvObs');
      noter('Retrait', p.nom, de, lib, date, ref, v('mvObs'));
    }
    App().saveData(); onglet = 'journal'; rendu();
  }
  global.Mouvements = { onglet(o) { onglet = o; filtre = ''; rendu(); }, majAgents, valider };
  global.Extra = global.Extra || { pages: {} }; global.Extra.pages = global.Extra.pages || {}; global.Extra.pages.mouvements = rendu;
})(window);
