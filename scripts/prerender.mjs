/**
 * Pré-rendu du site dans dist/.
 *
 * Contexte : le site est une SPA React. Sans pré-rendu, le HTML servi ne
 * contient qu'un <div id="root"></div> vide. Googlebot exécute le JavaScript
 * et voit le contenu, mais les robots des IA (GPTBot, OAI-SearchBot,
 * PerplexityBot, ClaudeBot) ne le font pas : ils voient une page vide.
 *
 * Ce script rend chaque route en HTML au moment du build, puis écrit un fichier
 * par route. Le contenu devient ainsi lisible par tous les robots, sans
 * exécuter de JavaScript — y compris les articles du blog.
 *
 * Chaque route peut aussi porter ses propres métadonnées (titre, description,
 * canonical). Sans elles, toutes les pages partageraient celles de l'accueil,
 * ce que les moteurs interprètent comme du contenu dupliqué.
 *
 * En cas d'échec, le comportement dépend du contexte (voir `onFailure` plus
 * bas) : le build échoue franchement en intégration continue, et se contente
 * d'un avertissement en local, où l'absence de base de données est fréquente.
 */
import { build } from 'vite';
import { readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');

const log = (msg) => console.log(`[prerender] ${msg}`);

/**
 * Routes à figer. Chaque entrée produit un fichier :
 *   '/'          -> dist/index.html
 *   '/projets'   -> dist/projets/index.html
 *   '/projets/<slug>' -> dist/projets/<slug>/index.html, si le projet a une page
 *   '/blog'      -> dist/blog/index.html
 *   '/blog/<slug>' -> dist/blog/<slug>/index.html
 *
 * L'accueil et les projets ont aussi une version anglaise, sous /en
 * (cf. src/lib/lang.js) : /en, /en/projects, /en/projects/<slug>.
 *
 * Les routes du blog sont lues depuis la base : si la base est injoignable, on
 * retombe sur les routes statiques et le site reste déployable.
 */
import { listPublished, getPublishedBySlug, getNeighbours, listNoteRevs } from '../src/lib/posts.js';
import { themeLabels } from '../src/lib/themes.js';
import { listOnSite, readPageImages } from '../src/lib/projects.js';
import { hashOf, readSiteFile } from '../src/lib/files.js';
import { hasEnglish, pick, toEnglish } from '../src/lib/lang.js';
import { HOME_COUNT, imagesOf } from '../src/lib/project-format.js';
import { coverFiles, pageImage } from './project-images.mjs';
import { JSDOM } from 'jsdom';
import createDOMPurify from 'dompurify';
import { marked } from 'marked';
import { imageSize } from 'image-size';

/**
 * Rendu markdown → HTML assaini, exécuté uniquement au build.
 *
 * Un article est écrit par l'auteur mais transite par une base et, à terme,
 * par un back-office : il ne peut pas être inséré tel quel. DOMPurify
 * supprime scripts, gestionnaires d'événements et attributs dangereux.
 *
 * En Node, DOMPurify a besoin d'un DOM : jsdom le fournit. Le HTML produit
 * ici est injecté tel quel dans la page (et dans window.__POST_DATA__) —
 * le navigateur ne refait jamais ce travail, marked et DOMPurify ne
 * quittent donc pas le build.
 */
const domPurify = createDOMPurify(new JSDOM('').window);
const renderMarkdown = (markdown) => {
  // Un `h1` au début d'un article est presque toujours la reprise du titre :
  // la page en a déjà un (le sien). On le rétrograde en h2 pour garder un seul
  // h1 par page — sémantique HTML et référencement.
  const withShiftedHeading = (markdown ?? '').replace(
    /^\s*#\s+(.+)$/m,
    '## $1'
  );
  const html = domPurify.sanitize(marked.parse(withShiftedHeading), {
    ADD_ATTR: ['target'], // liens externes ouverts dans un nouvel onglet
    // `FORBID_TAGS` interdit la BALISE <style> ; il ne dit rien de l'ATTRIBUT
    // style="…", qui passait donc — vérifié en test. `FORBID_ATTR` ferme cette
    // voie : sans lui, une note pourrait imposer sa propre mise en forme, et
    // rien ne garantirait plus que deux articles se ressemblent.
    FORBID_TAGS: ['style'],
    FORBID_ATTR: ['style'],
  });
  return html.replace(/<img src="(\/[^"]+)"/g, prepareImage);
};

