import { useEffect } from 'react';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/**
 * Couleur des bords de l'écran, sur téléphone.
 *
 * Depuis iOS 26, Safari ignore `theme-color`. Il peint la barre d'état, et ce
 * qui apparaît quand on tire la page au-delà de sa fin, avec le fond de `body`.
 * Blanc, il faisait une bande au-dessus des sections vertes et sous le pied de
 * page. Il suit donc la section en haut de l'écran, puis le pied de page quand
 * on arrive en bas. Il n'y a qu'une couleur pour les deux bords.
 *
 * Le fond de `body` ne se voit nulle part ailleurs : chaque section a le sien.
 */
export function useEdgeColor() {
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return undefined;

    const { body } = document;
    const foot = document.querySelector('.site-foot > :last-child');
    const areas = [...document.querySelectorAll('#main, #main > section, .site-foot'), foot];
    const atTop = new Set();
    let atEnd = false;

    const paint = () => {
      const colors = (atEnd ? [foot] : areas.filter((area) => atTop.has(area)))
        .map((area) => getComputedStyle(area).backgroundColor)
        .filter((color) => color !== TRANSPARENT);
      // La dernière est la plus précise : la section, et non `main` qui la contient.
      if (colors.length > 0) body.style.backgroundColor = colors.at(-1);
    };

    // Une ligne en haut de l'écran : on ne réagit qu'au passage d'une section.
    const top = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) atTop.add(target);
          else atTop.delete(target);
        }
        paint();
      },
      { rootMargin: '0px 0px -99.9% 0px' },
    );
    for (const area of areas) top.observe(area);

    const end = new IntersectionObserver(
      ([entry]) => {
        atEnd = entry.intersectionRatio >= 0.98;
        paint();
      },
      { threshold: [0, 0.98] },
    );
    end.observe(foot);

    return () => {
      top.disconnect();
      end.disconnect();
      body.style.backgroundColor = '';
    };
  }, []);
}

export default useEdgeColor;
