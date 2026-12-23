// Compétences — source unique partagée par l'accueil et llms-full.txt.
// Chaque carte dit ce que je sais mettre en place. `tools` donne le rôle de
// chaque outil et l'étape de l'illustration où il entre en jeu.
export const skillGroups = [
  {
    id: 'apps',
    title: 'Je construis vos apps et vos logiciels',
    desc: 'App web, app mobile ou logiciel métier. Je choisis la stack, je dessine l’interface et je développe tout.',
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: 'affiche l’app web', steps: [1] },
      { name: 'React', role: 'affiche l’app mobile', steps: [2] },
      { name: 'NestJS', role: 'gère les réservations', steps: [3] },
      { name: 'PostgreSQL', role: 'enregistre les données', steps: [4] },
    ],
  },
  {
    id: 'agents',
    title: 'J’automatise vos tâches répétitives',
    desc: 'Un agent IA lit les demandes de vos clients et prépare les devis. Vous validez avant l’envoi.',
    lastStep: 6,
    tools: [
      { name: 'n8n', role: 'reçoit la demande', steps: [1] },
      { name: 'Claude', role: 'rédige le devis', steps: [2, 4] },
      { name: 'MCP', role: 'donne accès à l’agenda', steps: [3] },
    ],
  },
  {
    id: 'ia',
    title: 'J’intègre l’IA à vos outils',
    desc: 'Un assistant répond à vos clients à partir de vos documents et cite ses sources.',
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: 'affiche la conversation', steps: [1] },
      { name: 'LangChain', role: 'cherche dans les documents', steps: [2] },
      { name: 'OpenAI API', role: 'rédige la réponse', steps: [3] },
    ],
  },
  {
    id: 'livraison',
    title: 'Je sécurise et je livre vos projets',
    desc: 'Je protège les accès et les données. J’automatise les contrôles, les tests et la mise en ligne.',
    lastStep: 5,
    tools: [
      { name: 'GitHub Actions', role: 'analyse le code', steps: [2] },
      { name: 'Docker', role: 'lance les tests', steps: [4] },
      { name: 'Vercel', role: 'met en ligne', steps: [5] },
    ],
  },
];
