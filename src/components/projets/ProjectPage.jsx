import { columnsFor } from '../../lib/project-format';
import { useLang } from '../../hooks/useLang';
import { CARD } from './cardArt';
import '../../styles/projets.css';
import '../../styles/projet.css';

const percent = (part) => `${((part / CARD.w) * 100).toFixed(2)}%`;

/** L'onglet garde sur la page la place qu'il a dans le tiroir. */
const tabStyle = ({ tint, ink, index, count }) => ({
  '--tint': tint,
  '--ink': ink,
  '--tab-at': index / Math.max(1, count - 1), // 0 : à gauche, 1 : à droite
  '--tab-width': percent(CARD.tabW),
});

const outside = { target: '_blank', rel: 'noopener noreferrer' };

const Cover = ({ image, top, ...props }) => (
  <img
    className="pf-cover"
    {...image}
    sizes="(min-width: 1240px) 1144px, 100vw"
    alt=""
    style={{ objectPosition: `50% ${top * 100}%` }}
    {...props}
  />
);

/** Une image du corps, avec sa légende et son lien s'ils existent. */
const Picture = ({ image, caption, alt, link, columns }) => {
  // Sur téléphone : une image par ligne, deux, ou une suite qui défile (62 %).
  const small = { 1: '100vw', 2: '100vw', 3: '62vw', 5: '62vw' }[columns] ?? '50vw';
  const picture = (
    <img
      {...image}
      sizes={`(min-width: 860px) min(${Math.round(1144 / columns)}px, ${Math.round(92 / columns)}vw), ${small}`}
      alt={alt}
      loading="lazy"
    />
  );
  return (
    <figure>
      {link ? (
        <a href={link} aria-label={caption || alt || undefined} {...outside}>
          {picture}
        </a>
      ) : (
        picture
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
};

/**
 * Contenu de la page d'un projet : la fiche sortie du tiroir, en grand, puis ses
 * parties. L'administration s'en sert aussi pour son aperçu.
 *
 * Le titre de la page est l'onglet de la fiche. Tout en bas, la fiche suivante
 * dépasse, comme dans le classeur.
 *
 * `part.html` est le texte d'une partie, converti et assaini au build.
 */
const ProjectPage = ({ project, next }) => {
  const { t } = useLang();

  return (
    <>
      <article className="site-container pb-24 pt-24 sm:pb-32 sm:pt-28">
        <header>
          <div className="pf-card" data-main="" style={tabStyle(project)}>
            <h1 className="pf-tab">{project.name}</h1>
            <Cover image={project.cover} top={project.image.top} fetchPriority="high" />
          </div>

          <div className="pf-intro">
            <p className="pf-line">{project.line}</p>
            <div>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {project.url && (
                  <a className="portfolio-action portfolio-action-primary" href={project.url} {...outside}>
                    {t('Ouvrir', 'Open')} {project.name} ↗
                  </a>
                )}
                {project.code && (
                  <a className="pj-link" href={project.code} {...outside}>
                    Code ↗
                  </a>
                )}
              </p>
              <p className="mt-4 text-sm text-os-body">
                {[project.tools.join(', '), project.date].filter(Boolean).join('. ')}
              </p>
            </div>
          </div>
        </header>

        {project.parts.map(({ title, html, images }, index) => {
          const columns = columnsFor(images.length);
          return (
            <section key={index} className="pf-part">
              {title && <h2>{title}</h2>}
              {columns > 0 && (
                <div className="pf-row" data-columns={columns} style={{ '--cols': columns }}>
                  {images.map((image, n) => (
                    <Picture key={n} {...image} columns={columns} />
                  ))}
                </div>
              )}
              {html && <div className="article-body" dangerouslySetInnerHTML={{ __html: html }} />}
            </section>
          );
        })}
      </article>

      {next && (
        <nav aria-label={t('Projet suivant', 'Next project')} className="pf-next site-container">
          <a href={next.href} className="pf-card" style={tabStyle(next)}>
            <span className="pf-tab">
              <span className="sr-only">{t('Projet suivant : ', 'Next project: ')}</span>
              {next.name}
            </span>
            <Cover image={{ src: next.image.src }} top={next.image.top} loading="lazy" />
          </a>
        </nav>
      )}
    </>
  );
};

export default ProjectPage;
