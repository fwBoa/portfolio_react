import Layout from '../components/layout/Layout';
import ProjectPage from '../components/projets/ProjectPage';

/** Page d'un projet : `/projets/lys`. */
const Projet = ({ project, next }) => (
  <Layout activeSection="projets" notesHref="/blog">
    <main id="main" tabIndex={-1} className="flex-1 bg-os-surface text-os-text focus:outline-none">
      <ProjectPage project={project} next={next} />
    </main>
  </Layout>
);

export default Projet;