/**
 * Ajoute aux images du site leur largeur et leur hauteur : le navigateur
 * réserve la place avant de les charger, et le texte ne saute pas pendant la
 * lecture. Le markdown ne sait pas les écrire. Une image introuvable ou
 * illisible reste telle quelle.
 *
 * Elles attendent aussi qu'on s'en approche pour se charger, et laissent le
 * réseau au texte. Sauf celle qui ouvre la note : elle est déjà à l'écran.
 */
const OPENING = 600; // caractères de HTML

const prepareImage = (tag, src, offset) => {
  try {
    const { width, height } = imageSize(readFileSync(join(root, 'public', src)));
    const lazy = offset > OPENING ? ' loading="lazy"' : '';
    return `${tag} width="${width}" height="${height}"${lazy}`;
  } catch {
    return tag;
  }
};

/**
 * Résume une erreur de connexion en une ligne exploitable.
 *
 * Pourquoi ce n'est pas juste `error.message` : le 01/10/2026, le build
 * affichait « base injoignable () », sans aucune cause. Le diagnostic se
 * perdait exactement au moment où il servait le plus.
 *
 * Le driver WebSocket de Neon lève un `ErrorEvent` — ce n'est pas une Error,
 * et il n'a **aucun message**, même en descendant dans sa propriété `.error`
 * (vérifié : l'erreur imbriquée est un TypeError vide, lui aussi). Il n'y a
 * donc rien à afficher tel quel.
 *
 * On parcourt ce qui existe, puis on décrit la NATURE de l'échec : dire
 * « panne de transport » vaut mieux qu'un vide, parce que cela indique
 * immédiatement où chercher — le réseau, pas la requête ni le schéma.
 *
 * `AggregateError` (forme utilisée par `pg`, avec ses trois adresses Neon) est
 * traité aussi : son détail est dans `.errors`, pas dans `.message`.
 */
const describeError = (error, depth = 0) => {
  if (!error || depth > 3) return null;

  const message = String(error.message ?? '').split('\n')[0].trim();
  if (message) return message;

  const codes = [...new Set((error.errors ?? []).map((e) => e?.code).filter(Boolean))];
  if (codes.length > 0) return codes.join(', ');

  if (error.code) return error.code;

  // ErrorEvent : la cause réelle est imbriquée.
  if (error.error) {
    const nested = describeError(error.error, depth + 1);
    if (nested) return nested;
  }

  // Dernier recours, et il est utile : nommer le type d'échec.
  const nature = error.constructor?.name;
  if (nature === 'ErrorEvent') return 'panne de transport (WebSocket)';
  if (nature && nature !== 'Object') return `erreur sans message (${nature})`;

  return null;
};

const resolveRoutes = async () => {
  try {
    const [posts, noteRevs, projects, cv] = await Promise.all([
      listPublished(),
      listNoteRevs(),
      listOnSite(),
      readSiteFile('cv'),
    ]);
    const pages = projects.filter(({ card }) => card.page).map(({ card }) => `/projets/${card.id}`);
    const routes = ['/', '/projets', ...pages, '/blog', ...posts.map((post) => `/blog/${post.slug}`)];
    log(`${posts.length} article(s) et ${projects.length} projet(s) lus depuis la base.`);
    return { routes, posts, noteRevs, projects, cv };
  } catch (error) {
    const reason = describeError(error);

    // En intégration continue, une base injoignable fait échouer le build.
    //
    // Sans cela, le repli ci-dessous republierait le site sans ses articles :
    // les pages déjà en ligne disparaîtraient, à cause d'une panne passagère
    // et sans le moindre signal. Une publication qui échoue laisse la
    // précédente en ligne — c'est un résultat bien préférable.
    if (process.env.CI) {
      throw new Error(`base injoignable (${reason}) — publication interrompue`);
    }

    log(`base injoignable (${reason}) — pré-rendu du portfolio et de la liste du blog.`);
    return { routes: ['/', '/projets', '/blog'], posts: [], noteRevs: [], projects: [], cv: null };
  }
};

/**
 * Échappe une valeur destinée à un attribut HTML.
 */
const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Applique les métadonnées propres à une route sur le template de base.
 * Sans cela, chaque page hériterait du titre et de la description de l'accueil.
 */
