import { createRef, useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { skillGroups } from '../data/skills';

/**
 * Compétences — trois cartes empilées au fil du scroll vertical.
 *
 * Le même geste sert à toutes les tailles d'écran : chaque carte se colle
 * sous l'en-tête, la suivante monte par-dessus et la sortante recule
 * (échelle + légère teinte).
 *
 * Le CSS porte l'épinglage (`position: sticky`). Framer ne fait que dériver
 * l'échelle et la teinte de la carte sortante du défilement de la carte
 * suivante. Le contenu reste visible sans JavaScript : aucune entrée ne part
 * d'une opacité nulle.
 */
const SkillCard = ({ category, cardRef, nextRef }) => {
  const reduce = useReducedMotion();

  // La carte recule pendant que la suivante monte jusqu'à son point
  // d'épinglage : le repli accompagne toute la couverture, pas seulement
  // son début. Le décalage est lu sur la carte suivante, pas sur elle-même.
  const { scrollYProgress } = useScroll({
    target: nextRef || cardRef,
    offset: ['start 90%', 'start 12%'],
  });
  const scale = useTransform(scrollYProgress, [0, 0.3, 1], [1, 0.975, 0.93]);
  const shade = useTransform(scrollYProgress, [0, 1], [0, 0.09]);

  // Une carte sans suivante ou un système qui demande moins de mouvement
  // gardent un rendu fixe.
  const still = !nextRef || reduce;

  return (
    <motion.article
      ref={cardRef}
      style={{ scale: still ? 1 : scale }}
      className="skill-card relative flex flex-col overflow-hidden rounded-[22px] border border-white/60 bg-white p-5 text-os-text shadow-[0_34px_70px_-46px_rgba(39,94,94,0.6)] sm:p-8 lg:px-10 lg:py-9"
    >
      <span className="eyebrow text-os-body">{category.num}</span>
      <h3 className="mt-3 font-display text-[clamp(1.7rem,2.7vw,2.4rem)] font-bold leading-none tracking-[-0.04em] text-os-text">
        {category.title}
      </h3>
      <p className="mt-4 max-w-[62ch] text-pretty text-[16px] leading-[1.65] text-os-body sm:text-[18px]">
        {category.desc}
      </p>

      <ul className="mt-auto grid pt-6 sm:grid-cols-3 sm:gap-x-6 lg:pt-9">
        {category.items.map((name) => (
          <li
            key={name}
            className="border-t border-os-border py-3 text-[15px] last:pb-0 font-medium leading-snug text-os-text sm:pb-0 sm:pt-4"
          >
            {name}
          </li>
        ))}
      </ul>

      {/* Teinte de recul : la carte recouverte s'assombrit très légèrement
          pendant que la suivante la chevauche. Décorative, sans interaction. */}
      <motion.span
        aria-hidden="true"
        style={{ opacity: still ? 0 : shade }}
        className="pointer-events-none absolute inset-0 z-20 bg-os-text"
      />
    </motion.article>
  );
};

const SkillsSection = () => {
  const refs = useRef([]);

  if (refs.current.length === 0) {
    refs.current = skillGroups.map(() => createRef());
  }

  return (
    <section id="skills" className="relative bg-os-text text-white">
      <div className="site-container section-pad">
        <header className="section-head">
          <h2 className="section-title text-white">Compétences.</h2>
        </header>

        <div>
          {skillGroups.map((category, index) => (
            <SkillCard
              key={category.num}
              category={category}
              cardRef={refs.current[index]}
              nextRef={refs.current[index + 1] || null}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default SkillsSection;
