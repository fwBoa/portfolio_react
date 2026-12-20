import Layout from '../components/layout/Layout';
import BlogList from '../components/blog/BlogList';

/**
 * Page du blog : la liste des notes de veille.
 *
 * Elle passe par le même Layout que l'accueil — en-tête, pied de page,
 * accès aux mentions légales. C'est ce qui fait du blog une partie du site
 * et non une annexe à part.
 *
 * Aucun pied de page local : le Layout en fournit déjà un, et en dupliquer
 * un donnerait deux pieds de page sur la page. Le retour au portfolio est
 * porté par le logo de l'en-tête et par l'entrée « À propos » de la nav.
 */

const Blog = ({ posts }) => (
  <Layout activeSection="notes" notesHref="/blog">
    <main
      id="main"
      tabIndex={-1}
      className="flex-1 overflow-x-hidden bg-os-bg pt-20 text-os-text focus:outline-none"
    >
      <div className="site-container pb-20 pt-10 sm:pb-28 sm:pt-14 lg:pb-32 lg:pt-16">
        {/* En-tête du blog */}
        <header className="note-enter mb-10 sm:mb-14">
          <p className="eyebrow mb-5 block text-os-body">Notes de veille</p>
          <h1 className="section-title">Notes.</h1>
          <p className="mt-6 max-w-[56ch] text-base leading-[1.75] text-os-reading sm:text-lg">
            Ce que je vois dans mon métier : l&apos;automatisation IA, le
            développement web, et les constats tirés de projets réels.
            Une note à la fois, quand le sujet mérite d&apos;être écrit.
          </p>
        </header>

        {/* Liste des notes */}
        {posts.length === 0 ? (
          <p className="text-base leading-[1.75] text-os-reading">
            Aucune note pour l&apos;instant. Les premières arrivent bientôt.
          </p>
        ) : (
          <BlogList posts={posts} />
        )}
      </div>
    </main>
  </Layout>
);

export default Blog;
