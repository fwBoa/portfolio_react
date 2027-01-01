/**
 * Génère llms-full.txt — la version markdown complète du portfolio,
 * destinée aux agents IA qui ne rendent pas le JavaScript.
 *
 * Le contenu est dérivé de src/data/ pour rester synchronisé avec le site :
 * une modification des compétences ou des coordonnées se propage automatiquement.
 *
 * Les notes et les projets sont lus depuis la base quand elle est joignable :
 * une note publiée doit être citable par un agent IA, pas seulement lisible
 * dans un navigateur. Si la base ne répond pas, le fichier est produit sans eux —
 * le build ne doit jamais échouer pour cette raison.
 *
 * Exécuté via `npm run build` (script prebuild).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { site } from '../src/data/site.js';
import { skillGroups } from '../src/data/skills.js';
import { listPublished } from '../src/lib/posts.js';
import { listOnSite } from '../src/lib/projects.js';
import { closePool } from '../src/lib/db.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const skills = skillGroups
  .map(
    // Le français vient en premier (voir skills.js).
    ({ title: [title], desc: [desc], tools }) => `### ${title}

${desc}

${tools.map(({ name, role: [role] }) => `- ${name} : ${role}`).join('\n')}`
  )
  .join('\n\n');

/**
 * Section « Notes » du fichier. Chaque note est présentée par ses métadonnées
 * et son résumé, avec un lien vers sa page : l'agent sait de quoi la note
 * parle sans avoir à charger la page entière.
 */
const notesSection = (posts) => {
  if (posts.length === 0) return '';

  // node-postgres renvoie les colonnes timestamptz en objets Date : on les
  // formate ici, la date brute n'ayant aucun sens pour un agent qui lit le
  // fichier.
  const fmtDate = (value) =>
    new Date(value).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  const entries = posts
    .map(
      (post) => `- **${post.title}**${
        post.theme ? ` · ${post.theme}` : ''
      } (${fmtDate(post.published_at)}${
        post.reading_minutes ? `, ${post.reading_minutes} min de lecture` : ''
      })
  ${post.summary ?? ''}
  ${site.url}/blog/${post.slug}`
    )
    .join('\n\n');

  return `## Notes

Notes de veille sur l'automatisation IA, le développement web et les constats
tirés de projets réels. ${posts.length} note${posts.length > 1 ? 's' : ''} publiée${
    posts.length > 1 ? 's' : ''
  }, de la plus récente à la plus ancienne.

${entries}`;
};

/** Section « Projets » : ce que montre la page /projets, texte compris. */
const projectsSection = (projects) => {
  if (projects.length === 0) return '';

  const entries = projects
    .map(({ card }) => {
      const facts = [
        card.tools.length > 0 && `Construit avec : ${card.tools.join(', ')}`,
        card.page && `Page : ${site.url}/projets/${card.id}`,
        card.url && `Projet : ${card.url}`,
        card.code && `Code : ${card.code}`,
      ].filter(Boolean);
      return `### ${card.name}${card.date ? ` (${card.date})` : ''}

${[card.line, card.what].filter(Boolean).join(' ')}

${facts.map((fact) => `- ${fact}`).join('\n')}`;
    })
    .join('\n\n');

  return `## Projets

Page : ${site.url}/projets

${entries}`;
};

/**
 * Lit une liste dans la base. En cas d'échec, sa section est omise : ce fichier
 * ne doit jamais faire échouer le build (le pré-rendu s'en charge).
 */
const read = async (label, list) => {
  try {
    return await list();
  } catch (error) {
    console.warn(`[llms] ${label} ignorés — ${String(error.message).split('\n')[0]}`);
    return [];
  }
};

const [posts, onSite] = await Promise.all([read('notes', listPublished), read('projets', listOnSite)]);
await closePool();
const notes = notesSection(posts);
const projects = projectsSection(onSite);

const content = `# ${site.name} — ${site.jobTitle}

> Portfolio de ${site.name}, développeur web basé à ${site.location}, spécialisé
> en automatisation IA et ingénierie agentique. Conçoit des sites et applications
> web sur mesure (React, Next.js, TypeScript) ainsi que des systèmes agentiques
> (Claude Code, Codex, MCP, n8n).

Source : ${site.url}/ — Contact : ${site.email}

## Profil

- Nom complet : ${site.name}
- Rôle : ${site.role}
- Titre : ${site.jobTitle}
- Localisation : ${site.location}
- Statut : disponible en alternance ou en freelance
- Expérience : 1+ an

## Compétences

${skills}

${projects ? `\n${projects}\n` : ''}${notes ? `\n${notes}\n` : ''}
## Contact

- Email : ${site.email}
- GitHub : ${site.github}
- LinkedIn : ${site.linkedin}
- Site : ${site.url}

## Informations complémentaires

- Version anglaise (accueil et projets) : ${site.url}/en
- CV au format PDF : ${site.url}${site.cv}
- Mentions légales et politique de confidentialité : accessibles depuis le pied
  de page. Le site ne collecte aucune donnée personnelle et n'utilise aucun cookie.
`;

writeFileSync(join(root, 'public', 'llms-full.txt'), content, 'utf8');

console.log(`llms-full.txt généré (${content.length} caractères)`);