const applyMeta = (html, meta) => {
  if (!meta) return html;
  let out = html;
  if (meta.lang === 'en') {
    out = out.replace('<html lang="fr">', '<html lang="en">').replace(
      '<meta property="og:locale" content="fr_FR"',
      '<meta property="og:locale" content="en_US"'
    );
  }
  if (meta.keywords) {
    out = out.replace(/<meta name="keywords" content="[^"]*"/, `<meta name="keywords" content="${escapeAttr(meta.keywords)}"`);
  }
  if (meta.title) {
    out = out.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(meta.title)}</title>`);
    out = out.replace(
      /<meta property="og:title" content="[^"]*"/,
      `<meta property="og:title" content="${escapeAttr(meta.title)}"`
    );
    out = out.replace(
      /<meta name="twitter:title" content="[^"]*"/,
      `<meta name="twitter:title" content="${escapeAttr(meta.title)}"`
    );
  }
  if (meta.description) {
    out = out.replace(
      /<meta name="description" content="[^"]*"/,
      `<meta name="description" content="${escapeAttr(meta.description)}"`
    );
    out = out.replace(
      /<meta property="og:description" content="[^"]*"/,
      `<meta property="og:description" content="${escapeAttr(meta.description)}"`
    );
    out = out.replace(
      /<meta name="twitter:description" content="[^"]*"/,
      `<meta name="twitter:description" content="${escapeAttr(meta.description)}"`
    );
  }
  if (meta.canonical) {
    out = out.replace(
      /<link rel="canonical" href="[^"]*"/,
      `<link rel="canonical" href="${escapeAttr(meta.canonical)}"`
    );
    out = out.replace(
      /<meta property="og:url" content="[^"]*"/,
      `<meta property="og:url" content="${escapeAttr(meta.canonical)}"`
    );
  }
  if (meta.ogImageAlt) {
    // Le texte alternatif du gabarit décrit l'image par défaut.
    for (const attribute of ['property="og:image:alt"', 'name="twitter:image:alt"']) {
      out = out.replace(
        new RegExp(`<meta ${attribute} content="[^"]*"`),
        () => `<meta ${attribute} content="${escapeAttr(meta.ogImageAlt)}"`
      );
    }
  }
  // Image de partage propre à la page.
  //
  // Sans ce bloc, une note qui déclare sa propre image serait ignorée : les
  // réseaux sociaux afficheraient l'image générique du site à la place. C'est
  // précisément ce qui se voit quand on partage un article.
  //
  // Les dimensions déclarées dans le gabarit sont retirées au passage : elles
  // décrivent l'image par défaut, pas celle-ci, et une dimension fausse fait
  // recadrer la carte de travers. Mieux vaut ne rien déclarer et laisser la
  // plateforme mesurer l'image qu'elle télécharge.
  if (meta.ogImage) {
    out = out.replace(
      /<meta property="og:image" content="[^"]*"/,
      `<meta property="og:image" content="${escapeAttr(meta.ogImage)}"`
    );
    out = out.replace(
      /<meta name="twitter:image" content="[^"]*"/,
      `<meta name="twitter:image" content="${escapeAttr(meta.ogImage)}"`
    );
    for (const attribute of ['og:image:width', 'og:image:height', 'og:image:type']) {
      out = out.replace(
        new RegExp(`\\s*<meta property="${attribute}" content="[^"]*"\\s*/?>`),
        ''
      );
    }
  }
  // Type Open Graph et métadonnées d'article.
  //
  // Le gabarit déclare `og:type=website`, ce qui est vrai pour l'accueil et la
  // liste du blog, mais faux pour une note : les plateformes de partage
  // n'affichent alors ni la date ni la section, et les moteurs perdent le
  // signal de fraîcheur. Les propriétés `article:*` n'ont de sens qu'avec
  // `og:type=article` — les deux vont donc ensemble.
  if (meta.type) {
    out = out.replace(
      /<meta property="og:type" content="[^"]*"/,
      () => `<meta property="og:type" content="${escapeAttr(meta.type)}"`
    );
  }
  if (meta.article) {
    const lines = [
      ['article:published_time', meta.article.publishedTime],
      ['article:modified_time', meta.article.modifiedTime],
      ['article:section', meta.article.section],
      ['article:author', meta.article.author],
    ]
      .filter(([, value]) => value)
      .map(
        ([property, value]) =>
          `\n    <meta property="${property}" content="${escapeAttr(value)}" />`
      )
      .join('');
    out = out.replace(
      /<meta property="og:type" content="[^"]*"\s*\/?>/,
      (match) => match + lines
    );
  }
  return out;
};

/** Réécrit les données structurées du gabarit. */
const editGraph = (html, change) =>
  html.replace(
    /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,
    (_, open, json, close) => {
      const data = JSON.parse(json);
      data['@graph'] = change(data['@graph']);
      return open + JSON.stringify(data).replace(/</g, '\\u003c') + close;
    }
  );

