/* Règles du jeu, écrans et sauvegarde. */
const CLE = 'ilot-v1', $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lundi = j => plus(j, 1 - (dateDe(j).getDay() || 7)); // la semaine va du lundi au dimanche inclus
const jourDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dateDe = j => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const plus = (j, n) => { const d = dateDe(j); d.setDate(d.getDate() + n); return jourDe(d); };
const nb = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- réglages du jeu, faciles à ajuster ---------- */
const JEU = {
  santeDepart: 80, repas: 10, objectif: 10,      // santé gagnée : repas atteint, puis objectif atteint
  jourVide: 25, jourMaigre: 10,                  // santé perdue : aucune action, ou moins que le repas
  reveil: 20,                                    // santé à retrouver pour sortir du sommeil
  hausse: 1.6, kiloMax: 1,                       // prix par niveau ; baisse de poids comptée au maximum par pesée
};
const SEUILS = [0, 1, 300, 1000, 2500, 5000, 10000], STADES = ['Œuf', 'Bébé', 'Enfant', 'Jeune', 'Adulte', 'Sage', 'Légende'];
const seuil = n => n < 7 ? SEUILS[n] : 10000 + (n - 6) * 5000;
const nomStade = n => n < 7 ? STADES[n] : `Légende ${n - 5}`;
const QUAL = {
  force: ['Force', 'Un bandeau à partir de 10'], esprit: ['Intelligence', 'Des lunettes à partir de 10'],
  vitalite: ['Vitalité', 'Amortit la santé perdue les jours vides'], agilite: ['Agilité', 'Un foulard à partir de 10'], joie: ['Joie', 'Une fleur à partir de 10'],
};
const svg = (p, t = 24) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  ile: '<path d="M3 18c3-3 6-4 9-4s6 1 9 4M3 21.500h18M12 14c0-4 .5-6 2-8M14 6c-3-2-6-1-7 1M14 6c3-2 6 0 6 3M14 6c0-2-1-3-3-3.500"/>',
  actions: '<circle cx="12" cy="12" r="9"/><path d="m8 12.500 2.800 2.800L16 9.500"/>', boutique: '<path d="M5 8h14l1 12H4L5 8ZM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>',
  suivi: '<path d="M3 20h18M4 15l5-5 4 3 7-8"/>', plus: '<path d="M12 5v14M5 12h14"/>', moins: '<path d="M6 12h12"/>', ok: '<path d="m5.500 12.500 4.200 4.200L18.500 8"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  points: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', regl: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  feu: '<path fill="currentColor" d="M12.500 2.500c.6 3.500-1.500 4.800-3 6.900C8.300 11 6 12.600 6 15.600A6 6 0 0 0 12 21.500a6 6 0 0 0 6-6c0-3.200-1.700-4.700-2.500-6.300-.6 1-.9 1.600-1.900 2.200.5-3.200.3-6.200-1.100-8.900Z"/>', avant: '<path d="m14.500 5-7 7 7 7"/>', apres: '<path d="m9.500 5 7 7-7 7"/>',
  coeur: '<path fill="currentColor" d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20Z"/>',
  sport: '<path d="M7 7v10M4 9.500v5M17 7v10M20 9.500v5M7 12h10"/>', repas: '<path d="M12 8c-3-2-7-1-7 4 0 4 3 8 5 8 1 0 1-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8 0-5-4-6-7-4ZM12 8c0-2 1-4 3-4.500"/>',
  maison: '<path d="M4 11.500 12 4l8 7.500M6 10v10h12V10"/>', focus: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', autre: '<path d="m12 4 2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9 12 4Z"/>',
};
const CATS = { sport: ['Sport', '--force'], repas: ['Alimentation', '--vitalite'], maison: ['Maison', '--agilite'], focus: ['Focus', '--esprit'], autre: ['Autre', '--joie'] };
const RYTHMES = { jour: 'Une fois par jour', multi: 'Plusieurs fois par jour', unique: 'Une seule fois' };

/* Feu de camp : jours d'affilée à l'objectif. Lieux : points cumulés par domaine. */
const FEUX = [[0, 'Braises'], [1, 'Étincelle'], [3, 'Petite flamme'], [7, 'Bon feu'], [14, 'Grand feu'], [30, 'Brasier'], [60, 'Feu de joie'], [100, 'Feu éternel']];
const PALIERS = [0, 50, 300, 1000, 3000], palier = n => n < 5 ? PALIERS[n] : 3000 + (n - 4) * 3000;

