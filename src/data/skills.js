// Compétences — source unique partagée par l'accueil et llms-full.txt.
// Chaque carte dit ce que je sais faire ; les outils sont sur les projets.
export const skillGroups = [
  {
    num: '01',
    title: 'Concevoir',
    desc: 'Je pars du besoin, pas de l’outil. Je décide quoi construire, je dessine l’interface et je choisis la stack qui convient au projet.',
    items: ['Cadrage', 'Design d’interface', 'Choix de la stack'],
  },
  {
    num: '02',
    title: 'Construire',
    desc: 'Je développe l’application entière, de l’interface à la base de données. J’y intègre l’IA quand elle rend un vrai service. Je code avec des agents : je les guide, je relis et je teste leur travail.',
    items: ['Développement full stack', 'Intégration de l’IA', 'Agents de code'],
  },
  {
    num: '03',
    title: 'Sécuriser et livrer',
    desc: 'Je protège les accès et les données, je cherche les failles et j’automatise les tests. Je mets ensuite le projet en ligne et je le fais évoluer.',
    items: ['Cybersécurité', 'Tests', 'Déploiement'],
  },
];
