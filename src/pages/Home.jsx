import Layout from '../components/layout/Layout';
import Face from '../components/Face';
import useScrollSpy from '../hooks/useScrollSpy';

/**
 * Sections de l'accueil, dans l'ordre où elles apparaissent.
 * Elles servent au repérage de la section active dans l'en-tête.
 */
const SECTION_IDS = ['about', 'skills', 'projets', 'notes', 'contact'];

const Home = ({ posts = [], projects = [] }) => {
  const activeSection = useScrollSpy(SECTION_IDS);

  return (
    <Layout activeSection={activeSection} projectsHref={projects.length > 0 ? '/#projets' : '/projets'}>
      <Face posts={posts} projects={projects} />
    </Layout>
  );
};

export default Home;
