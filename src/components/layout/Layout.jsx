import SiteHeaderFusion from './SiteHeaderFusion';
import SiteFooter from './SiteFooter';
import SmoothScroll from './SmoothScroll';

/**
 * Ossature commune à toutes les pages.
 *
 * L'accueil, la liste des notes et chaque note partagent le même en-tête, le
 * même pied de page et le même fond : le blog se lit comme une partie du site,
 * pas comme une annexe. C'est aussi ce qui garantit que les mentions légales
 * sont joignables depuis n'importe quelle page.
 *
 * Le fond `os-bg` et la couleur de texte de base sont posés ici, une fois :
 * les pages se concentrent sur leur contenu.
 *
 * `notesHref` : sur l'accueil, l'entrée Notes du menu mène à sa section ;
 * ailleurs, à sa page.
 *
 * Le lien d'évitement est le premier élément focusable de la page. Sans lui, une
 * personne au clavier doit traverser le logo et les quatre entrées du menu à
 * chaque chargement avant d'atteindre le contenu — sur chaque page. Il est
 * masqué visuellement jusqu'à ce qu'il reçoive le focus.
 */
const Layout = ({
  children,
  activeSection = null,
  notesHref = '/#notes',
}) => (
  <div className="flex min-h-screen flex-col text-os-text">
    <a href="#main" className="skip-link">
      Aller au contenu
    </a>
    <SmoothScroll />
    <SiteHeaderFusion activeSection={activeSection} notesHref={notesHref} />
    {children}
    <SiteFooter />
  </div>
);

export default Layout;