/**
 * Le gabarit décrit le site, l'auteur et la page d'accueil. Les autres pages
 * gardent les deux premiers, auxquels leurs propres données renvoient, mais pas
 * la fiche de l'accueil : chaque page annoncerait sinon être aussi la racine.
 */
const withoutHomePage = (html) =>
  editGraph(html, (nodes) => nodes.filter((node) => node['@type'] !== 'WebPage'));

/** Chaque page qui existe en deux langues annonce l'autre aux moteurs. */
const alternatesOf = (route) =>
  hasEnglish(route)
    ? [
        ['fr', `${SITE_URL}${route}`],
        ['en', `${SITE_URL}${toEnglish(route)}`],
        ['x-default', `${SITE_URL}${route}`],
      ]
    : [];

/** Textes anglais du gabarit : l'accueil est la seule page dont il porte les données. */
const HOME_EN = {
  title: 'Jean-David Zamblezie — Web Developer & AI Automation',
  description:
    'Web developer in Paris: web apps, mobile apps and business software, AI automation and integration, security and deployment.',
  ogImageAlt: 'Jean-David Zamblezie, web developer, AI automation and agentic engineering',
  keywords:
    'web developer, React, Next.js, TypeScript, TailwindCSS, portfolio, full stack, AI automation, Claude Code, Codex, MCP, n8n, agentic engineer',
};

const PERSON_EN = {
  jobTitle: 'Web Developer · Agentic Engineer',
  description: 'Web developer specialized in AI automation and agentic engineering.',
};

/** Les savoir-faire du gabarit ; les noms d'outils restent tels quels. */
const KNOWS_EN = {
  "Conception d'applications web": 'Web application design',
  'Applications mobiles': 'Mobile apps',
  'Logiciels métier': 'Business software',
  "Design d'interface": 'Interface design',
  'Développement full stack': 'Full stack development',
  "Intégration de l'IA": 'AI integration',
  'Automatisation IA': 'AI automation',
  'Ingénierie agentique': 'Agentic engineering',
  'Agents de code': 'Coding agents',
  Cybersécurité: 'Cybersecurity',
  'Tests automatisés': 'Automated testing',
  Déploiement: 'Deployment',
};

/** Le graphe du gabarit, pour une page anglaise. */
const inEnglish = (html) =>
  editGraph(html, (nodes) =>
    nodes.map((node) => {
      if (node['@type'] === 'Person') {
        return { ...node, ...PERSON_EN, knowsAbout: node.knowsAbout.map((name) => KNOWS_EN[name] ?? name) };
      }
      if (node['@type'] === 'WebSite') {
        return {
          ...node,
          description: 'Portfolio of a web developer specialized in AI automation and agentic engineering.',
          inLanguage: ['fr-FR', 'en-US'],
        };
      }
      return {
        ...node,
        '@id': `${SITE_URL}/en#webpage`,
        url: `${SITE_URL}/en`,
        name: HOME_EN.title,
        datePublished: '2027-01-01',
        inLanguage: 'en-US',
      };
    })
  );

/**
 * Métadonnées par route. L'accueil garde celles du template ; les pages du
 * blog les surchargent. Les articles utilisent leurs métadonnées d'auteur,
 * avec le titre de l'article en repli.
 */
const siteName = 'Jean-David Zamblezie';
const SITE_URL = 'https://zamblezie.fr';

/**
 * Titre d'onglet d'une note : le titre d'auteur, suivi du nom du site.
 *
 * Sans ce suffixe, les articles étaient les seules pages à ne pas porter le
 * nom du site — incohérent avec l'accueil et la liste du blog, et peu clair
 * dans un onglet ou une carte de partage. Le suffixe est omis si le titre le
 * contient déjà, pour ne pas l'afficher deux fois.
 */
const articleTitle = (post) => {
  const base = post.meta_title || post.title;
  return base.includes(siteName) ? base : `${base} — ${siteName}`;
};

/** Date ISO 8601 pour Open Graph, ou rien si la valeur est absente/invalide. */
const isoDate = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/** Section d'un article : ses thèmes, en libellés lisibles. */
const sectionFor = (post) => themeLabels(post.theme_slugs).join(', ') || undefined;

