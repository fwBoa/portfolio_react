/**
 * Notes — l'accueil montre les trois dernières notes publiées.
 *
 * Tant que la base n'en contient aucune, la section reste présente avec un
 * état vide assumé : le carnet existe, il n'a simplement rien publié encore.
 * Aucun faux contenu n'est injecté.
 *
 * L'entrée utilise `.note-enter` (CSS, global.css) et non Framer Motion. Le
 * HTML est figé au build : une animation Framer y laisse `opacity: 0`, et la
 * section resterait invisible pour qui n'exécute pas le JavaScript. En CSS,
 * l'animation part avec les images et le texte est lisible dans tous les cas.
 */

const fmtDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const NotesSection = ({ posts = [] }) => (
  <section id="notes" className="bg-os-bg text-os-text">
    <div className="site-container section-pad">
      <header className="section-head">
        <h2 className="section-title text-os-text">Notes.</h2>
        <p className="max-w-[44ch] text-[15px] leading-[1.75] text-os-body lg:max-w-none lg:justify-self-end lg:text-base">
          Ce que j&apos;apprends en construisant. Une note quand le sujet tient
          debout, pas un flux.
        </p>
      </header>

      <div className="note-enter" style={{ animationDelay: '0.08s' }}>
        {posts.length === 0 ? (
          <div className="grid gap-5 border-t border-os-border py-10 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] sm:items-end sm:gap-10">
            <p className="font-display text-[clamp(1.5rem,3vw,2.2rem)] font-bold leading-[1.05] tracking-[-0.04em] text-os-text">
              Le carnet est encore vide.
            </p>
            <p className="max-w-[42ch] text-sm leading-[1.75] text-os-body sm:justify-self-end sm:text-right">
              Les premières notes arrivent bientôt. Une note paraît quand le
              sujet tient debout, pas avant.
            </p>
          </div>
        ) : (
          <ol className="border-t border-os-border">
            {posts.map((post) => (
              <li key={post.slug} className="border-b border-os-border">
                <a
                  href={`/blog/${post.slug}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 py-6 sm:grid-cols-[140px_minmax(0,1fr)_24px] sm:items-baseline sm:gap-6 sm:py-7"
                >
                  <time
                    dateTime={new Date(post.published_at).toISOString()}
                    className="eyebrow col-span-2 text-os-body sm:col-span-1"
                  >
                    {fmtDate(post.published_at)}
                  </time>

                  <span className="min-w-0">
                    <span className="block font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-bold leading-[1.12] tracking-[-0.03em] text-os-text transition-colors duration-200 group-hover:text-os-body">
                      {post.title}
                    </span>
                    {post.summary && (
                      <span className="mt-2 block max-w-[68ch] text-[15px] leading-[1.7] text-os-body">
                        {post.summary}
                      </span>
                    )}
                  </span>

                  <span
                    aria-hidden="true"
                    className="text-lg text-os-text motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1"
                  >
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ol>
        )}

        <a href="/blog" className="portfolio-action mt-7">
          Toutes les notes
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  </section>
);

export default NotesSection;
