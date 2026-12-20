import { FaArrowRight } from 'react-icons/fa';
import { themeLabels } from '../../lib/themes';

/**
 * Liste du blog : mêmes lignes que la section Notes de l'accueil — date à
 * gauche, titre et résumé au centre, flèche à droite — pour que la liste
 * complète se lise comme la continuation de l'accueil, sans frise décorative.
 *
 * L'entrée en cascade est faite en CSS (`.note-enter`, global.css) plutôt
 * qu'avec Framer Motion. La raison n'est pas esthétique : Framer écrit
 * `opacity: 0` dans le HTML figé au build, et le contenu ne redevient visible
 * que si le JavaScript s'exécute. Une liste de notes dont la raison d'être est
 * d'être lue par les moteurs et les agents ne peut pas dépendre de ça. En CSS,
 * l'animation part avec les images, sans JS.
 */

const fmtDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const BlogList = ({ posts }) => {
  return (
    <ol className="border-t border-os-border">
      {posts.map((post, index) => (
        <li
          key={post.slug}
          className="note-enter border-b border-os-border"
          // Le décalage est calculé depuis la position : l'entrée en cascade
          // est ainsi portée par la donnée, pas par un ordre déclaré à la main.
          style={{ animationDelay: `${0.06 * index + 0.05}s` }}
        >
          <a
            href={`/blog/${post.slug}`}
            className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 py-7 sm:grid-cols-[140px_minmax(0,1fr)_24px] sm:items-baseline sm:gap-6 sm:py-8"
          >
            {/* Métadonnées de la note */}
            <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-span-1 sm:flex-col sm:items-start sm:gap-1.5">
              <time
                dateTime={new Date(post.published_at).toISOString()}
                className="eyebrow text-os-body"
              >
                {fmtDate(post.published_at)}
              </time>
              {post.theme_slugs?.length > 0 && (
                <span className="eyebrow text-os-body">
                  {themeLabels(post.theme_slugs).join(' · ')}
                </span>
              )}
              {post.reading_minutes && (
                <span className="text-[12px] text-os-body">
                  {post.reading_minutes} min
                </span>
              )}
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-bold leading-[1.12] tracking-[-0.03em] text-os-text transition-colors duration-200 group-hover:text-os-body">
                {post.title}
              </h2>

              {post.summary && (
                <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.7] text-os-body">
                  {post.summary}
                </p>
              )}

              <span className="mt-4 inline-flex items-center gap-2 text-[12px] font-medium text-os-text">
                Lire la note
                <FaArrowRight
                  size={10}
                  className="motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </div>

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
  );
};

export default BlogList;