/** Les noms changent avec le classeur : la description les suit. */
const describeProjects = (cards, lang) => {
  const names = cards.map((card) => card.name).join(', ');
  if (lang === 'en') return `Projects by ${siteName}${names && `: ${names}`}. 3D web, apps and AI tools.`;
  return cards.length > 0
    ? `Les projets de ${siteName} : ${names}. Web 3D, applications et outils IA.`
    : `Les projets de ${siteName} : web 3D, applications et outils IA.`;
};

/** Phrase courte et description d'un projet, à la suite. */
const describeProject = (card) => [card.line, card.what].filter(Boolean).join(' ');

/** Fiche d'un projet dans la langue de la page. */
const cardIn = (project, lang) => (lang === 'en' ? project.cardEn : project.card);

/** Projet affiché par une route `/projets/<slug>`. */
const projectOf = (route, projects) =>
  projects.find(({ card }) => card.page && route === `/projets/${card.id}`);

const metaFor = (route, lang, postByRoute, projects) => {
  const english = lang === 'en';
  const canonical = `${SITE_URL}${english ? toEnglish(route) : route}`;
  const shown = projectOf(route, projects);
  if (route === '/') return english ? { ...HOME_EN, lang, canonical } : null;
  if (shown) {
    return {
      lang,
      title: `${shown.card.name} — ${siteName}`,
      description: describeProject(cardIn(shown, lang)),
      canonical,
      ogImage: `${SITE_URL}${shown.share}`,
      ogImageAlt: shown.card.name,
      keywords: english && HOME_EN.keywords,
    };
  }
  if (route === '/projets') {
    return {
      lang,
      title: english
        ? `3D web, apps and AI projects — ${siteName}`
        : `Projets web 3D, applications et IA — ${siteName}`,
      description: describeProjects(projects.map(({ card }) => card), lang),
      canonical,
      ogImage: `${SITE_URL}/og-projets.jpg?v=3`,
      ogImageAlt: english
        ? `${siteName}’s project filing cabinet, drawer open`
        : `Le classeur des projets de ${siteName}, tiroir ouvert`,
      keywords: english && HOME_EN.keywords,
    };
  }
  if (route === '/blog') {
    return {
      title: `Notes sur l'IA et le développement web — ${siteName}`,
      description:
        "Notes de veille sur l'automatisation IA, le développement web et les constats tirés de projets réels.",
      canonical: 'https://zamblezie.fr/blog',
    };
  }
  if (route.startsWith('/blog/')) {
    const slug = route.slice('/blog/'.length);
    const post = postByRoute.get(slug);
    if (!post) {
      return {
        title: `${slug} — Notes de ${siteName}`,
        description: 'Note de veille de Jean-David Zamblezie.',
        canonical: `https://zamblezie.fr${route}`,
      };
    }
    return {
      title: articleTitle(post),
      description: post.meta_description || post.summary || '',
      canonical: `https://zamblezie.fr${route}`,
      ogImage: post.og_image,
      ogImageAlt: post.og_image && post.title,
      type: 'article',
      article: {
        publishedTime: isoDate(post.published_at),
        modifiedTime: isoDate(post.updated_at || post.published_at),
        section: sectionFor(post),
        // Le profil de l'auteur : la page d'accueil, qui le décrit.
        author: `${SITE_URL}/`,
      },
    };
  }
  return null;
};

