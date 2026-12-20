import { useEffect, useRef, useState } from 'react';
import { paintCard } from '../../components/projets/cardArt';
import { inkFor } from '../../lib/project-format';
import '../../styles/projets.css';

/** Image vide : la fiche garde sa couleur en attendant la vraie. */
const blank = () => Object.assign(document.createElement('canvas'), { width: 16, height: 10 });

/**
 * Aperçu d'une fiche, dessiné par le même code que le site : l'image, le
 * cadrage et l'onglet sont exactement ceux du classeur.
 */
const CardPreview = ({ name, tint, image, top, index, count }) => {
  const holder = useRef(null);
  const [fontReady, setFontReady] = useState(false);

  useEffect(() => {
    let active = true;
    document.fonts.load('700 58px Archivo').finally(() => active && setFontReady(true));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const art = paintCard({
      project: { name: name || 'Nom', tint, ink: inkFor(tint), image: { top } },
      image: image ?? blank(),
      index,
      count,
      width: 1040,
    });
    art.className = 'block h-auto w-full drop-shadow-[0_10px_14px_rgba(18,48,44,0.18)]';
    holder.current.replaceChildren(art);
  }, [name, tint, image, top, index, count, fontReady]);

  return (
    <div className="rounded-xl bg-os-surface p-5 sm:p-6">
      <div ref={holder} role="img" aria-label={`Aperçu de la fiche ${name}`} />
    </div>
  );
};

export default CardPreview;
