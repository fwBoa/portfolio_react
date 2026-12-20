import { createRef, useRef, useState } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  SiClaude,
  SiDocker,
  SiFigma,
  SiGit,
  SiLangchain,
  SiN8N,
  SiNextdotjs,
  SiNodedotjs,
  SiOpenai,
  SiPostgresql,
  SiPython,
  SiReact,
  SiSupabase,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
  SiVite,
} from 'react-icons/si';
import { LuWorkflow } from 'react-icons/lu';
import antigravityLogo from '../assets/logos/antigravity.svg';
import mcpLogo from '../assets/logos/modelcontextprotocol.svg';
import { skillGroups } from '../data/skills';

/**
 * Compétences — trois cartes empilées au fil du scroll vertical.
 *
 * Le même geste sert à toutes les tailles d'écran : chaque carte se colle
 * sous l'en-tête, la suivante monte par-dessus et la sortante recule
 * (échelle + légère teinte). Plus de carrousel horizontal sur mobile.
 *
 * Le CSS porte l'épinglage (`position: sticky`). Framer ne fait que dériver
 * l'échelle et la teinte de la carte sortante du défilement de la carte
 * suivante : deux valeurs liées au scroll, aucune animation par logo. Le
 * contenu reste visible sans JavaScript : aucune entrée ne part d'une
 * opacité nulle.
 */

const LOGOS = {
  React: { Icon: SiReact, color: '#61DAFB' },
  'Next.js': { Icon: SiNextdotjs, color: '#000000' },
  TypeScript: { Icon: SiTypescript, color: '#3178C6' },
  'Tailwind CSS': { Icon: SiTailwindcss, color: '#06B6D4' },
  'Node.js': { Icon: SiNodedotjs, color: '#5FA04E' },
  Vite: { Icon: SiVite, color: '#646CFF' },
  Python: { Icon: SiPython, color: '#3776AB' },
  LangChain: { Icon: SiLangchain, color: '#1C3C3C' },
  'OpenAI API': { Icon: SiOpenai, color: '#000000' },
  'Claude Code': { Icon: SiClaude, color: '#D97757' },
  Codex: { Icon: SiOpenai, color: '#000000' },
  Antigravity: { src: antigravityLogo },
  n8n: { Icon: SiN8N, color: '#EA4B71' },
  MCP: { src: mcpLogo },
  'Agentic Workflows': { Icon: LuWorkflow, color: '#2d6b6b' },
  Git: { Icon: SiGit, color: '#F05032' },
  Docker: { Icon: SiDocker, color: '#2496ED' },
  Figma: { Icon: SiFigma, color: '#F24E1E' },
  PostgreSQL: { Icon: SiPostgresql, color: '#4169E1' },
  Supabase: { Icon: SiSupabase, color: '#3FCF8E' },
  Vercel: { Icon: SiVercel, color: '#000000' },
};

const LogoIcon = ({ name }) => {
  const logo = LOGOS[name];

  if (!logo) return null;

  if (logo.src) {
    return (
      <img
        src={logo.src}
        alt=""
        width="18"
        height="18"
        className="h-[18px] w-[18px] object-contain"
      />
    );
  }

  const { Icon, color } = logo;
  return <Icon size={18} color={color} aria-hidden="true" />;
};

const LogoTile = ({ name }) => (
  <li className="flex min-w-0 items-center gap-2.5 text-[13px] font-medium leading-tight text-os-reading">
    <span
      data-logo-mark
      className="grid h-8 w-8 flex-none place-items-center rounded-[10px] border border-os-border bg-white"
    >
      <LogoIcon name={name} />
    </span>
    <span>{name}</span>
  </li>
);

const LogoGrid = ({ items }) => (
  <ul className="relative z-10 mt-5 grid grid-cols-2 gap-2.5 border-t border-os-border pt-5 sm:grid-cols-3 lg:grid-cols-6">
    {items.map((name) => (
      <LogoTile key={name} name={name} />
    ))}
  </ul>
);

const SkillCard = ({ category, cardRef, nextRef, expanded, onToggleExpand, paused }) => {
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

  // Une carte sans suivante, une carte dépliée (épinglage libéré) ou un
  // système qui demande moins de mouvement gardent un rendu fixe.
  const still = !nextRef || reduce || paused;
  const displayScale = still ? 1 : scale;
  const displayShade = still ? 0 : shade;

  return (
    <motion.article
      ref={cardRef}
      style={{ scale: displayScale }}
      className={`skill-card relative flex flex-col overflow-hidden rounded-[22px] border border-white/60 bg-white p-5 text-os-text shadow-[0_34px_70px_-46px_rgba(39,94,94,0.6)] sm:p-8 lg:px-10 lg:py-9 ${
        expanded ? 'is-expanded' : ''
      }`}
    >
      <span className="eyebrow relative z-10 text-os-body">{category.num}</span>
      <h3 className="relative z-10 mt-3 font-display text-[clamp(1.7rem,2.7vw,2.4rem)] font-bold leading-none tracking-[-0.04em] text-os-text">
        {category.title}
      </h3>
      <p
        id={`skill-desc-${category.num}`}
        className={`skill-desc relative z-10 mt-3.5 max-w-[74ch] text-[15px] leading-[1.7] text-os-body sm:text-[16px] sm:leading-[1.7] ${
          expanded ? 'is-expanded' : 'is-clamped'
        }`}
      >
        {category.desc}
      </p>

      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={expanded}
        aria-controls={`skill-desc-${category.num}`}
        className="skill-desc-toggle relative z-10 mt-1 inline-flex min-h-11 items-center gap-1.5 self-start text-[13px] font-medium text-os-text"
      >
        {expanded ? 'Réduire' : 'Lire la suite'}
        <span
          aria-hidden="true"
          className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        >
          ⌄
        </span>
      </button>

      <LogoGrid items={category.items} />

      {/* Teinte de recul : la carte recouverte s'assombrit très légèrement
          pendant que la suivante la chevauche. Décorative, sans interaction. */}
      <motion.span
        aria-hidden="true"
        style={{ opacity: displayShade }}
        className="pointer-events-none absolute inset-0 z-20 bg-os-text"
      />
    </motion.article>
  );
};

const SkillsSection = () => {
  const refs = useRef([]);
  // Sur mobile, une carte peut être dépliée ; une seule à la fois. Dès
  // qu'une carte l'est, l'épinglage de la pile est libéré (voir global.css)
  // pour que le texte complet défile normalement.
  const [expandedSkill, setExpandedSkill] = useState(null);

  if (refs.current.length === 0) {
    refs.current = skillGroups.map(() => createRef());
  }

  const paused = expandedSkill !== null;

  return (
    <section id="skills" className="relative bg-os-text text-white">
      <div className="site-container section-pad">
        <header className="section-head">
          <h2 className="section-title text-white">Compétences.</h2>
          <p className="max-w-[44ch] text-[15px] leading-[1.75] text-white/85 lg:max-w-none lg:justify-self-end lg:text-base">
            Trois terrains, une même exigence. Le détail reste à portée.
          </p>
        </header>

        <div className={`skills-stack ${paused ? 'has-expanded' : ''}`}>
          {skillGroups.map((category, index) => (
            <SkillCard
              key={category.num}
              category={category}
              cardRef={refs.current[index]}
              nextRef={refs.current[index + 1] || null}
              expanded={expandedSkill === index}
              paused={paused}
              onToggleExpand={() =>
                setExpandedSkill((current) => (current === index ? null : index))
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default SkillsSection;