/** Chemin du fichier HTML correspondant à une adresse. */
const fileFor = (path) => join(distDir, path.replace(/^\//, ''), 'index.html');

/** Adresse complète d'une route, dans une langue. */
const addressOf = (route, lang) => `${SITE_URL}${lang === 'en' ? toEnglish(route) : route}`;

/** Un projet, pour les données structurées. */
const creativeWork = (card, lang) => ({
  '@type': 'CreativeWork',
  name: card.name,
  description: describeProject(card),
  url: card.page ? addressOf(`/projets/${card.id}`, lang) : (card.url ?? card.code),
  image: `${SITE_URL}${card.image.src}`,
  keywords: card.tools.join(', ') || undefined,
  creator: { '@id': `${SITE_URL}/#person` },
});

/**
 * Données structurées d'une page, au format schema.org.
 *
 * L'accueil porte déjà son graphe JSON-LD dans index.html (WebSite, WebPage,
 * Person) : on n'y touche pas. Ce sont les pages du blog qui ont besoin des
 * leurs — sans quoi un moteur voit une page de texte sans savoir qu'il s'agit
 * d'une liste d'articles ou d'un article daté et signé.
 *
 * `Blog` pour la liste, `BlogPosting` pour une note. BlogPosting plutôt que
 * `Article` : c'est le type attendu pour un billet daté, et il est mieux
 * compris des moteurs comme des moteurs de réponse.
 *
 * Le texte intégral n'est pas dupliqué dans le JSON-LD (`articleBody`) : la
 * page le contient déjà, et le répéter doublerait le poids de chaque fichier
 * pour un bénéfice nul.
 */
const jsonLdFor = (route, lang, postByRoute, posts, projects) => {
  const cards = projects.map((project) => cardIn(project, lang));
  const shown = projectOf(route, projects);
  const url = addressOf(route, lang);
  const projectsUrl = addressOf('/projets', lang);
  const inLanguage = lang === 'en' ? 'en-US' : 'fr-FR';
  const projectsName = lang === 'en' ? 'Projects' : 'Projets';
  if (shown) {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          ...creativeWork(cardIn(shown, lang), lang),
          '@id': `${url}#projet`,
          sameAs: [shown.card.url, shown.card.code].filter(Boolean),
          inLanguage,
          isPartOf: { '@id': `${projectsUrl}#page` },
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: projectsName, item: projectsUrl },
            { '@type': 'ListItem', position: 2, name: shown.card.name },
          ],
        },
      ],
    };
  }
  if (route === '/projets') {
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${url}#page`,
      url,
      name: `${projectsName} — ${siteName}`,
      description: describeProjects(cards, lang),
      inLanguage,
      author: { '@id': `${SITE_URL}/#person` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: cards.length,
        itemListElement: cards.map((project, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: creativeWork(project, lang),
        })),
      },
    };
  }

  if (route === '/blog') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      '@id': `${SITE_URL}/blog#blog`,
      url: `${SITE_URL}/blog`,
      name: `Notes — ${siteName}`,
      description:
        "Notes de veille sur l'automatisation IA, le développement web et les constats tirés de projets réels.",
      inLanguage: 'fr-FR',
      author: { '@id': `${SITE_URL}/#person` },
      publisher: { '@id': `${SITE_URL}/#person` },
      blogPost: posts.map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        url: `${SITE_URL}/blog/${post.slug}`,
        datePublished: post.published_at,
        description: post.summary || undefined,
      })),
    };
  }

  if (route.startsWith('/blog/')) {
    const post = postByRoute.get(route.slice('/blog/'.length));
    if (!post) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${SITE_URL}${route}#post`,
      url: `${SITE_URL}${route}`,
      headline: post.title,
      description: post.meta_description || post.summary || undefined,
      articleSection: sectionFor(post),
      datePublished: post.published_at,
      dateModified: post.updated_at || post.published_at,
      inLanguage: 'fr-FR',
      // Le nom et l'URL de l'image ne sont déclarés que s'il y en a une : un
      // og:image vide vaut moins que pas d'image du tout.
      image: post.og_image || undefined,
      author: { '@id': `${SITE_URL}/#person` },
      publisher: { '@id': `${SITE_URL}/#person` },
      isPartOf: { '@id': `${SITE_URL}/blog#blog` },
      mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}${route}` },
    };
  }

  // L'accueil apporte déjà son propre graphe dans le gabarit.
  return null;
};

/**
 * Sitemap du site, écrit dans dist/ (qui remplace public/ après le build).
 *
 * Il est produit ici, et non dans public/, parce que les notes n'existent
 * qu'au moment du build : elles viennent de la base. Un sitemap statique
 * dans public/ ignorerait tout article publié.
 *
 * `lastmod` n'est écrit que si la date est connue : celle de la note, et celle
 * du dernier changement pour les deux listes. La date du build changerait à chaque
 * publication sans que la page ait bougé, et un moteur finit par ignorer un
 * `lastmod` qui se trompe.
 */
const writeSitemap = (routes, postByRoute, projects) => {
  const updatedAt = (post) => isoDate(post.updated_at || post.published_at) ?? '';
  const latest = [...postByRoute.values()].map(updatedAt).sort().at(-1);
  const knownDates = {
    '/blog': latest,
    '/projets': projects.map((project) => isoDate(project.updatedAt)).sort().at(-1),
  };

  const entries = routes.flatMap((route) => {
    const isPost = route.startsWith('/blog/');
    const post = isPost ? postByRoute.get(route.slice('/blog/'.length)) : null;

    const priority = route === '/' ? '1.0' : isPost || route.startsWith('/projets/') ? '0.7' : '0.8';
    const lastmod = post
      ? updatedAt(post)
      : (knownDates[route] ?? isoDate(projectOf(route, projects)?.updatedAt));

    const alternates = alternatesOf(route);
    const addresses = hasEnglish(route) ? [route, toEnglish(route)] : [route];
    return addresses.map((path) =>
      [
        '  <url>',
        `    <loc>${SITE_URL}${path}</loc>`,
        ...alternates.map(
          ([code, href]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`
        ),
        ...(lastmod ? [`    <lastmod>${lastmod.slice(0, 10)}</lastmod>`] : []),
        `    <priority>${priority}</priority>`,
        '  </url>',
      ].join('\n')
    );
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');

  writeFileSync(join(distDir, 'sitemap.xml'), xml, 'utf8');
  log(`sitemap.xml — ${entries.length} URL(s)`);
};

