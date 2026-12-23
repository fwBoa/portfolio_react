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
      { name: 'Next.js', role: 'affiche le site de réservation', steps: [1] },
      { name: 'React', role: 'affiche l’app sur le téléphone', steps: [2] },
      { name: 'NestJS', role: 'relie l’app au planning par une API', steps: [3] },
      { name: 'PostgreSQL', role: 'enregistre chaque réservation', steps: [4] },
    ],
  },
  {
    id: 'agents',
    title: 'J’automatise vos tâches répétitives',
    desc: 'Un agent IA lit les demandes, consulte vos outils et prépare la réponse. Vous validez avant l’envoi.',
    lastStep: 6,
    tools: [
      { name: 'n8n', role: 'lance l’agent à chaque demande', steps: [1] },
      { name: 'Claude', role: 'lit la demande et rédige le devis', steps: [2, 4] },
      { name: 'MCP', role: 'relie Claude à l’agenda et aux tarifs', steps: [3] },
    ],
  },
  {
    id: 'ia',
    title: 'J’intègre l’IA à vos outils',
    desc: 'Un assistant répond à vos équipes ou à vos clients à partir de vos documents, et cite ses sources.',
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: 'affiche la conversation', steps: [1, 4] },
      { name: 'LangChain', role: 'retrouve le bon passage', steps: [2] },
      { name: 'OpenAI API', role: 'rédige la réponse et cite la source', steps: [3] },
    ],
  },
  {
    id: 'livraison',
    title: 'Je sécurise et je livre vos projets',
    desc: 'Je protège les accès et les données. J’automatise les contrôles, les tests et la mise en ligne.',
    lastStep: 5,
    tools: [
      { name: 'GitHub Actions', role: 'détecte la clé exposée', steps: [2] },
      { name: 'Docker', role: 'teste dans un environnement isolé', steps: [4] },
      { name: 'Vercel', role: 'met le projet en ligne', steps: [5] },
    ],
  },
];