/* ---------- état ---------- */
const neuf = () => ({ v: 1, nom: '', points: 0, croissance: 0, sante: JEU.santeDepart, dort: false, jour: jourDe(), mini: 30, but: 100, parKilo: 100, pause: false, actions: [], journal: [], poids: [], objets: {}, vu: 0, copie: null, serie: 0, record: 0, joker: null, bilan: null });
/* Une sauvegarde peut venir de n'importe quel fichier : on ne garde que ce qu'on reconnaît. */
function propre(o) {
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.actions)) throw Error('format');
  const N = (v, d, a = 0, b = 1e9) => Number.isFinite(+v) && v !== null ? Math.min(b, Math.max(a, +v)) : d, T = (v, l = 80) => String(v ?? '').slice(0, l);
  const J = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : null, ID = v => /^[\w-]{1,40}$/.test(v) ? v : uid(), L = v => Array.isArray(v) ? v : [], n = neuf();
  const A = L(o.actions).filter(a => a && a.nom).map(a => ({ id: ID(a.id), nom: T(a.nom, 60), pts: N(a.pts, 10, 1, 999), cat: Object.hasOwn(CATS, a.cat) ? a.cat : 'autre', rythme: Object.hasOwn(RYTHMES, a.rythme) ? a.rythme : 'jour', fini: J(a.fini) }));
  const r = { ...n, nom: T(o.nom, 16), points: N(o.points, 0, -1e6), croissance: N(o.croissance, 0), sante: N(o.sante, 80, 0, 100), dort: !!o.dort, jour: J(o.jour) || n.jour,
    mini: N(o.mini, 30, 1, 9999), but: N(o.but, 100, 1, 9999), parKilo: N(o.parKilo, 100, 0, 9999), pause: !!o.pause, vu: N(o.vu, 0), copie: J(o.copie),
    actions: A, serie: Math.floor(N(o.serie, 0)), record: Math.floor(N(o.record, 0)), joker: J(o.joker), bilan: J(o.bilan),
    journal: L(o.journal).filter(l => l && J(l.d)).map(l => ({ id: ID(l.id), a: T(l.a, 40), n: T(l.n, 60), p: N(l.p, 0), d: l.d, c: Object.hasOwn(CATS, l.c) ? l.c : A.find(a => a.id === l.a)?.cat || 'autre' })),
    poids: L(o.poids).filter(p => p && J(p.d)).map(p => ({ d: p.d, kg: N(p.kg, 0, 20, 400), p: N(p.p, 0) })).sort((a, b) => a.d < b.d ? -1 : 1),
    objets: Object.fromEntries(OBJETS.filter(x => o.objets && o.objets[x.id] > 0).map(x => [x.id, Math.floor(N(o.objets[x.id], 1, 1, 999))])) };
  if (o.serie === undefined) { // partie d'avant le feu de camp : on retrouve la série dans le journal
    const t = {}; for (const l of r.journal) t[l.d] = (t[l.d] || 0) + l.p;
    for (let j = plus(r.jour, -1); t[j] >= r.but; j = plus(j, -1)) r.serie++;
  }
  r.record = Math.max(r.record, r.serie); return r;
}
let S, onglet = 'ile', filtre = 'tout', illisible = false;
try { const b = localStorage.getItem(CLE); S = b ? propre(JSON.parse(b)) : neuf(); } catch (e) { S = neuf(); illisible = !!localStorage.getItem(CLE); if (illisible) localStorage.setItem(CLE + '-abimee', localStorage.getItem(CLE)); }
function garde() { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { toast('Enregistrement impossible : la mémoire de l’appareil est pleine.'); } }

/* ---------- calculs ---------- */
const ptsJour = d => S.journal.reduce((t, l) => l.d === d ? t + l.p : t, 0);
const auj = () => ptsJour(S.jour), nourri = () => auj() >= S.mini;
const croissance = () => S.croissance + (nourri() ? auj() : 0);
const stade = (c = croissance()) => { let n = 0; while (c >= seuil(n + 1)) n++; return n; };
const sante = () => Math.min(100, S.sante + (nourri() ? JEU.repas : 0) + (auj() >= S.but ? JEU.objectif : 0));
const dort = () => S.dort && sante() < JEU.reveil;
const serie = () => S.serie + (auj() >= S.but ? 1 : 0), record = () => Math.max(S.record, serie());
const nomFeu = n => FEUX.findLast(f => n >= f[0])[1];
const ptsLieu = k => S.journal.reduce((t, l) => l.c === k ? t + l.p : t, 0);
const nivLieu = p => { let n = 0; while (p >= palier(n + 1)) n++; return n; };
const lieux = () => Object.fromEntries(Object.keys(LIEUX).map(k => [k, nivLieu(ptsLieu(k))]));
function qualites() { const q = { force: 1, esprit: 1, vitalite: 1, agilite: 1, joie: 1 }; for (const o of OBJETS) q[o.stat] += o.gain * (S.objets[o.id] || 0); return q; }
const prix = o => Math.round(o.prix * JEU.hausse ** (S.objets[o.id] || 0) / 5) * 5;
const perte = () => JEU.jourVide - Math.min(10, Math.floor((qualites().vitalite - 1) / 3));
const nom = () => S.nom || 'Ta créature';

/* Passage des jours : on règle chaque journée écoulée depuis la dernière ouverture. */
function passerJours() {
  const a = jourDe(); if (S.jour >= a) return null;
  const r = { vides: 0, maigres: 0, avant: sante(), dormait: dort(), joker: 0, perdue: 0 };
  while (S.jour < a) {
    const p = auj(), ne = stade() > 0, sv = sante(), c = croissance(), so = dort();
    if (ne && !S.pause && p < S.mini) { S.sante = Math.max(0, sv - (p ? JEU.jourMaigre : perte())); p ? r.maigres++ : r.vides++; } else S.sante = sv;
    if (p >= S.but) S.record = Math.max(S.record, ++S.serie);
    else if (S.serie && !S.pause) { if (S.joker !== lundi(S.jour)) { S.joker = lundi(S.jour); r.joker = 1; } else { r.perdue = S.serie; S.serie = 0; } }
    S.dort = so || (ne && S.sante <= 0); S.croissance = c;
    S.actions = S.actions.filter(x => !(x.rythme === 'unique' && x.fini)); S.jour = plus(S.jour, 1);
  }
  garde(); return r.vides || r.maigres || r.joker || r.perdue ? r : null;
}

