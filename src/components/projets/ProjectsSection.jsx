import { useCallback, useState } from 'react';
import ProjectDrawer from './ProjectDrawer';
import ProjectList from './ProjectList';
import { useLang } from '../../hooks/useLang';
import '../../styles/projets.css';

/**
 * Section Projets : un aperçu dans le fil de l'accueil, le classeur complet sur
 * /projets.
 *
 * À l'écran, une fiche n'a que son nom et son image. Les descriptions restent
 * dans le HTML pré-rendu, sous `<noscript>` : elles servent aux robots, et
 * remplacent le classeur quand WebGL manque.
 *
 * `projects` vient de la page, qui l'a reçu du build : les premiers du classeur
 * sur l'accueil, tous sur /projets.
 *
 * `full` vaut sur /projets : le titre y est le h1 de la page, et l'adresse suit
 * la fiche ouverte (/projets#lys) pour pouvoir l'envoyer.
 */
const ProjectsSection = ({ projects, full = false }) => {
  const { t } = useLang();
  const [textOnly, setTextOnly] = useState(projects.length === 0);
  const onUnavailable = useCallback(() => setTextOnly(true), []);
  const Heading = full ? 'h1' : 'h2';

  return (
    <section
      id="projets"
      aria-labelledby="projets-title"
      className="pj-section bg-os-surface text-os-text"
    >
      {textOnly ? (
        <>
          <div className="site-container pt-28 sm:pt-32">
            <Heading id="projets-title" className="section-title">
              {t('Projets.', 'Projects.')}
            </Heading>
          </div>
          <ProjectList items={projects} heading={full ? 'h2' : 'h3'} />
        </>
      ) : (
        <ProjectDrawer items={projects} heading={Heading} full={full} onUnavailable={onUnavailable} />
      )}
      {!textOnly && (
        <noscript>
          <ProjectList items={projects} heading={full ? 'h2' : 'h3'} />
        </noscript>
      )}
    </section>
  );
};

export default ProjectsSection;
