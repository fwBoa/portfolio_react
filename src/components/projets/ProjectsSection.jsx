import { useCallback, useState } from 'react';
import { projects } from '../../data/projects';
import ProjectDrawer from './ProjectDrawer';
import ProjectList from './ProjectList';
import '../../styles/projets.css';

/** L'accueil montre les derniers projets, comme il montre les dernières notes. */
const LATEST = projects.slice(0, 3);

/**
 * Section Projets : un aperçu dans le fil de l'accueil, le classeur complet sur
 * /projets.
 *
 * À l'écran, une fiche n'a que son nom et son image. Les descriptions restent
 * dans le HTML pré-rendu, sous `<noscript>` : elles servent aux robots, et
 * remplacent le classeur quand WebGL manque.
 *
 * `full` vaut sur /projets : le titre y est le h1 de la page, et l'adresse suit
 * la fiche ouverte (/projets#lys) pour pouvoir l'envoyer.
 */
const ProjectsSection = ({ full = false }) => {
  const [textOnly, setTextOnly] = useState(false);
  const onUnavailable = useCallback(() => setTextOnly(true), []);
  const Heading = full ? 'h1' : 'h2';
  const items = full ? projects : LATEST;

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
              Projets.
            </Heading>
          </div>
          <ProjectList items={items} heading={full ? 'h2' : 'h3'} />
        </>
      ) : (
        <ProjectDrawer items={items} heading={Heading} full={full} onUnavailable={onUnavailable} />
      )}
      <noscript>
        <ProjectList items={items} heading={full ? 'h2' : 'h3'} />
      </noscript>
    </section>
  );
};

export default ProjectsSection;