/* ---------- actions ---------- */
const faites = a => S.journal.filter(l => l.a === a.id && l.d === S.jour).length;
function suivre(f) { // applique un changement et fête ce qu'il déclenche
  const n = nourri(), s = stade(), d = dort(), feu = serie(), L = lieux(); f(); garde(); dessine();
  const s2 = stade(), L2 = lieux(), neufL = Object.keys(L2).find(k => L2[k] > L[k]);
  if (s2 > s && s2 > S.vu) { S.vu = s2; garde(); setTimeout(() => evolution(s2), 900); }
  else if (d && !dort()) dire('Je me réveille. Merci !');
  else if (neufL) { Ile.vers(72); /* vue de face : les lieux regardent par là */ Ile.saute(); dire(L[neufL] ? 'Regarde, ça s’agrandit !' : 'Oh, un nouvel endroit !'); }
  else if (serie() > feu) { Ile.saute(); dire(`Le feu grandit ! Jour ${serie()}.`); }
  else if (!n && nourri()) { Ile.mange(); dire('Miam ! Je suis nourri aujourd’hui.'); }
  else Ile.saute();
  return neufL ? ` · ${LIEUX[neufL].nom} niveau ${L2[neufL]}` : serie() > feu ? ` · feu de camp, jour ${serie()}` : '';
}
function faire(id) {
  const a = S.actions.find(x => x.id === id); if (!a) return;
  if (a.rythme !== 'multi' && faites(a)) return defaire(id);
  const s = suivre(() => { S.journal.push({ id: uid(), a: a.id, n: a.nom, p: a.pts, d: S.jour, c: a.cat }); S.points += a.pts; if (a.rythme === 'unique') a.fini = S.jour; });
  toast(`+${a.pts} points${s || ` · ${a.nom}`}`, 'Annuler', () => defaire(id));
}
function defaire(id) {
  const i = S.journal.findLastIndex(l => l.a === id && l.d === S.jour); if (i < 0) return;
  S.points -= S.journal[i].p; S.journal.splice(i, 1); const a = S.actions.find(x => x.id === id); if (a) a.fini = null; garde(); dessine();
}
function acheter(id) {
  const o = OBJETS.find(x => x.id === id), p = prix(o); if (dort() || stade() < o.stade) return;
  if (S.points < p) return toast(`Il te manque ${nb(p - S.points)} points.`);
  S.points -= p; S.objets[id] = (S.objets[id] || 0) + 1; garde(); aller('ile'); majIle(id); Ile.vers(o.angle); Ile.saute();
  toast(`${o.nom} · ${QUAL[o.stat][0]} +${o.gain}`);
}
function peser(txt) {
  const kg = Math.round(parseFloat(String(txt).replace(',', '.')) * 10) / 10;
  if (!(kg >= 20 && kg <= 400)) return toast('Entre un poids en kilos, par exemple 82,4.');
  const i = S.poids.findIndex(p => p.d === S.jour); if (i >= 0) S.points -= S.poids.splice(i, 1)[0].p;
  const av = S.poids[S.poids.length - 1], b = av ? Math.round((av.kg - kg) * 10) / 10 : 0, p = b > 0 ? Math.round(Math.min(b, JEU.kiloMax) * S.parKilo) : 0;
  S.poids.push({ d: S.jour, kg, p }); S.points += p; garde(); dessine();
  toast(p ? `−${nb(b, 1)} kg · +${p} points` : 'Pesée enregistrée.');
}