try {
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error('dist/index.html introuvable — lancez `vite build` avant.');
  }

  const { routes, posts, noteRevs, projects, cv } = await resolveRoutes();
  // Images des projets, aux tailles des écrans : voir project-images.mjs.
  const files = [];
  const pictures = new Map();
  for (const project of projects) {
    const { files: written, ...cover } = await coverFiles(project);
    files.push(...written);
    Object.assign(project, cover);
  }
  for (const [hash, data] of await readPageImages(projects.flatMap(({ page }) => imagesOf(page)))) {
    const { files: written, image } = await pageImage(data, hash);
    files.push(...written);
    pictures.set(hash, image);
  }

  /** Page d'un projet, et la fiche qui suit dans le classeur. */
  const projectData = (shown, lang) => {
    const cards = projects.map((project) => cardIn(project, lang));
    const href = (route) => (lang === 'en' ? toEnglish(route) : route);
    const place = (index) => ({ ...cards[index], index, count: cards.length });
    const index = projects.indexOf(shown);
    const after = (index + 1) % cards.length;
    const next = cards[after];
    return {
      project: {
        ...place(index),
        cover: shown.cover,
        parts: shown.page.map((part) => ({
          title: pick(part, 'title', lang),
          html: part.text && renderMarkdown(pick(part, 'text', lang)),
          // Une image absente de la base ne laisse pas de trou dans la page.
          images: part.images
            .filter(({ hash }) => pictures.has(hash))
            .map((image) => ({
              caption: pick(image, 'caption', lang),
              alt: pick(image, 'alt', lang),
              link: image.link,
              image: pictures.get(image.hash),
            })),
        })),
      },
      next: after !== index && {
        ...place(after),
        href: href(next.page ? `/projets/${next.id}` : `/projets#${next.id}`),
      },
    };
  };

  // Données de chaque article, lues une fois : le contenu HTML (markdown
  // assaini au build, jamais dans le navigateur) et les voisins pour la
  // navigation précédent/suivant.
  const postByRoute = new Map();
  for (const route of routes) {
    if (!route.startsWith('/blog/')) continue;
    const slug = route.slice('/blog/'.length);
    const post = await getPublishedBySlug(slug);
    if (post) {
      post.html = renderMarkdown(post.content);
      post.neighbours = await getNeighbours(slug);
      postByRoute.set(slug, post);
    }
  }

  // Chaque page du blog embarque dans window.__POST_DATA__ exactement les
  // données dont elle a besoin : la liste pour /blog, l'article et ses
  // voisins pour /blog/<slug>. Les pages restent des fichiers statiques —
  // aucune requête de données au chargement, et l'hydratation reçoit les
  // mêmes données que le rendu initial, sans écart possible.
  // Le markdown brut est exclu de la sérialisation : seul le HTML assaini
  // voyage dans la page, le contenu source ne sert qu'au rendu initial.
  const dataFor = (route, lang) => {
    const cards = projects.map((project) => cardIn(project, lang));
    // L'accueil n'affiche que les trois dernières notes ; la page /blog garde
    // la liste complète. On évite ainsi d'embarquer l'archive dans le HTML de
    // la page d'accueil.
    if (route === '/') return { posts: posts.slice(0, 3), projects: cards.slice(0, HOME_COUNT) };
    if (route === '/projets') return { projects: cards };
    const shown = projectOf(route, projects);
    if (shown) return projectData(shown, lang);
    if (route === '/blog') return { posts };
    if (route.startsWith('/blog/')) {
      const stored = postByRoute.get(route.slice('/blog/'.length));
      if (!stored) return null;
      const { content, neighbours, ...post } = stored;
      return { post, neighbours };
    }
    return null;
  };

  rmSync(ssrDir, { recursive: true, force: true });

  log('compilation du bundle SSR…');
  await build({
    root,
    logLevel: 'warn',
    build: {
      ssr: 'src/entry-server.jsx',
      outDir: 'dist-ssr',
      emptyOutDir: true,
    },
  });

  const { render } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);
  const template = readFileSync(join(distDir, 'index.html'), 'utf8');
  const marker = '<div id="root"></div>';

  if (!template.includes(marker)) {
    throw new Error('Marqueur <div id="root"></div> introuvable dans dist/index.html.');
  }

  // Toutes les pages sont calculées AVANT d'en écrire une seule.
  //
  // Sans cette précaution, une erreur au milieu de la boucle laissait les
  // pages déjà écrites en place, avec les métadonnées de la route précédente
  // ou un contenu partiel : un état incohérent, pire qu'un échec franc.
  // Ici, soit toutes les pages sont écrites, soit aucune ne l'est — le
  // déploiement ne peut pas hériter d'un mélange.
  const pending = [];
  let total = 0;

  const pages = routes.flatMap((route) => [
    { route, lang: 'fr', path: route },
    ...(hasEnglish(route) ? [{ route, lang: 'en', path: toEnglish(route) }] : []),
  ]);

  for (const { route, lang, path } of pages) {
    const data = dataFor(route, lang);
    const appHtml = render(path, data);

    const meta = metaFor(route, lang, postByRoute, projects);

    // Les données de la page sont sérialisées dans le document. Le JSON est
    // échappé pour qu'une séquence `</script>` dans un article ne puisse pas
    // refermer la balise : c'est la contre-mesure standard de l'injection
    // dans un script inline.
    const dataScript = data
      ? `<script>window.__POST_DATA__=${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
      : '';

    // Données structurées : même échappement que ci-dessus, même raison.
    const jsonLd = jsonLdFor(route, lang, postByRoute, posts, projects);
    const jsonLdScript = jsonLd
      ? `\n    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
      : '';

    const alternates = alternatesOf(route)
      .map(([code, href]) => `\n    <link rel="alternate" hreflang="${code}" href="${href}" />`)
      .join('');

    const shell = lang === 'en' ? inEnglish(template) : template;
    const base = route === '/' ? shell : withoutHomePage(shell);
    const html = applyMeta(base, meta)
      .replace(marker, `<div id="root">${appHtml}</div>`)
      .replace('</head>', `${alternates}${dataScript}${jsonLdScript}</head>`);

    pending.push({ file: fileFor(path), html });
    total += appHtml.length;
    log(`${path.padEnd(30)} → ${Math.round(appHtml.length / 1024)} Ko`);
  }

  for (const { file, html } of pending) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html, 'utf8');
  }

  mkdirSync(join(distDir, 'projets', 'img'), { recursive: true });
  for (const { file, data } of files) writeFileSync(join(distDir, file), data);

  // Vite a copié le CV du dépôt (public/cv.pdf) : celui de la base le remplace.
  const cvFile = join(distDir, 'cv.pdf');
  if (cv) writeFileSync(cvFile, cv);

  // Ce que montre cette version du site. L'administration le compare à la base
  // pour savoir ce qui est vraiment en ligne.
  writeFileSync(
    join(distDir, 'etat.json'),
    JSON.stringify({
      projects: projects.map(({ card, rev }) => ({ slug: card.id, rev })),
      notes: noteRevs,
      cv: hashOf(readFileSync(cvFile)),
    })
  );

  writeSitemap(routes, postByRoute, projects);

  log(`${pages.length} page(s) pré-rendue(s), ${Math.round(total / 1024)} Ko de contenu au total.`);
  rmSync(ssrDir, { recursive: true, force: true });
} catch (error) {
  rmSync(ssrDir, { recursive: true, force: true });
  log(`ÉCHEC — ${error.message}`);
  log('Le pré-rendu est obligatoire : le HTML servi sans lui serait vide pour les robots.');

  // En intégration continue, on échoue franchement.
  //
  // Auparavant, cette erreur était avalée et le build se poursuivait : un
  // échec de pré-rendu déployait un site dont le blog avait disparu, sans
  // aucun signal. Personne ne s'en apercevait avant de regarder la page.
  //
  // En local, on se contente d'un avertissement : lancer le build sans base
  // de données joignable est un cas normal, et casser le build pour cela
  // serait pénible sans rien protéger.
  //
  // `CI` est la variable que GitHub Actions et Vercel positionnent d'eux-mêmes.
  if (process.env.CI) {
    process.exit(1);
  }
  console.warn('[prerender] build local : on continue, le site sera déployé sans pré-rendu.');
}
