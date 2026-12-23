// Compétences — source unique partagée par l'accueil et llms-full.txt.
// Chaque carte dit ce que je sais mettre en place. `tools` donne le rôle de
// chaque outil et l'étape de l'illustration où il entre en jeu.
export const skillGroups = [
  {
    id: 'apps',
    title: 'Je construis des apps et des logiciels',
    desc: 'App web, app mobile, logiciel métier : je pars du besoin et je construis tout.',
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: 'porte l’app web', steps: [1] },
      { name: 'React', role: 'sert aussi l’app mobile', steps: [2] },
      { name: 'NestJS', role: 'fait tourner le logiciel métier', steps: [3] },
      { name: 'PostgreSQL', role: 'relie tout', steps: [4] },
    ],
  },
  {
    id: 'agents',
    title: 'J’automatise avec des agents',
    desc: 'Des agents préparent le travail, une personne garde le dernier mot.',
    lastStep: 6,
    tools: [
      { name: 'n8n', role: 'reçoit la demande', steps: [1] },
      { name: 'Claude', role: 'comprend et rédige', steps: [2, 4] },
      { name: 'MCP', role: 'ouvre l’accès aux outils', steps: [3] },
    ],
  },
  {
    id: 'ia',
    title: 'J’intègre l’IA dans les produits',
    desc: 'Une IA branchée sur les bonnes données, qui cite ses sources.',
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: 'affiche la conversation', steps: [1] },
      { name: 'LangChain', role: 'cherche dans les documents', steps: [2] },
      { name: 'OpenAI API', role: 'rédige la réponse', steps: [3] },
    ],
  },
  {
    id: 'livraison',
    title: 'Je sécurise et je livre',
    desc: 'Chaque changement est vérifié. Si une faille est trouvée, rien ne part.',
    lastStep: 5,
    tools: [
      { name: 'GitHub Actions', role: 'analyse', steps: [2] },
      { name: 'Docker', role: 'teste à l’identique', steps: [4] },
      { name: 'Vercel', role: 'met en ligne', steps: [5] },
    ],
  },
];
