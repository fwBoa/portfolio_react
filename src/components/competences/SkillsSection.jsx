import { createRef, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { skillGroups } from '../../data/skills';
import { useLang } from '../../hooks/useLang';
import Scene from './scenes';
import ToolLogo from './ToolLogo';
import { useSteps } from './useSteps';
import '../../styles/competences.css';

/** Dernier outil entré en jeu à cette étape. */
const toolAt = (tools, step) => {
  let current = null;
  let latest = 0;
  tools.forEach((tool) => {
    tool.steps.forEach((at) => {
      if (at <= step && at > latest) {
        current = tool.name;
        latest = at;
      }
    });
  });
  return current;
};

/**
 * Compétences — des cartes empilées au fil du scroll vertical.
 *
 * Chaque carte se colle sous l'en-tête, la suivante monte par-dessus et la
 * sortante recule (échelle + légère teinte). Le CSS porte l'épinglage
 * (`position: sticky`), Framer dérive l'échelle et la teinte du défilement.
 *
 * L'illustration avance seule quand la carte est visible et découverte.
 * Choisir un outil l'arrête sur l'étape où il travaille ; le choisir de
 * nouveau la relance.
 */
const SkillCard = ({ skill, cardRef, nextRef }) => {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const visible = useInView(cardRef, { amount: 0.35 });
  const [covered, setCovered] = useState(false);
  const [held, setHeld] = useState(null);
  const [pointed, setPointed] = useState(null);
  const [step, setStep] = useSteps(
    skill.lastStep,
    visible && !covered && !held && !reduce
  );
  // Le logo survolé, ou atteint au clavier, prend la place de l'outil en cours.
  const active = pointed ?? toolAt(skill.tools, step);

  // Le décalage est lu sur la carte suivante, pas sur elle-même : le repli
  // accompagne toute la couverture.
  const { scrollYProgress } = useScroll({
    target: nextRef || cardRef,
    offset: ['start 90%', 'start 12%'],
  });
  const scale = useTransform(scrollYProgress, [0, 0.3, 1], [1, 0.975, 0.93]);
  const shade = useTransform(scrollYProgress, [0, 1], [0, 0.09]);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    if (nextRef) setCovered(value > 0.7);
  });

  // Une carte sans suivante ou un système qui demande moins de mouvement
  // gardent un rendu fixe.
  const still = !nextRef || reduce;

  const choose = (tool) => {
    if (held === tool.name) {
      setHeld(null);
      return;
    }
    setHeld(tool.name);
    setStep(tool.steps[tool.steps.length - 1]);
  };

  return (
    <motion.article
      ref={cardRef}
      style={{ scale: still ? 1 : scale }}
      className="skill-card"
    >
      <div className="sk-text">
        <h3>{t(...skill.title)}</h3>
        <p>{t(...skill.desc)}</p>

        <ul
          className={`sk-tools ${step === skill.lastStep ? 'is-complete' : ''} ${active ? '' : 'is-idle'}`}
        >
          {skill.tools.map((tool) => (
            <li key={tool.name} className={active === tool.name ? 'is-active' : ''}>
              <button
                type="button"
                aria-pressed={held === tool.name}
                aria-label={`${tool.name} ${t(...tool.role)}`}
                onClick={() => choose(tool)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setPointed(tool.name);
                }}
                onPointerLeave={() => setPointed(null)}
                onFocus={(event) => {
                  if (event.target.matches(':focus-visible')) setPointed(tool.name);
                }}
                onBlur={() => setPointed(null)}
              >
                <ToolLogo name={tool.name} size={40} />
              </button>
              <span aria-hidden="true">
                <b>{tool.name}</b> {t(...tool.role)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Scene id={skill.id} step={step} />

      {/* Teinte de recul : décorative, sans interaction. */}
      <motion.span
        aria-hidden="true"
        style={{ opacity: still ? 0 : shade }}
        className="sk-shade"
      />
    </motion.article>
  );
};

const SkillsSection = () => {
  const { t } = useLang();
  const refs = useRef([]);

  if (refs.current.length === 0) {
    refs.current = skillGroups.map(() => createRef());
  }

  return (
    <section id="skills" className="relative bg-os-text text-white">
      <div className="site-container section-pad">
        <header className="section-head">
          <h2 className="section-title text-white">{t('Compétences.', 'Skills.')}</h2>
        </header>

        {skillGroups.map((skill, index) => (
          <SkillCard
            key={skill.id}
            skill={skill}
            cardRef={refs.current[index]}
            nextRef={refs.current[index + 1] || null}
          />
        ))}
      </div>
    </section>
  );
};

export default SkillsSection;
