import { Router, Switch, Route } from 'wouter';
import { MotionConfig } from 'framer-motion';
import Home from './pages/Home';
import Blog from './pages/Blog';
import Article from './pages/Article';
import Projets from './pages/Projets';
import Projet from './pages/Projet';
import { Analytics } from '@vercel/analytics/react';
import { LangContext, readLang, useLang } from './hooks/useLang';

/**
 * Routes publiques du site.
 *
 * Le portfolio reste sur `/` — la page unique existante, inchangée.
 * Les projets vivent sur `/projets` : un classeur dont on tire les fiches. Ceux
 * qui ont une page l'ouvrent sur `/projets/:slug`.
 * Le blog vit sur `/blog` (liste des notes) et `/blog/:slug` (une note).
 * L'accueil et les projets existent aussi en anglais, sous `/en` (lib/lang.js).
 *
 * Les données de chaque page ne sont pas lues ici : elles sont résolues au
 * build (cf. scripts/prerender.mjs) puis injectées dans le HTML via
 * window.__POST_DATA__. L'application reçoit `data` en prop — au build par
 * le point d'entrée SSR, dans le navigateur via main.jsx. C'est ce qui
 * permet à l'hydratation de reproduire exactement le rendu initial, et au
 * bundle navigateur de ne jamais embarquer ni driver de base ni rendu
 * markdown.
 *
 * `ssrPath` est fourni au build : le routeur rend alors la page
 * correspondant à cette URL. Dans le navigateur, il est indéfini et le
 * routeur lit l'URL courante.
 *
 * Les liens entre pages sont des <a> classiques : chaque note est un
 * fichier statique distinct, la navigation recharge une page complète —
 * simple, sans état client à synchroniser.
 *
 * `MotionConfig reducedMotion="user"` : une seule ligne qui couvre les ~95
 * animations Framer du site. Quand le système demande moins de mouvement,
 * Framer désactive les animations de transform et de layout (déplacements,
 * rotations, translations) et ne conserve que les fondus d'opacité — qui ne
 * provoquent pas de trouble vestibulaire. C'est la seule façon d'atteindre
 * Framer : il écrit ses animations en styles inline via l'API Web Animations,
 * la règle CSS `prefers-reduced-motion` de global.css ne le touche pas.
 */
const App = ({ ssrPath, data = null }) => {
  const language = readLang((ssrPath ?? window.location.pathname).replace(/(.)\/$/, '$1'));
  const projects = language.t('/projets', '/projects');

  return (
    <LangContext value={language}>
      <MotionConfig reducedMotion="user">
        <Router ssrPath={ssrPath} base={language.t('', '/en')}>
          <Switch>
            <Route path="/">
              <Home posts={data?.posts} projects={data?.projects} />
            </Route>
            <Route path={projects}>
              <Projets projects={data?.projects} />
            </Route>
            <Route path={`${projects}/:slug`}>
              {(params) => {
                if (data?.project?.id !== params.slug) return <NotFound />;
                return <Projet project={data.project} next={data.next} />;
              }}
            </Route>
            <Route path="/blog">
              <Blog posts={data?.posts ?? []} />
            </Route>
            <Route path="/blog/:slug">
              {(params) => {
                if (!data?.post || data.post.slug !== params.slug) return <NotFound />;
                return <Article post={data.post} neighbours={data.neighbours} />;
              }}
            </Route>
            <Route>
              <NotFound />
            </Route>
          </Switch>
          <Analytics />
        </Router>
      </MotionConfig>
    </LangContext>
  );
};

/**
 * Page 404 du site, dans la charte. Le fichier public/404.html reste servi par
 * le hébergeur pour les chemins hors du domaine applicatif ; cette route
 * attrape les URL inconnues du routeur.
 */
const NotFound = () => {
  const { t, to } = useLang();
  return (
    <div className="min-h-screen bg-os-bg pt-20 text-os-text">
      <div className="site-container py-16 sm:py-24">
        <p className="eyebrow mb-5 block text-os-body">{t('Erreur 404', 'Error 404')}</p>
        <h1 className="mb-6 font-display text-4xl font-bold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
          {t('Cette page n’existe pas.', 'This page does not exist.')}
        </h1>
        <p className="mb-10 max-w-[60ch] text-base leading-[1.75] text-os-reading lg:text-lg">
          {t(
            'Le lien est peut-être obsolète, ou l’adresse mal saisie. Le portfolio, lui, est toujours en ligne.',
            'The link may be outdated, or the address mistyped. The portfolio is still online.',
          )}
        </p>
        <a href={to('/')} className="portfolio-action">
          {t('← Retour à l’accueil', '← Back to home')}
        </a>
      </div>
    </div>
  );
};

export default App;
