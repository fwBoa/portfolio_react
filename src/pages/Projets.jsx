import Layout from '../components/layout/Layout';
import ProjectsSection from '../components/projets/ProjectsSection';

/**
 * Page des projets : le classeur complet, dont l'accueil montre un aperçu.
 * C'est elle qu'on envoie, et /projets#lys ouvre directement une fiche.
 */
const Projets = ({ projects = [] }) => (
  <Layout activeSection="projets" notesHref="/blog">
    <main
      id="main"
      tabIndex={-1}
      className="flex-1 bg-os-surface text-os-text focus:outline-none"
    >
      <ProjectsSection projects={projects} full />
    </main>
  </Layout>
);

export default Projets;