/* ---------- affichage ---------- */
const piece = '<i class="piece"></i>', icone = (c, t = 19) => `<span class="icone" style="--c:var(${CATS[c][1]})">${svg(IC[c], t)}</span>`;
const jauge = (v, m, extra = '') => `<div class="jauge"><i style="width:${Math.min(100, Math.max(0, v / m * 100))}%"></i>${extra}</div>`;
function phrase() {
  const p = auj(), n = esc(nom());
  if (dort()) return `Encore ${JEU.reveil - sante()} de santé pour réveiller ${n}`;
  if (p < S.mini) return stade() ? `Encore ${S.mini - p} points pour nourrir ${n}` : `Encore ${S.mini - p} points pour faire éclore l’œuf`;
  return p < S.but ? `${n} a mangé. Encore ${S.but - p} points pour l’objectif` : 'Objectif du jour atteint';
}
const parDomaine = l => Object.keys(CATS).flatMap(k => l.filter(a => a.cat === k));
function vIle() {
  const p = auj(), s = sante(), reste = parDomaine(S.actions.filter(a => a.rythme === 'multi' || !faites(a))), m = Math.max(S.but, S.mini);
  $('#ile').innerHTML = `<div class="entete"><button class="identite verre" data-do="fiche"><b>${esc(nom())}</b><span>${nomStade(stade())}${dort() ? ' · endormi' : S.pause ? ' · en pause' : ''}</span></button>
    <button class="bourse verre n" data-do="aller" data-v="boutique" aria-label="${nb(S.points)} points, ouvrir la boutique">${piece}${nb(S.points)}</button>
    <button class="verre rond" data-do="reglages" aria-label="Réglages">${svg(IC.regl)}</button></div>
  <div class="bord verre"><div class="ligne"><h2>${phrase()}</h2><span class="n">${p}<span class="doux">/${S.but}</span></span></div>
    ${jauge(p, m, S.mini < S.but ? `<u style="left:${S.mini / m * 100}%"></u>` : '')}
    <div class="sante">${svg(IC.coeur, 18)}Santé ${jauge(s, 100)}<span class="n">${s}</span><button class="serie ${serie() ? '' : 'eteint'}" data-do="feu" aria-label="Feu de camp, série de ${serie()} jours">${svg(IC.feu, 19)}<span class="n">${serie()}</span></button></div>
    ${reste.length ? `<div class="vite">${reste.map(a => `<button class="puce" data-do="faire" data-v="${a.id}">${icone(a.cat, 18)}<span>${esc(a.nom)}</span><span class="n">+${a.pts}</span></button>`).join('')}</div>`
      : `<button class="gros pale" style="width:calc(100% - 32px);margin-top:12px" data-do="editer">${svg(IC.plus, 20)}${S.actions.length ? 'Ajouter une action' : 'Créer ma première action'}</button>`}</div>`;
}
function vActions() {
  const cats = Object.keys(CATS).filter(k => S.actions.some(a => a.cat === k)); if (!cats.includes(filtre)) filtre = 'tout';
  const rang = a => a.rythme !== 'multi' && faites(a) ? 1 : 0, l = parDomaine(S.actions).filter(a => filtre === 'tout' || a.cat === filtre), aFaire = l.filter(a => !rang(a));
  const ligne = a => { const f = faites(a), multi = a.rythme === 'multi';
    return `<div class="action ${f ? 'fait' : ''}" style="--c:var(${CATS[a.cat][1]})"><button class="faire" data-do="faire" data-v="${a.id}" ${multi ? '' : `aria-pressed="${!!f}"`}><span class="coche">${f ? (multi ? `<span class="n">${f}</span>` : svg(IC.ok, 20)) : svg(IC[a.cat], 17)}</span><span><b>${esc(a.nom)}</b><small>${RYTHMES[a.rythme]}</small></span><span class="n">+${a.pts}</span></button>
    ${multi && f ? `<button class="petit" data-do="defaire" data-v="${a.id}" aria-label="Retirer une fois ${esc(a.nom)}">${svg(IC.moins, 20)}</button>` : ''}<button class="petit" data-do="editer" data-v="${a.id}" aria-label="Modifier ${esc(a.nom)}">${svg(IC.points, 20)}</button></div>`; };
  const bloc = (t, x, c) => x.length ? `<h2 class="sous" ${c ? `style="color:var(${CATS[c][1]})"` : ''}><span>${t}</span></h2><div class="groupe">${x.map(ligne).join('')}</div>` : '';
  const puce = (k, t) => { const n = S.actions.filter(a => (k === 'tout' || a.cat === k) && !rang(a)).length; return `<button data-do="filtrer" data-v="${k}" aria-pressed="${k === filtre}" aria-label="${t}, ${n} à faire">${k === 'tout' ? '' : icone(k, 17)}${t}<span class="n">${n || svg(IC.ok, 16)}</span></button>`; };
  const filtres = cats.length > 1 ? `<div class="choix filtres" role="group" aria-label="Filtrer par domaine">${puce('tout', 'Tout')}${cats.map(k => puce(k, CATS[k][0])).join('')}</div>` : '';
  $('#actions').innerHTML = `<div class="titre"><h1>Actions</h1><button class="rond" data-do="editer" aria-label="Ajouter une action">${svg(IC.plus)}</button></div>` +
    (l.length ? `<h2 class="sous"><span>${auj()} points aujourd’hui</span><span class="doux">repas ${S.mini} · objectif ${S.but}</span></h2>${jauge(auj(), S.but)}<div style="height:14px"></div>${filtres}${filtre === 'tout' ? cats.map(k => bloc(CATS[k][0], aFaire.filter(a => a.cat === k), k)).join('') : bloc('À faire', aFaire)}${bloc('Terminé', l.filter(rang))}`
      : `<div class="vide"><h2>Ta liste est vide</h2><p class="doux">Ajoute ce que tu veux tenir ou arrêter de repousser, et choisis combien de points ça vaut.</p><button class="gros" data-do="editer">Ajouter une action</button></div>`);
}
const vign = {};
function vBoutique() {
  const st = stade(), q = qualites(), so = dort();
  $('#boutique').innerHTML = `<div class="titre"><h1>Boutique</h1><span class="bourse n">${piece}${nb(S.points)}</span></div>${so ? `<div class="bloc"><h2>${esc(nom())} dort</h2><p class="doux">La boutique rouvre à son réveil : fais remonter sa santé à ${JEU.reveil}.</p></div>` : ''}` +
    Object.entries(QUAL).map(([k, [n, d]]) => `<div class="rayon" style="--c:var(--${k})"><div class="ligne"><h2>${n}</h2><span class="n">${q[k]}</span></div><p class="doux">${d}</p><div class="objets">${OBJETS.filter(o => o.stat === k).map(o => {
      const lv = S.objets[o.id] || 0, ok = st >= o.stade && !so, p = prix(o);
      return `<div class="objet ${ok ? '' : 'ferme'}"><span data-vign="${o.id}"></span><b>${o.nom}</b><small>${lv ? `Niveau ${lv} · ` : ''}+${o.gain}</small>${st < o.stade ? `<span class="achat non">Dès ${nomStade(o.stade)}</span>` : `<button class="achat n ${S.points >= p && ok ? '' : 'non'}" data-do="acheter" data-v="${o.id}" ${so ? 'disabled' : ''} aria-label="${lv ? 'Améliorer' : 'Acheter'} ${o.nom}, ${p} points">${piece}${nb(p)}</button>`}</div>`; }).join('')}</div></div>`).join('');
  document.querySelectorAll('[data-vign]').forEach(e => { const id = e.dataset.vign, c = vign[id] ||= Ile.vignette(OBJETS.find(o => o.id === id)); if (c) e.append(c); });
}
function courbe() {
  const P = S.poids.slice(-30); if (P.length < 2) return '<p class="doux" style="margin-top:12px">La courbe apparaît dès ta deuxième pesée.</p>';
  const t = P.map(p => +dateDe(p.d)), k = P.map(p => p.kg), a = Math.min(...k) - .4, b = Math.max(...k) + .4, X = i => 6 + (t[i] - t[0]) / (t[t.length - 1] - t[0]) * 318, Y = v => 14 + (b - v) / (b - a) * 106;
  const d = P.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.kg).toFixed(1)}`).join(''), f = P.length - 1, j = x => dateDe(x).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `<svg class="courbe" viewBox="0 0 330 146" role="img" aria-label="Poids de ${nb(k[0], 1)} à ${nb(k[f], 1)} kilos"><path d="${d}L${X(f)} 124L6 124Z" fill="var(--teinte)"/><path d="${d}" fill="none" stroke="var(--lagon)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(f)}" cy="${Y(k[f])}" r="5" fill="var(--lagon)" stroke="var(--carte)" stroke-width="2"/><text x="6" y="142">${j(P[0].d)}</text><text x="324" y="142" text-anchor="end">${j(P[f].d)}</text></svg>`;
}
const barres = L => { const J = [...Array(7)].map((_, i) => plus(L, i)), v = J.map(ptsJour), m = Math.max(S.but, ...v);
  return `<div class="semaine">${J.map((j, i) => `<div class="${j === S.jour ? 'auj' : ''}"><span class="n">${j > S.jour ? '' : v[i]}</span><div class="barre ${v[i] < S.mini ? 'faim' : ''}"><i style="height:${v[i] / m * 100}%"></i></div>${dateDe(j).toLocaleDateString('fr-FR', { weekday: 'narrow' })}</div>`).join('')}</div>`; };
function vSuivi() {
  const P = S.poids, d = P[P.length - 1], e = P.length > 1 ? Math.round((d.kg - P[0].kg) * 10) / 10 : 0, tot = P.reduce((t, p) => t + p.p, 0);
  const L = lundi(S.jour);
  $('#suivi').innerHTML = `<div class="titre"><h1>Suivi</h1></div>
  <div class="bloc"><h2>Poids</h2>${d ? `<div class="ligne" style="margin-top:8px"><span class="kilos">${nb(d.kg, 1)} <small>kg</small></span><span class="doux">${P.length > 1 ? `${e > 0 ? '+' : e < 0 ? '−' : ''}${nb(Math.abs(e), 1)} kg depuis le début` : ''}</span></div>` : ''}${courbe()}
    <form class="pesee" data-form="poids"><input class="champ" name="kg" inputmode="decimal" autocomplete="off" placeholder="${d ? 'Pesée du jour' : 'Ton poids, en kg'}" aria-label="Poids en kilos"><button class="gros">Noter</button></form>
    <p class="doux" style="margin-top:10px">Une baisse rapporte ${S.parKilo} points par kilo. Une hausse ne retire rien.${tot ? ` Déjà ${nb(tot)} points gagnés.` : ''}</p></div>
  <div class="bloc"><h2>Cette semaine</h2>${barres(L)}<p class="doux" style="margin-top:10px">En vert, les jours où ${esc(nom())} a mangé.</p><button class="gros pale" style="margin-top:14px" data-do="bilan" data-v="${plus(L, -7)}">Bilan de la semaine dernière</button></div>
  ${P.length ? `<div class="bloc"><h2>Pesées</h2><div class="pesees">${[...P].reverse().slice(0, 10).map(p => `<div><span>${dateDe(p.d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })}</span><span class="doux" style="margin-left:auto">${p.p ? `+${p.p} pts` : ''}</span><span class="n" style="margin-left:12px">${nb(p.kg, 1)}</span><button class="petit" data-do="oterPoids" data-v="${p.d}" aria-label="Supprimer cette pesée">${svg(IC.x, 17)}</button></div>`).join('')}</div></div>` : ''}`;
}
function majIle(pop) { const s = sante(), o = dort(); Ile.maj({ stade: stade(), stats: qualites(), obj: { ...S.objets }, lieux: lieux(), feu: serie(), dort: o, sick: o ? 1 : Math.max(0, (45 - s) / 45) }, pop); }
const VUES = { ile: vIle, actions: vActions, boutique: vBoutique, suivi: vSuivi };
function dessine() {
  const R = `#${onglet} :is(.vite,.filtres)`, x = $(R)?.scrollLeft || 0, y = $(R)?.scrollTop || 0; VUES[onglet](); $(R)?.scrollTo(x, y); majIle();
  if (onglet === 'ile' && innerWidth < 900) { const b = $('.bord').getBoundingClientRect(), e = $('.entete').getBoundingClientRect(); Ile.cadre(e.bottom, innerHeight - b.top); document.body.style.setProperty('--carte-h', innerHeight - b.top + 'px'); } else Ile.cadre(0, 0);
}
function aller(o) {
  onglet = o; document.body.dataset.onglet = o; for (const k in VUES) $('#' + k).hidden = k !== o; $('#bulle').hidden = true; $('#toast').classList.remove('vu');
  $('#onglets').innerHTML = [['ile', 'Île'], ['actions', 'Actions'], ['boutique', 'Boutique'], ['suivi', 'Suivi']].map(([k, t]) => `<button data-do="aller" data-v="${k}" ${k === o ? 'aria-current="page"' : ''}>${svg(IC[k], 25)}${t}</button>`).join('');
  dessine(); $('#' + o).scrollTop = 0; Ile.actif(o === 'ile' || innerWidth >= 900);
}

