import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, useSpring } from 'framer-motion';
import { FaDownload } from 'react-icons/fa';
import avatar from '../assets/Img/avatarportfoliobackgroundremove.png';
import avatarWebp from '../assets/Img/avatar.webp';
import { site } from '../data/site';
import { useLang } from '../hooks/useLang';
import SkillsSection from './competences/SkillsSection';
import NotesSection from './NotesSection';
import ProjectsSection from './projets/ProjectsSection';

/**
 * Chaque lettre est une balise distincte pour l'animation. Sans
 * `aria-hidden`, les lecteurs d'écran reçoivent une suite de lettres isolées
 * et peuvent épeler le nom ; le nom complet est fourni en `sr-only` par le h1.
 */
const AnimatedLetters = ({ text, className = '', delayOffset = 0 }) => (
  <span className={`${className} inline-block overflow-hidden whitespace-nowrap`} aria-hidden="true">
    {text.split('').map((char, i) => (
      <span
        key={`${char}-${i}`}
        className="hero-letter inline-block"
        style={{
          animationDelay: `${(i + delayOffset) * 0.022}s`,
          whiteSpace: char === ' ' ? 'pre' : undefined,
        }}
      >
        {char === ' ' ? ' ' : char}
      </span>
    ))}
  </span>
);

const Face = ({ posts = [], projects = [] }) => {
  const { t } = useLang();
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const rawAvatarY = useTransform(scrollY, [0, 800], [0, -50]);
  const avatarY = useSpring(rawAvatarY, { stiffness: 100, damping: 30, restDelta: 0.001 });

  // L'entrée du hero attend `load` (premier rendu effectif) et les polices :
  // déclenchée au montage, elle se terminait pendant que l'iPhone affichait
  // encore du blanc, et le visiteur ne voyait que le résultat final.
  // Le mouvement réduit est géré en CSS, qui garde un fondu sans translation.
  const [heroEnter, setHeroEnter] = useState(false);

  useEffect(() => {
    let frame = 0;

    const start = () => {
      frame = window.requestAnimationFrame(() => setHeroEnter(true));
    };
    const onLoad = () => document.fonts.ready.then(start, start);

    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  return (
    <main
      id="main"
      tabIndex={-1}
      className="bg-os-bg text-os-text pt-20 overflow-x-clip focus:outline-none"
    >
      {/* ===== HERO ===== */}
      <section
        id="about"
        className={`relative ${heroEnter ? 'hero-enter' : ''}`}
      >
        <div className="site-container relative pb-16 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-16">

          {/* Name + Avatar — un seul h1, ses deux lignes sont des spans.
              Sur ordinateur, le personnage a sa colonne à gauche du nom : il ne
              couvre aucune lettre. Tout est en `cqw`, donc l'ensemble remplit
              la grille et garde ses proportions à toutes les largeurs. */}
          <div className="relative lg:[container-type:inline-size]">
            <h1 className="text-center font-display text-[clamp(2.75rem,12vw,11.5rem)] font-bold leading-[0.82] tracking-[-0.04em] lg:pl-[15.1cqw] lg:text-[13.8cqw]">
              {/* Les lettres visuelles sont décoratives : le nom complet est
                  fourni ici, en un seul bloc, pour les lecteurs d'écran. */}
              <span className="sr-only">Jean-David Zamblezie</span>
              <span className="block">
                <AnimatedLetters text="Jean-David" />
              </span>

              <span className="flex flex-col lg:flex-row lg:items-end lg:justify-center gap-6 lg:gap-0 mt-2 sm:mt-3 lg:mt-0">
                <span className="block">
                  <AnimatedLetters text="Zamblezie" delayOffset={12} />
                </span>

                <motion.span
                  style={{ y: reduceMotion ? 0 : avatarY }}
                  className="lg:absolute lg:bottom-[-1rem] lg:left-[-1.85cqw] flex-shrink-0 self-center lg:self-auto mt-6 lg:mt-0 block"
                >
                  {/* Image décorative : le nom est déjà porté par le h1.
                      Elle reste visible dès le premier rendu (LCP), puis un
                      léger zoom CSS donne l'entrée sans la masquer. */}
                  <span className="hero-avatar-enter block">
                    <picture>
                      <source srcSet={avatarWebp} type="image/webp" />
                      <img
                        src={avatar}
                        alt=""
                        aria-hidden="true"
                        width="480"
                        height="720"
                        className="w-36 sm:w-44 md:w-52 lg:w-[21cqw] h-auto object-contain max-w-full"
                        loading="eager"
                        fetchPriority="high"
                      />
                    </picture>
                  </span>
                </motion.span>

                {/* Complète le h1 pour les moteurs de recherche et les lecteurs d'écran */}
                <span className="sr-only">
                  {' '}—{' '}
                  {t(
                    'Développeur web spécialisé en automatisation IA et ingénierie agentique',
                    'Web developer specialized in AI automation and agentic engineering',
                  )}
                </span>
              </span>
            </h1>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-6 sm:mt-14 md:flex-row md:items-center md:gap-8 lg:mt-20">
            <p className="max-w-md text-sm leading-relaxed text-os-reading sm:text-base lg:text-lg">
              Web Developer · AI Automation · Agentic Engineer
            </p>

            <a
              href={site.cv}
              download={site.cvFilename}
              className="portfolio-action portfolio-action-primary self-start md:self-auto"
            >
              {t('Télécharger le CV', 'Download CV (French)')}
              <FaDownload size={11} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* ===== SKILLS ===== */}
      <SkillsSection />

      {/* ===== PROJETS ===== */}
      {projects.length > 0 && <ProjectsSection projects={projects} />}

      {/* ===== NOTES ===== */}
      <NotesSection posts={posts} />
    </main>
  );
};

export default Face;
