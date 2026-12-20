import { useState, useEffect } from 'react';

/**
 * Repère la section visible pendant le défilement.
 *
 * L'en-tête est partagé par toutes les pages, mais les sections qu'il met en
 * évidence (`#about`, `#skills`, `#contact`) n'existent que sur l'accueil.
 * Le calcul reste donc dans la page, qui sait ce qu'elle contient, et
 * l'en-tête se contente de recevoir la valeur.
 *
 * On parcourt les sections de la fin vers le début et on retient la dernière
 * dont le haut est passé au-dessus du seuil : c'est la section courante.
 * En bas de page, c'est toujours la dernière : le pied de page (`#contact`) est
 * plus court que l'écran, son haut n'atteint jamais le seuil.
 *
 * Deux précautions, qui font toute la différence en défilement rapide :
 *
 * 1. Les positions sont mesurées à l'installation, puis seulement quand la
 *    fenêtre ou la page change de taille. La version précédente lisait `element.offsetTop` à
 *    chaque événement de défilement — soit une lecture de mise en page forcée
 *    par frame, le navigateur devant recalculer la géométrie pour répondre.
 *
 *    Les hauteurs changent après le premier rendu (polices, détails dépliés) :
 *    un `ResizeObserver` sur la page redonne alors une mesure juste.
 *
 * 2. L'état n'est réécrit que lorsque la section **change**. La version
 *    précédente réécrivait la valeur à chaque frame : React écartait le rendu
 *    pour une valeur identique, mais il fallait tout de même passer par sa
 *    mécanique de mise à jour à chaque événement.
 *
 * @param {string[]} ids        Identifiants des sections à surveiller.
 * @param {number}   [offset]   Marge sous l'en-tête, en pixels.
 * @returns {string|null}       Identifiant de la section active.
 */
export function useScrollSpy(ids, offset = 150) {
  const [activeId, setActiveId] = useState(ids[0] ?? null);

  // La liste est recréée à chaque rendu ; on la fige pour ne pas relancer
  // l'écouteur à chaque fois.
  const key = ids.join('|');

  useEffect(() => {
    const idList = key.split('|');
    let tops = [];
    let bottom = Infinity;

    const measure = () => {
      tops = idList
        .map((id) => {
          const element = document.getElementById(id);
          return element ? { id, top: element.offsetTop } : null;
        })
        .filter(Boolean);
      bottom = document.documentElement.scrollHeight - window.innerHeight - 2;
    };

    // Retenu hors du rendu : c'est la comparaison qui évite la mise à jour.
    let current = null;

    const update = () => {
      if (tops.length === 0) return;

      const scrollPos = window.scrollY + offset;
      let i = tops.length - 1;
      if (window.scrollY < bottom) {
        while (i > 0 && tops[i].top > scrollPos) i--;
      }
      const found = tops[i].id;

      if (found !== current) {
        current = found;
        setActiveId(found);
      }
    };

    const onResize = () => {
      measure();
      update();
    };

    measure();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // La page change de hauteur quand les polices arrivent ou qu'un détail se
    // déplie : les sections se déplacent, on remesure.
    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);

    update();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', onResize);
    };
  }, [key, offset]);

  return activeId;
}

export default useScrollSpy;