/* ---------- messages ---------- */
let tT, tB, surAnnuler;
function toast(t, b, f) { surAnnuler = f; $('#toast').innerHTML = `<span>${esc(t)}</span>${b ? `<button data-do="annuler">${b}</button>` : ''}`; const T = $('#toast'); if (T.showPopover) { if (T.matches(':popover-open')) T.hidePopover(); T.showPopover(); void T.offsetWidth; } T.classList.add('vu'); clearTimeout(tT); tT = setTimeout(() => $('#toast').classList.remove('vu'), b ? 4500 : 3000); }
function dire(t) {
  if (onglet !== 'ile' && innerWidth < 900) return; const b = $('#bulle'); b.textContent = t; b.hidden = true; void b.offsetWidth; b.hidden = false; clearTimeout(tB); tB = setTimeout(() => b.hidden = true, 3200);
  const L = $('#scene').clientWidth; (function suit() { if (b.hidden) return; const p = Ile.position(), w = b.offsetWidth / 2 + 8; b.style.left = Math.min(L - w, Math.max(w, p.x)) + 'px'; b.style.top = p.y - 42 + 'px'; requestAnimationFrame(suit); })();
}
function humeur() {
  if (dort()) return 'Zzz… Aide-moi à me réveiller.'; if (!stade()) return 'Toc toc… Bientôt prêt à éclore !';
  const s = sante(), p = auj(); if (!p && s < 45) return 'Je ne me sens pas très bien…'; if (p < S.mini) return 'J’ai un petit creux.'; if (p >= S.but) return 'Quelle belle journée !';
  return ['Tu avances bien !', 'On continue ?', 'J’aime bien cette île.'][Math.random() * 3 | 0];
}

