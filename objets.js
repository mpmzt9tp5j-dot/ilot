/* Catalogue de la boutique.
   Pour ajouter un objet : une entrée ici suffit.
   stat  : force | esprit | vitalite | agilite | joie
   prix  : prix du niveau 1 (chaque niveau suivant coûte 60 % de plus)
   gain  : points de qualité gagnés à chaque niveau
   stade : stade minimum de la créature (1 = bébé, 2 = enfant, 3 = jeune…)
   angle : place sur l'île en degrés (90 = devant), dist : 0 = centre, 1 = rivage
   dessin(g) : les formes, posées sur le sol à y = 0 */
const BOIS = '#a8683c', BOIS2 = '#7d4a2b', PIERRE = '#9aa5a6', CREME = '#fff1d6', ROUGE = '#d9473a';

const OBJETS = [
  { id: 'pierres', nom: 'Pierres à soulever', stat: 'force', prix: 80, gain: 2, stade: 1, angle: 35, dist: .6, dessin(g) {
    g.cyl(0, .42, 0, .05, .05, 1.3, BOIS, { rz: Math.PI / 2, ox: .65 });
    for (const x of [-.58, .58]) g.rock(x, .42, 0, .3, .4, .4, PIERRE);
    g.rock(.1, .1, .5, .2, .16, .18, '#7f8b8d'); g.rock(-.35, .1, .5, .14, .12, .14, '#b4bdbd');
  } },
  { id: 'sac', nom: 'Sac de frappe', stat: 'force', prix: 220, gain: 5, stade: 2, angle: 7, dist: .6, dessin(g) {
    g.cyl(-.6, 0, 0, .07, .09, 1.75, BOIS); g.cyl(.6, 0, 0, .07, .09, 1.75, BOIS);
    g.box(0, 1.68, 0, 1.5, .12, .14, BOIS2); g.cyl(0, 1.4, 0, .02, .02, .3, '#444444');
    g.cyl(0, .55, 0, .24, .24, .88, ROUGE, { n: 10 }); g.cyl(0, .9, 0, .25, .25, .12, CREME, { n: 10 });
  } },
  { id: 'dojo', nom: 'Dojo', stat: 'force', prix: 650, gain: 12, stade: 3, angle: -108, dist: .6, dessin(g) {
    g.box(0, 0, 0, 1.9, .18, 1.6, PIERRE); g.box(0, .18, 0, 1.4, .85, 1.1, CREME);
    for (const x of [-.72, .72]) for (const z of [-.57, .57]) g.cyl(x, .18, z, .06, .06, .9, ROUGE);
    g.box(0, .18, .56, .5, .62, .04, BOIS2);
    g.cyl(0, 1.02, 0, .75, 1.45, .4, '#33505a', { n: 4, ry: Math.PI / 4 }); g.box(0, 1.4, 0, .8, .28, .6, CREME);
    g.cyl(0, 1.66, 0, .05, .85, .5, '#33505a', { n: 4, ry: Math.PI / 4 }); g.ball(0, 2.18, 0, .08, .08, .08, '#f2b632');
  } },
  { id: 'livres', nom: 'Pile de livres', stat: 'esprit', prix: 80, gain: 2, stade: 1, angle: 62, dist: .6, dessin(g) {
    const c = ['#4f7bea', '#e2703a', '#3fa66b', '#8a5bd1']; let y = 0;
    c.forEach((k, i) => {
      const w = .95 - i * .1, r = [.1, -.25, .3, -.1][i];
      g.box(0, y, 0, w, .2, .66 - i * .05, k, { ry: r }); g.box(.03, y + .04, .02, w - .02, .12, .66 - i * .05, CREME, { ry: r }); y += .2;
    });
    g.cyl(.06, y, 0, .03, .1, .06, BOIS2); g.ball(.06, y + .14, 0, .09, .1, .09, '#ffd36b', { em: 1 });
  } },
  { id: 'telescope', nom: 'Télescope', stat: 'esprit', prix: 220, gain: 5, stade: 2, angle: -20, dist: .6, dessin(g) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; g.cyl(Math.cos(a) * .42, 0, Math.sin(a) * .42, .035, .05, 1.05, BOIS, { rz: Math.cos(a) * .4, rx: -Math.sin(a) * .4 }); }
    g.ball(0, 1, 0, .11, .11, .11, '#f2b632');
    g.cyl(-.42, .78, .1, .13, .17, .75, '#3b5ba9', { rz: -1.05, n: 10 }); g.cyl(.2, 1.13, .1, .19, .19, .3, '#f2b632', { rz: -1.05, n: 10 });
  } },
  { id: 'phare', nom: 'Phare', stat: 'esprit', prix: 650, gain: 12, stade: 3, angle: -48, dist: .62, dessin(g) {
    g.cyl(0, 0, 0, .68, .78, .22, PIERRE, { n: 12 });
    let y = .22, r = .52;
    for (let i = 0; i < 4; i++) { g.cyl(0, y, 0, r - .06, r, .5, i % 2 ? ROUGE : '#fffaf0', { n: 12 }); y += .5; r -= .06; }
    g.cyl(0, y, 0, .42, .42, .08, '#33505a', { n: 12 }); g.cyl(0, y + .08, 0, .22, .22, .34, '#ffe28a', { n: 10, em: 1 });
    g.cyl(0, y + .42, 0, .03, .36, .32, ROUGE, { n: 12 }); g.box(0, .22, .5, .26, .42, .08, BOIS2);
  } },
  { id: 'potager', nom: 'Potager', stat: 'vitalite', prix: 80, gain: 2, stade: 1, angle: 115, dist: .6, dessin(g) {
    g.box(0, 0, 0, 1.4, .14, 1, BOIS); g.box(0, .06, 0, 1.24, .12, .84, '#5b3a26');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = -.42 + i * .42, z = -.2 + j * .42;
      if (j) g.ball(x, .26, z, .15, .12, .15, i % 2 ? '#7cc04b' : '#5fae46', { flat: 1 });
      else { g.cyl(x, .14, z, .09, .04, .12, '#f08030'); for (let k = -1; k < 2; k++) g.cyl(x + k * .03, .24, z, .005, .025, .24, '#5fae46', { rz: -k * .4, sw: .3 }); }
    }
  } },
  { id: 'puits', nom: 'Puits', stat: 'vitalite', prix: 200, gain: 5, stade: 2, angle: -166, dist: .6, dessin(g) {
    g.cyl(0, 0, 0, .52, .56, .5, PIERRE, { n: 10 }); g.cyl(0, .47, 0, .4, .4, .05, '#3aa7b8', { n: 10 });
    for (const x of [-.48, .48]) g.cyl(x, .4, 0, .05, .05, 1, BOIS);
    g.cyl(0, 1.3, 0, .06, .92, .46, '#d9713a', { n: 4, ry: Math.PI / 4 }); g.cyl(0, .8, 0, .015, .015, .5, CREME); g.cyl(0, .64, 0, .13, .1, .2, BOIS2);
  } },
  { id: 'verger', nom: 'Verger', stat: 'vitalite', prix: 520, gain: 11, stade: 3, angle: -78, dist: .6, dessin(g) {
    [[-.5, .1, 1], [.45, -.25, 1.12], [.3, .55, .8]].forEach(([x, z, s], i) => {
      g.cyl(x, 0, z, .07 * s, .1 * s, .7 * s, BOIS2); g.ball(x, 1.05 * s, z, .5 * s, .48 * s, .5 * s, ['#4fa355', '#62b04e', '#3f9457'][i], { flat: 1, sw: .25 });
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; g.ball(x + Math.cos(a) * .44 * s, (1 + .22 * Math.sin(k * 2.4)) * s, z + Math.sin(a) * .44 * s, .08, .08, .08, i === 1 ? '#ffb02e' : '#e5402f', { sw: .25 }); }
    });
  } },
  { id: 'ponton', nom: 'Ponton', stat: 'agilite', prix: 90, gain: 2, stade: 1, angle: 48, dist: 1.03, eau: 1, dessin(g) {
    for (let i = 0; i < 6; i++) g.box(-.75 + i * .3, .24, 0, .26, .07, .8, i % 2 ? BOIS : '#b97a4a');
    for (const x of [-.6, .15, .8]) for (const z of [-.38, .38]) g.cyl(x, -.4, z, .06, .06, .95, BOIS2);
  } },
  { id: 'poutres', nom: 'Parcours d’équilibre', stat: 'agilite', prix: 210, gain: 5, stade: 2, angle: 166, dist: .6, dessin(g) {
    [[-.55, .3, .35], [-.1, -.1, .6], [.35, .25, .85]].forEach(([x, z, h], i) => { g.cyl(x, 0, z, .17, .19, h, i % 2 ? BOIS : BOIS2, { n: 8 }); g.cyl(x, h, z, .18, .18, .05, '#f2b632', { n: 8 }); });
    g.box(.62, 0, -.4, .1, .95, .1, ROUGE); g.box(-.4, 0, -.65, .1, .95, .1, ROUGE); g.box(.11, .85, -.52, 1.15, .08, .08, CREME, { ry: -.24 });
  } },
  { id: 'voilier', nom: 'Voilier', stat: 'agilite', prix: 600, gain: 12, stade: 3, angle: 100, dist: 1.2, eau: 1, dessin(g) {
    g.cyl(0, -.12, 0, .62, .36, .4, '#d9713a', { n: 8, sz: .55 }); g.cyl(0, .26, 0, .66, .64, .07, CREME, { n: 8, sz: .55 });
    g.cyl(0, .3, 0, .035, .045, 1.75, BOIS2);
    g.tri([.05, .5, 0], [.05, 1.95, 0], [.72, .5, .1], '#fffaf0'); g.tri([-.05, .6, 0], [-.05, 1.75, 0], [-.5, .6, .08], '#5cc4c0');
  } },
  { id: 'fleurs', nom: 'Parterre de fleurs', stat: 'joie', prix: 60, gain: 2, stade: 1, angle: 90, dist: .62, dessin(g) {
    const c = ['#ff7da6', '#ffd23e', '#ffffff', '#b58cff', '#ff9257'];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = .17 * Math.sqrt(i), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .24 + (i % 3) * .08;
      g.cyl(x, 0, z, .012, .018, h, '#4f9a45', { sw: .3 }); g.ball(x, h + .03, z, .1, .06, .1, c[i % 5], { flat: 1, sw: .3 }); g.ball(x, h + .08, z, .04, .03, .04, '#f7b52c', { sw: .3 });
    }
  } },
  { id: 'feu', nom: 'Feu de camp', stat: 'joie', prix: 190, gain: 5, stade: 2, angle: 140, dist: .6, dessin(g) {
    for (let i = 0; i < 8; i++) { const a = i * .785; g.rock(Math.cos(a) * .42, .06, Math.sin(a) * .42, .13, .11, .13, PIERRE); }
    for (let i = 0; i < 3; i++) g.cyl(0, .1, 0, .06, .06, .7, BOIS2, { rz: Math.PI / 2, ry: i * 1.05, ox: .35 });
    g.cyl(0, .12, 0, 0, .22, .62, '#ff7a1f', { em: 1, sw: .8, n: 6 }); g.cyl(.06, .12, .05, 0, .13, .4, '#ffd447', { em: 1, sw: .8, n: 6 });
  } },
  { id: 'lanternes', nom: 'Lanternes', stat: 'joie', prix: 480, gain: 11, stade: 3, angle: -138, dist: .6, dessin(g) {
    for (const x of [-.8, .8]) g.cyl(x, 0, 0, .05, .07, 1.7, BOIS);
    const c = ['#ff6b4a', '#ffd447', '#ff8fb3', '#7fe0c8'], fil = x => 1.62 - .34 * (1 - (x / .8) ** 2);
    for (let i = 0; i < 15; i++) { const x = -.77 + i * .11; g.ball(x, fil(x), 0, .06, .015, .015, '#444444', { flat: 1 }); }
    for (let i = 0; i < 4; i++) { const x = -.54 + i * .36; g.ball(x, fil(x) - .17, 0, .14, .17, .14, c[i], { em: .9 }); }
  } },
];
