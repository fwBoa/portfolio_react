// Compétences — source unique partagée par l'accueil et llms-full.txt.
// Chaque carte dit ce que je sais mettre en place. `tools` donne le rôle de
// chaque outil et l'étape de l'illustration où il entre en jeu.
// Chaque texte est donné en français, puis en anglais.
export const skillGroups = [
  {
    id: 'apps',
    title: ['Je construis vos apps et vos logiciels', 'I build your apps and software'],
    desc: [
      'Des apps web, mobiles et des logiciels métier sur mesure, de la base de données à l’interface.',
      'Custom web apps, mobile apps and business software, from database to interface.',
    ],
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: ['affiche le planning', 'shows the schedule'], steps: [1] },
      { name: 'React', role: ['affiche l’app mobile', 'shows the mobile app'], steps: [2] },
      { name: 'NestJS', role: ['relie l’app au planning par une API', 'connects the app to the schedule through an API'], steps: [3] },
      { name: 'PostgreSQL', role: ['enregistre chaque réservation', 'saves every booking'], steps: [4] },
    ],
  },
  {
    id: 'agents',
    title: ['J’automatise vos tâches répétitives', 'I automate your repetitive tasks'],
    desc: [
      'Des devis et des réponses prêts à envoyer, à partir de vos demandes.',
      'Quotes and replies, ready to send, from the requests you receive.',
    ],
    lastStep: 3,
    tools: [
      { name: 'n8n', role: ['reçoit la demande', 'receives the request'], steps: [1] },
      { name: 'MCP', role: ['consulte l’agenda et les tarifs', 'checks the calendar and rates'], steps: [2] },
      { name: 'Claude', role: ['rédige le devis', 'writes the quote'], steps: [3] },
    ],
  },
  {
    id: 'ia',
    title: ['J’intègre l’IA à vos outils', 'I bring AI into your tools'],
    desc: [
      'Un assistant IA branché sur vos documents, pour vos équipes ou vos clients, avec la source de chaque réponse.',
      'An AI assistant connected to your documents, for your team or your customers, with the source for every answer.',
    ],
    lastStep: 4,
    tools: [
      { name: 'Next.js', role: ['affiche la conversation', 'shows the conversation'], steps: [1, 4] },
      { name: 'LangChain', role: ['retrouve le bon passage', 'finds the right passage'], steps: [2] },
      { name: 'OpenAI API', role: ['rédige la réponse et cite la source', 'writes the answer and cites the source'], steps: [3] },
    ],
  },
  {
    id: 'livraison',
    title: ['Je sécurise et je livre vos projets', 'I secure and ship your projects'],
    desc: [
      'Des déploiements sûrs et réguliers, avec contrôles de sécurité et tests automatiques.',
      'Safe, regular deployments, with security checks and automated tests.',
    ],
    lastStep: 5,
    tools: [
      { name: 'GitHub Actions', role: ['détecte la clé exposée', 'catches the exposed key'], steps: [2] },
      { name: 'Docker', role: ['teste dans un environnement isolé', 'tests in an isolated environment'], steps: [4] },
      { name: 'Vercel', role: ['déploie le projet', 'deploys the project'], steps: [5] },
    ],
  },
];
