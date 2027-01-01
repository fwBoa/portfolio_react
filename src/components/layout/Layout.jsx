import LangSwitch from './LangSwitch';
import SiteHeaderFusion from './SiteHeaderFusion';
import SiteFooter from './SiteFooter';
import SmoothScroll from './SmoothScroll';
import useEdgeColor from '../../hooks/useEdgeColor';
import { useLang } from '../../hooks/useLang';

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
 * `projectsHref` et `notesHref` : sur l'accueil, ces entrées du menu mènent à
 * leur section ; ailleurs, à leur page.
 *
 * Le lien d'évitement est le premier élément focusable de la page. Sans lui, une
 * personne au clavier doit traverser le logo et les quatre entrées du menu à
 * chaque chargement avant d'atteindre le contenu — sur chaque page. Il est
 * masqué visuellement jusqu'à ce qu'il reçoive le focus.
 *
 * Sur ordinateur, FR / EN est en haut à droite et part avec la page. En dessous
 * de 1024 px, il est dans le menu.
 */
const Layout = ({
  children,
  activeSection = null,
  notesHref = '/#notes',
  projectsHref = '/projets',
}) => {
  useEdgeColor();
  const { t } = useLang();

  return (
    <div className="page flex min-h-screen flex-col text-os-text">
      <a href="#main" className="skip-link">
        {t('Aller au contenu', 'Skip to content')}
      </a>
      <SmoothScroll />
      <SiteHeaderFusion
        activeSection={activeSection}
        notesHref={notesHref}
        projectsHref={projectsHref}
      />
      <div className="site-container pointer-events-none absolute inset-x-0 top-[25px] z-40 hidden justify-end lg:flex">
        <LangSwitch />
      </div>
      {children}
      <SiteFooter />
    </div>
  );
};

export default Layout;
