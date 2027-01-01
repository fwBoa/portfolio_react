import { useLang } from '../../hooks/useLang';

/**
 * Version texte des projets : tout le contenu des fiches, sans le classeur.
 *
 * Elle est servie aux robots et aux navigateurs sans JavaScript, et prend le
 * relais si la 3D ne peut pas démarrer. Le contenu ne dépend donc jamais de
 * WebGL.
 *
 * `heading` : h2 sur /projets, h3 sur l'accueil, où « Projets. » est déjà un h2.
 */
const ProjectList = ({ items, heading: Heading = 'h2' }) => {
  const { t, to } = useLang();

  return (
    <div className="site-container pb-20 pt-10 sm:pb-28">
      {items.length === 0 && (
        <p className="text-lg leading-[1.6] text-os-reading">{t('Aucun projet à montrer pour l’instant.', 'No projects to show yet.')}</p>
      )}
      {items.map((project) => (
        <article key={project.id} className="border-t border-os-border py-8 sm:py-10">
          <Heading className="pj-title text-3xl text-os-text sm:text-4xl">{project.name}</Heading>
          <p className="mt-2 text-lg leading-[1.6] text-os-reading">{project.line}</p>
          {project.what && (
            <p className="mt-4 max-w-[68ch] leading-[1.75] text-os-reading">{project.what}</p>
          )}
          <p className="mt-4 text-sm text-os-body">
            {[project.tools.join(', '), project.date].filter(Boolean).join('. ')}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-6">
            {project.page && (
              <a className="pj-link" href={to(`/projets/${project.id}`)}>
                {t('Découvrir', 'Discover')} {project.name}
              </a>
            )}
            {project.url && (
              <a className="pj-link" href={project.url} target="_blank" rel="noopener noreferrer">
                {t('Voir le projet ↗', 'Open the project ↗')}
              </a>
            )}
            {project.code && (
              <a className="pj-link" href={project.code} target="_blank" rel="noopener noreferrer">
                Code ↗
              </a>
            )}
          </p>
        </article>
      ))}
    </div>
  );
};

export default ProjectList;
