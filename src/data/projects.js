/**
 * Projets présentés sur /projets, du plus récent au plus ancien.
 *
 * Source unique : la page, son HTML pré-rendu, les données structurées et
 * llms-full.txt lisent tous ce fichier. Il reste donc sans import d'image, que
 * les scripts Node ne sauraient pas charger (cf. components/projets/media.js).
 *
 * `line` est écrite au recto, `what` au verso : la seconde ne répète pas la
 * première. Tout vient du README de chaque projet.
 * `date` est celle du premier commit. N'y figurent que les
 * projets dont le dépôt est public.
 */
export const projects = [
  {
    id: 'lys',
    name: 'Lys',
    kind: 'Web 3D',
    date: 'Décembre 2026',
    tint: '#b3174a',
    ink: '#fff',
    line: 'Une fleur en points et en lignes, qu’on façonne dans le navigateur.',
    what: 'Chaque pétale est une grille plate que la carte graphique courbe en direct. On change d’espèce d’un clic, et on peut entrer dans la fleur.',
    tools: ['WebGL 2', 'GLSL', 'JavaScript'],
    url: 'https://fwboa.github.io/lys/',
    code: 'https://github.com/fwBoa/lys',
  },
  {
    id: 'regard',
    name: 'Regard',
    kind: 'Skill IA',
    date: 'Décembre 2026',
    tint: '#9fd8c6',
    ink: '#12302c',
    line: 'Un skill Blender qui regarde ce qu’il fabrique avant d’exporter.',
    what: 'À chaque étape, l’agent rend le modèle sous cinq angles et corrige ce qu’il voit. S’installe dans Claude Code, Codex, Cursor et OpenCode.',
    tools: ['Python', 'Blender', 'Three.js'],
    url: 'https://regard-3d.vercel.app/',
    code: 'https://github.com/fwBoa/regard',
  },
  {
    id: 'ollama',
    name: 'Ollama Buddy',
    kind: 'App macOS',
    date: 'Septembre 2026',
    tint: '#1d5a3e',
    ink: '#fff',
    line: 'Vos crédits Ollama Cloud, d’un coup d’œil dans la barre du Mac.',
    what: 'L’app lit les API officielles d’Ollama avec votre clé. Elle affiche les crédits restants, l’usage du jour et la date de renouvellement.',
    tools: ['Python', 'Swift', 'SQLite'],
    code: 'https://github.com/fwBoa/ollama-buddy',
  },
  {
    id: 'urbanflow',
    name: 'UrbanFlow',
    kind: 'Mobilité',
    date: 'Mai 2026',
    tint: '#1f7a8c',
    ink: '#fff',
    line: 'Les trajets en Île-de-France, en temps réel.',
    what: 'Métro, RER, bus, tram, Vélib’ et marche dans un même itinéraire. Le mode PMR ne garde que les arrêts et véhicules accessibles.',
    tools: ['Next.js', 'PostgreSQL', 'Docker'],
    url: 'https://urbanflow-mobility.fr/',
    code: 'https://github.com/fwBoa/Urbanflow',
  },
  {
    id: 'moski',
    name: 'Moski Fly',
    kind: 'Jeu',
    date: 'Janvier 2026',
    tint: '#8fcf6a',
    ink: '#17330a',
    line: 'Un jeu d’arcade en pixels, avec un classement mondial.',
    what: 'On fait voler Moski entre les tuyaux en ramassant des pièces et des diamants. Le décor change tous les 100 points.',
    tools: ['Next.js', 'Canvas', 'Firebase'],
    url: 'https://moski-fly.vercel.app',
    code: 'https://github.com/fwBoa/moski_fly',
  },
];