/* ---------- feuilles ---------- */
const F = $('#feuille');
function feuille(titre, corps, fermable = true) {
  F.dataset.fermable = fermable ? 1 : ''; F.innerHTML = `<div class="poignee"></div><div class="f-tete"><h2 id="feuille-titre" tabindex="-1">${titre}</h2>${fermable ? `<button class="rond pale" data-do="fermer" aria-label="Fermer">${svg(IC.x, 20)}</button>` : ''}</div>${corps}`;
  if (!F.open) F.showModal(); F.scrollTop = 0; $('#feuille-titre').focus();
}
F.addEventListener('cancel', e => { if (!F.dataset.fermable) e.preventDefault(); });
F.addEventListener('click', e => { if (e.target === F && F.dataset.fermable && e.clientY < F.getBoundingClientRect().top) F.close(); });
const choix = (n, o, v) => `<div class="choix" data-choix="${n}">${o.map(([k, t]) => `<button type="button" data-do="choisir" data-v="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>`;
function editer(id) {
  const a = S.actions.find(x => x.id === id) || { nom: '', pts: 10, cat: onglet === 'actions' && filtre !== 'tout' ? filtre : 'sport', rythme: 'jour' };
  feuille(id ? 'Modifier l’action' : 'Nouvelle action', `<form data-form="action" data-id="${id || ''}"><input class="champ" name="nom" maxlength="60" required autocomplete="off" value="${esc(a.nom)}" placeholder="Ex. 20 min de marche" aria-label="Nom de l’action">
    <label class="etiq" for="pts">Points gagnés</label><div class="pas"><button type="button" data-do="pas" data-v="-5" aria-label="Moins 5">−</button><input class="champ" id="pts" name="pts" inputmode="numeric" value="${a.pts}"><button type="button" data-do="pas" data-v="5" aria-label="Plus 5">+</button></div>
    <span class="etiq">Domaine</span>${choix('cat', Object.entries(CATS).map(([k, [t]]) => [k, icone(k, 17) + t]), a.cat)}<span class="etiq">Rythme</span>${choix('rythme', Object.entries(RYTHMES), a.rythme)}
    <div class="pile"><button class="gros">${id ? 'Enregistrer' : 'Ajouter'}</button>${id ? '<button type="button" class="gros danger" data-do="supprimer" data-v="' + id + '">Supprimer l’action</button>' : ''}</div></form>`);
  if (!id) F.querySelector('[name=nom]').focus();
}
function fiche() {
  const q = qualites(), s = stade(), c = croissance(), m = Math.max(20, ...Object.values(q));
  feuille(esc(nom()), `<div class="bloc"><div class="ligne"><h2>${nomStade(s)}</h2><span class="doux">${nomStade(s + 1)} à ${nb(seuil(s + 1))}</span></div>${s ? jauge(c - seuil(s), seuil(s + 1) - seuil(s)) : jauge(auj(), S.mini)}<p class="doux">${s ? `${nb(c)} points de croissance. Une journée compte dès que ${esc(nom())} a mangé.` : `L’œuf éclot dès que tu atteins ${S.mini} points dans une journée.`}</p></div>
    <div class="bloc">${Object.entries(QUAL).map(([k, [n]]) => `<div class="qualite" style="--c:var(--${k})">${n}${jauge(q[k], m)}<span class="n">${q[k]}</span></div>`).join('')}</div>
    <div class="bloc"><h2>Les lieux de l’île</h2><p class="doux" style="margin:4px 0 6px">Chaque domaine construit le sien avec tes points.</p>${Object.entries(LIEUX).map(([k, l]) => { const p = ptsLieu(k), v = nivLieu(p); return `<div class="lieu" style="--c:var(${CATS[k][1]})">${icone(k, 17)}<div><b>${l.nom}</b><small>${v ? `Niveau ${v} · ` : ''}encore ${nb(palier(v + 1) - p)} point${palier(v + 1) - p > 1 ? 's' : ''} en ${CATS[k][0]}</small>${jauge(p - palier(v), palier(v + 1) - palier(v))}</div></div>`; }).join('')}</div>
    <div class="bloc"><h2>Sa santé : ${sante()} sur 100</h2><p class="doux" style="margin-top:6px">${S.mini} points dans la journée : +${JEU.repas}. Objectif de ${S.but} points : encore +${JEU.objectif}.<br>Journée en dessous du repas : −${JEU.jourMaigre}. Journée sans aucune action : −${perte()}.<br>À 0, l’évolution s’arrête et la boutique ferme, jusqu’à ce que tu remontes à ${JEU.reveil}.</p></div>`);
}
function feu() {
  const n = serie(), i = FEUX.findLastIndex(f => n >= f[0]), s = FEUX[i + 1], l = S.joker === lundi(S.jour), jr = k => `${k} jour${k > 1 ? 's' : ''}`;
  feuille('Feu de camp', `<div class="bloc"><div class="ligne"><h2>${nomFeu(n)}</h2><span class="doux">${s ? `${s[1]} à ${jr(s[0])}` : 'Taille maximale'}</span></div>${s ? jauge(n - FEUX[i][0], s[0] - FEUX[i][0]) : ''}<p class="doux">Série de ${jr(n)}. Ton record : ${jr(record())}.</p></div>
    <div class="bloc"><h2>${auj() >= S.but ? 'Le feu a grandi aujourd’hui' : `Encore ${S.but - auj()} points aujourd’hui`}</h2><p class="doux" style="margin-top:6px">Chaque jour où tu atteins ${S.but} points, le feu grandit.<br>Une bûche de secours par semaine, du lundi au dimanche, protège ta série si tu manques un jour. ${l ? 'Celle de cette semaine a servi.' : 'Celle de cette semaine est disponible.'}<br>Au deuxième jour manqué, le feu repart des braises.</p></div>`);
}
/* Bilan d'une semaine complète : L est toujours un lundi */
const ptsSem = (L, c) => S.journal.reduce((t, l) => l.d >= L && l.d <= plus(L, 6) && (!c || l.c === c) ? t + l.p : t, 0);
const premier = () => lundi([...S.journal, ...S.poids].reduce((m, x) => x.d < m ? x.d : m, S.jour));
function bilan(L) {
  const fin = plus(L, 6), J = [...Array(7)].map((_, i) => plus(L, i)), v = J.map(ptsJour), t = ptsSem(L), t0 = ptsSem(plus(L, -7)), mx = Math.max(...v), sur7 = k => { const n = v.filter(x => x >= k).length; return `${n} jour${n > 1 ? 's' : ''} sur 7`; }, jl = (j, o) => dateDe(j).toLocaleDateString('fr-FR', o);
  const D = Object.keys(CATS).map(k => [k, ptsSem(L, k)]).filter(([k, p]) => p || S.actions.some(a => a.cat === k)), dm = Math.max(1, ...D.map(d => d[1])), bas = [...D].sort((a, b) => a[1] - b[1])[0];
  const W = S.poids.filter(p => p.d >= L && p.d <= fin), w = W.at(-1), w0 = S.poids.filter(p => p.d < L).at(-1) || (W.length > 1 ? W[0] : null), e = w && w0 ? Math.round((w.kg - w0.kg) * 10) / 10 : null;
  const ec = t - t0, dl = { day: 'numeric', month: 'long' }, fl = (j, k, ic, ok) => `<button class="rond pale" data-do="bilan" data-v="${j}" aria-label="${k}" ${ok ? '' : 'disabled'}>${svg(IC[ic], 22)}</button>`;
  feuille('Bilan de la semaine', `<div class="ligne sem">${fl(plus(L, -7), 'Semaine précédente', 'avant', L > premier())}<b>Du lundi ${jl(L, L.slice(0, 7) === fin.slice(0, 7) ? { day: 'numeric' } : dl)}<br>au dimanche ${jl(fin, dl)}</b>${fl(plus(L, 7), 'Semaine suivante', 'apres', plus(L, 7) < lundi(S.jour))}</div>
    ${t || w ? `<div class="bloc"><div class="ligne"><span class="kilos">${nb(t)} <small>points</small></span></div><p class="doux">${t0 ? (ec ? `${nb(Math.abs(ec))} de ${ec > 0 ? 'plus' : 'moins'} que la semaine d’avant` : 'Autant que la semaine d’avant') : 'Première semaine à comparer'}</p>${barres(L)}
      <p style="margin-top:12px">${esc(nom())} a mangé <b>${sur7(S.mini)}</b>, objectif atteint <b>${sur7(S.but)}</b>.${mx ? ` Ton meilleur jour : <b>${jl(J[v.indexOf(mx)], { weekday: 'long' })}</b>, ${nb(mx)} points.` : ''}</p></div>
    ${D.length ? `<div class="bloc"><h2>Par domaine</h2>${D.map(([k, p]) => `<div class="qualite dom" style="--c:var(${CATS[k][1]})">${CATS[k][0]}${jauge(p, dm)}<span class="n">${nb(p)}</span></div>`).join('')}${D.length > 1 && bas[1] < t / D.length * .6 ? `<p class="doux" style="margin-top:8px">À relancer cette semaine : <b>${CATS[bas[0]][0]}</b>.</p>` : ''}</div>` : ''}
    <div class="bloc"><h2>Poids</h2><p style="margin-top:6px">${w ? `${nb(w.kg, 1)} kg${e === null ? '' : e ? `, soit ${e > 0 ? '+' : '−'}${nb(Math.abs(e), 1)} kg` : ', stable'}` : 'Aucune pesée cette semaine-là.'}</p></div>` : '<div class="bloc"><p class="doux">Rien de noté cette semaine-là.</p></div>'}
    <div class="pile"><button class="gros" data-do="fermer">Continuer</button></div>`);
}
/* Chaque lundi (ou à la première ouverture qui suit), le bilan de la semaine écoulée s'affiche une fois */
function bilanAuto() {
  const L = lundi(S.jour), p = plus(L, -7); if (!S.nom || S.bilan === L) return;
  S.bilan = L; garde(); if (!ptsSem(p) && !S.poids.some(x => x.d >= p && x.d < L)) return;
  F.open ? F.addEventListener('close', () => setTimeout(() => F.open || bilan(p), 250), { once: true }) : bilan(p);
}
function reglages() {
  const n = (k, t, d) => `<label class="reglage"><span>${t}<small>${d}</small></span><input class="champ" inputmode="numeric" data-regl="${k}" value="${S[k]}"></label>`;
  feuille('Réglages', `<div class="groupe"><label class="reglage"><span>Prénom</span><input class="champ" style="width:150px" maxlength="16" data-regl="nom" value="${esc(S.nom)}"></label>${n('mini', 'Repas', 'Points par jour pour le nourrir')}${n('but', 'Objectif', 'Points par jour pour une belle journée')}${n('parKilo', 'Poids', 'Points par kilo perdu')}
    <label class="reglage"><span>Mode pause<small>Maladie, vacances : l’île t’attend</small></span><input type="checkbox" data-regl="pause" ${S.pause ? 'checked' : ''}></label></div>
    <h2 class="sous">Sauvegarde</h2><p class="doux" style="margin:0 4px 12px">Tes données restent sur cet appareil. Exporte un fichier ici, puis importe-le sur l’autre.${S.copie ? `<br>Dernier export : ${dateDe(S.copie).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` : ''}</p>
    <div class="pile" style="margin-top:0"><button class="gros" data-do="exporter">Exporter ma sauvegarde</button><button class="gros pale" data-do="importer">Importer une sauvegarde</button><button class="gros danger" data-do="effacer">Tout recommencer</button></div>`);
}
function bienvenue() {
  feuille('Un œuf vient de s’échouer', `<p>Tes bonnes actions vont le faire éclore, le nourrir et équiper son île.</p><form data-form="nom"><label class="etiq" for="pn">Comment s’appelle-t-il ?</label><input class="champ" id="pn" name="nom" maxlength="16" required autocomplete="off" placeholder="Son prénom"><div class="pile"><button class="gros">C’est parti</button><button type="button" class="gros pale" data-do="importer">J’ai déjà une sauvegarde</button></div></form>`, false);
}
function evolution(s) {
  aller('ile'); Ile.saute(); Ile.tour();
  feuille(s === 1 ? `${esc(nom())} est né !` : `${esc(nom())} évolue`, `<p>${s === 1 ? 'Il a besoin de manger chaque jour. La boutique est ouverte pour équiper son île.' : `Il passe au stade ${nomStade(s)}. Tu as tenu bon, et ça se voit.${s < 4 ? ' De nouveaux objets arrivent en boutique.' : ''}`}</p><div class="pile"><button class="gros" data-do="fermer">Continuer</button></div>`);
}
function absence(r) {
  const j = (n, t) => n ? `<p style="margin-bottom:8px">${n} jour${n > 1 ? 's' : ''} ${t}</p>` : '';
  feuille(dort() ? `${esc(nom())} s’est endormi` : `${esc(nom())} t’attendait`, `${j(r.vides, 'sans aucune action.')}${j(r.maigres, 'sans assez de points pour manger.')}${r.perdue ? `<p style="margin-bottom:8px">Le feu de camp est retombé en braises après ${r.perdue} jour${r.perdue > 1 ? 's' : ''} de série.</p>` : r.joker ? `<p style="margin-bottom:8px">Une bûche de secours a gardé ton feu allumé : série de ${S.serie} jour${S.serie > 1 ? 's' : ''}.</p>` : ''}${r.vides || r.maigres ? `<p>Sa santé est passée de ${r.avant} à ${S.sante} et son évolution s’est arrêtée.</p>` : ''}<p style="margin-top:8px">${dort() ? `Fais remonter sa santé à ${JEU.reveil} pour le réveiller. Rien n’est perdu sur l’île.` : `${S.mini} points aujourd’hui suffisent pour le nourrir.`}</p><div class="pile"><button class="gros" data-do="versActions">Voir mes actions</button></div>`);
}

/* ---------- sauvegarde ---------- */
async function exporter() {
  const av = S.copie; S.copie = S.jour; const f = new File([JSON.stringify(S)], `ilot-${S.jour}.json`, { type: 'application/json' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { S.copie = av; if (e.name !== 'AbortError') toast('Export impossible. Réessaie.'); return; } }
  else { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  garde(); F.close(); toast('Sauvegarde exportée.');
}
let recu;
$('#fichier').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { recu = propre(JSON.parse(await f.text())); } catch (x) { return toast('Ce fichier n’est pas une sauvegarde Îlot.'); }
  const b = recu, d = x => stade.call(null, x.croissance);
  feuille('Importer cette sauvegarde ?', `<div class="bloc"><h2>${esc(b.nom || 'Sans nom')}</h2><p class="doux">${nomStade(d(b))} · ${nb(b.points)} points · ${b.actions.length} actions · dernière partie le ${dateDe(b.jour).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p></div>${S.nom ? `<p>Elle remplacera la partie de cet appareil (${esc(S.nom)}, ${nb(S.points)} points).</p>` : ''}<div class="pile"><button class="gros" data-do="confirmerImport">Importer</button><button class="gros pale" data-do="${S.nom ? 'fermer' : 'bienvenue'}">Annuler</button></div>`, !!S.nom);
});

/* ---------- commandes ---------- */
const DO = {
  aller: v => aller(v), filtrer: v => { filtre = v; dessine(); }, faire, defaire, acheter, editer: v => editer(v), fiche, reglages, exporter, bienvenue, fermer: () => F.close(), annuler: () => { $('#toast').classList.remove('vu'); surAnnuler && surAnnuler(); },
  versActions: () => { F.close(); aller('actions'); }, importer: () => $('#fichier').click(), confirmerImport: () => { S = recu; F.close(); garde(); const r = passerJours(); aller('ile'); r ? absence(r) : toast('Sauvegarde importée.'); bilanAuto(); },
  feu, bilan: v => bilan(v),
  choisir: (v, b) => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); },
  pas: v => { const i = F.querySelector('[name=pts]'); i.value = Math.min(999, Math.max(1, (parseInt(i.value) || 0) + +v)); },
  supprimer: v => { const i = S.actions.findIndex(a => a.id === v), [a] = S.actions.splice(i, 1); garde(); F.close(); dessine(); toast('Action supprimée. Tes points restent.', 'Annuler', () => { S.actions.splice(i, 0, a); garde(); dessine(); }); },
  oterPoids: v => { const i = S.poids.findIndex(p => p.d === v), [p] = S.poids.splice(i, 1); S.points -= p.p; garde(); dessine(); toast('Pesée supprimée.', 'Annuler', () => { S.poids.splice(i, 0, p); S.points += p.p; garde(); dessine(); }); },
  effacer: () => feuille('Tout recommencer ?', `<p>${esc(nom())}, son île, tes actions et tes pesées seront effacés de cet appareil. C’est définitif.</p><div class="pile"><button class="gros" data-do="exporter">Exporter d’abord</button><button class="gros danger" data-do="effacerOui">Tout effacer</button></div>`),
  effacerOui: () => { S = neuf(); garde(); aller('ile'); bienvenue(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset.v, b); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), t = f.dataset.form;
  if (t === 'poids') { document.activeElement?.blur(); return peser(v.kg); }
  if (!v.nom.trim()) return toast('Il manque un nom.');
  if (t === 'nom') { S.nom = v.nom.trim(); garde(); F.close(); dessine(); navigator.storage?.persist?.(); return dire('Toc toc !'); }
  const c = n => f.querySelector(`[data-choix=${n}] [aria-pressed=true]`).dataset.v, a = { nom: v.nom.trim(), pts: Math.min(999, Math.max(1, parseInt(v.pts) || 10)), cat: c('cat'), rythme: c('rythme') };
  const x = S.actions.find(y => y.id === f.dataset.id); x ? Object.assign(x, a) : S.actions.push({ id: uid(), ...a, fini: null }); if (filtre !== a.cat) filtre = 'tout'; garde(); F.close(); dessine();
});
F.addEventListener('change', e => {
  const k = e.target.dataset.regl; if (!k) return;
  if (k === 'pause') S.pause = e.target.checked; else if (k === 'nom') S.nom = e.target.value.trim() || S.nom; else { const v = parseInt(e.target.value); if (v >= (k === 'parKilo' ? 0 : 1)) S[k] = Math.min(9999, v); if (S.but < S.mini) { k === 'mini' ? S.but = S.mini : S.mini = S.but; } F.querySelectorAll('[data-regl=mini],[data-regl=but],[data-regl=parKilo]').forEach(i => i.value = S[i.dataset.regl]); }
  garde(); dessine();
});
window.visualViewport?.addEventListener('resize', () => document.documentElement.style.setProperty('--clavier', Math.max(0, innerHeight - visualViewport.height) + 'px'));
const verifie = () => { if (S.jour < jourDe()) { const r = passerJours(); dessine(); if (r && !F.open) absence(r); bilanAuto(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) verifie(); }); setInterval(verifie, 60000);
addEventListener('resize', () => { dessine(); Ile.actif(onglet === 'ile' || innerWidth >= 900); });

/* ---------- démarrage ---------- */
let en3d = false; try { en3d = Ile.init($('#scene'), () => dire(humeur())); } catch (e) { console.error(e); }
if (!en3d) { $('#scene').style.background = '#1a8fa0'; }
const ecoule = passerJours(); aller('ile');
if (illisible) toast('Sauvegarde illisible. Une copie est conservée : importe ton dernier export.');
if (!S.nom) bienvenue(); else { if (ecoule) absence(ecoule); bilanAuto(); }
if (!en3d) toast('L’île en 3D ne s’affiche pas sur cet appareil. Le reste fonctionne.');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
