import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LEGAL_LAST_UPDATED } from '../../data/site';
import { useLang } from '../../hooks/useLang';
import { scrollToY } from '../../lib/smooth-scroll';

/** Place laissée à l'en-tête fixe, en pixels. */
const HEADER = 92;

/** Les adresses web et l'email d'un texte deviennent des liens. */
const withLinks = (text) =>
  text.split(/(https?:\/\/\S+|[\w.]+@[\w.]+\w)/).map((part, n) => {
    if (n % 2 === 0) return part;
    if (part.includes('@')) return <a key={n} href={`mailto:${part}`}>{part}</a>;
    return (
      <a key={n} href={part} target="_blank" rel="noopener noreferrer">
        {part.replace(/^https?:\/\/(www\.)?/, '')}
      </a>
    );
  });

/** Un bloc par paragraphe ; les lignes en « — » forment une liste. */
const Block = ({ text }) => {
  const lines = text.split('\n');
  const items = lines.filter((line) => line.startsWith('— '));
  return (
    <>
      <p>{withLinks(lines.filter((line) => !items.includes(line)).join('\n'))}</p>
      {items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item}>{item.slice(2)}</li>
          ))}
        </ul>
      )}
    </>
  );
};

/**
 * Mentions légales ou confidentialité, dépliées sous le pied de page, qui reste
 * tel quel. On voit la liste des rubriques, et on ouvre celle qu'on veut lire.
 *
 * La page s'allonge d'un coup, sous l'écran : c'est le défilement qui révèle la
 * liste. À la fermeture, la hauteur se réduit et la page remonte avec elle.
 */
const FooterLegal = ({ id, title, sections, onClose }) => {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const panel = useRef(null);

  // Toute la liste à l'écran, avec le pied de page au-dessus. Si elle est plus
  // haute que l'écran, on commence par son titre.
  useEffect(() => {
    const { top, bottom } = panel.current.getBoundingClientRect();
    scrollToY(window.scrollY + Math.min(top - HEADER, bottom + 24 - window.innerHeight));
  }, [title]);

  return (
    <motion.section
      ref={panel}
      id={id}
      aria-labelledby={`${id}-title`}
      className="foot-legal"
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.4, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="foot-legal-grid">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{t('Mis à jour le', 'In French. Updated')} {t(...LEGAL_LAST_UPDATED)}</p>
          <button type="button" onClick={onClose} className="foot-link">
            {t('Fermer', 'Close')}
          </button>
        </div>
        <div key={title} lang="fr">
          {sections.map(({ title: name, rows, body }) => (
            <details key={name}>
              <summary>
                {name}
                <i aria-hidden="true" />
              </summary>
              <div className="foot-legal-text">
                {rows && (
                  <dl>
                    {rows.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{withLinks(value)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {body.split('\n\n').map((text) => (
                  <Block key={text} text={text} />
                ))}
              </div>
            </details>
          ))}
        </div>
      </div>
    </motion.section>
  );
};

export default FooterLegal;
