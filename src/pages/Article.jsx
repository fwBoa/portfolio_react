import Layout from '../components/layout/Layout';
import ShareNote from '../components/blog/ShareNote';
import { themeLabels } from '../lib/themes';

/**
 * Rendu d'une note.
 *
 * Le corps est du markdown déjà converti et assaini au build (cf.
 * scripts/prerender.mjs) : dangerouslySetInnerHTML est sûr ici par
 * construction, et le HTML reçu est exactement celui qui a été figé dans la
 * page. Les styles viennent de .article-body (global.css) — typographie de
 * lecture longue, distincte des styles d'interface.
 *
 * La page passe par le Layout partagé : en-tête, pied de page et mentions
 * légales sont ceux de tout le site.
 *
 * Les entrées utilisent l'animation CSS `.note-enter` plutôt que Framer
 * Motion. Ce n'est pas un détail de style : Framer écrit `opacity: 0` dans le
 * HTML figé au build, et le contenu ne réapparaît que si le JavaScript
 * s'exécute. Une note dont le titre et le corps resteraient invisibles pour un
 * lecteur sans JS — ou pour un robot qui n'exécute pas les scripts — manquerait
 * exactement son objectif.
 */

const fmtDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const Article = ({ post, neighbours }) => {
  const previous = neighbours?.previous ?? null;
  const next = neighbours?.next ?? null;

  return (
    <Layout activeSection="notes" notesHref="/blog">
      <main
        id="main"
        tabIndex={-1}
        className="flex-1 overflow-x-hidden bg-os-bg pt-20 text-os-text focus:outline-none"
      >
        <article className="site-container pb-20 pt-10 sm:pb-28 sm:pt-14 lg:pb-32">
          <div className="mx-auto max-w-[68ch]">
            {/* 1. Barre de retour */}
            <div className="note-enter mb-10 sm:mb-12">
              <a
                href="/blog"
                className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-os-reading transition-colors duration-200 hover:text-os-text"
              >
                <span
                  aria-hidden="true"
                  className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-x-0.5"
                >
                  ←
                </span>
                Toutes les notes
              </a>
            </div>

            {/* 2. En-tête de la note */}
            <header className="note-enter mb-10 sm:mb-12" style={{ animationDelay: '0.08s' }}>
              <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-os-body">
                <time
                  dateTime={new Date(post.published_at).toISOString()}
                  className="eyebrow"
                >
                  {fmtDate(post.published_at)}
                </time>
                {post.theme_slugs?.length > 0 && (
                  <span className="eyebrow">{themeLabels(post.theme_slugs).join(' · ')}</span>
                )}
                {post.reading_minutes && (
                  <span className="ml-auto text-[12px]">
                    {post.reading_minutes} min de lecture
                  </span>
                )}
              </div>

              <h1 className="font-display text-[clamp(2.1rem,4.8vw,3.4rem)] font-bold leading-[1.04] tracking-[-0.035em] text-os-text">
                {post.title}
              </h1>

              {post.summary && (
                <p className="mt-6 border-l-2 border-os-text pl-5 text-base leading-[1.7] text-os-body sm:mt-7 sm:pl-6 sm:text-lg">
                  {post.summary}
                </p>
              )}
            </header>

            {/* 4. Corps — la lecture longue, sans métaphore ni décoration.
                Pas d'animation d'entrée ici, contrairement au reste de la page :
                le corps est figé en HTML avec `opacity: 0` par Framer Motion, et
                il ne redevient visible que si le JavaScript s'exécute. Un lecteur
                sans JS verrait un article vide. Le texte est ce qui doit rester
                accessible dans tous les cas — il s'affiche donc d'emblée. */}
            <div
              className="article-body"
              dangerouslySetInnerHTML={{ __html: post.html }}
            />

            {/* 5. Partage — placé à la fin de la lecture, là où l'intention de
                transmettre apparaît. */}
            <div className="mt-14 border-t border-os-border pt-7">
              <ShareNote post={post} />
            </div>

            {/* 6. Pied — navigation entre notes */}
            <nav
              aria-label="Navigation entre notes"
              className="mt-10 grid grid-cols-1 gap-6 border-t border-os-border pt-7 sm:grid-cols-2 sm:gap-10"
            >
              <div>
                {previous && (
                  <a href={`/blog/${previous.slug}`} className="group block py-2">
                    <span className="eyebrow mb-2 block text-os-body">
                      Note précédente
                    </span>
                    <span className="block font-display text-lg font-bold leading-snug text-os-text transition-colors duration-200 group-hover:text-os-body sm:text-xl">
                      {previous.title}
                    </span>
                  </a>
                )}
              </div>
              <div className="sm:text-right">
                {next && (
                  <a href={`/blog/${next.slug}`} className="group block py-2">
                    <span className="eyebrow mb-2 block text-os-body">
                      Note suivante
                    </span>
                    <span className="block font-display text-lg font-bold leading-snug text-os-text transition-colors duration-200 group-hover:text-os-body sm:text-xl">
                      {next.title}
                    </span>
                  </a>
                )}
              </div>
            </nav>
          </div>
        </article>
      </main>
    </Layout>
  );
};

export default Article;
