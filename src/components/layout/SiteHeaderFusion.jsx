import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useFocusTrap from '../../hooks/useFocusTrap';
import { startLenis, stopLenis } from '../../lib/smooth-scroll';
import { site } from '../../data/site';
import logo from '../../assets/Img/logo.png';
import logoWebp from '../../assets/Img/logo.webp';

const NAV_LINKS = [
  { label: 'À propos', href: '/#about', section: 'about' },
  { label: 'Compétences', href: '/#skills', section: 'skills' },
  { label: 'Projets', href: '/projets', section: 'projets' },
  { label: 'Notes', href: '/blog', section: 'notes' },
  { label: 'Contact', href: '#contact', section: 'contact' },
];

/**
 * Logo du site. Trois contextes :
 * - capsule publique : 32 px sans pastille sur mobile, 28 px dans sa pastille
 *   grise sur desktop (inchangé) ;
 * - menu mobile plein écran (`onDark`) : pastille blanche de 40 px, le teal
 *   du logo serait illisible sur le fond teal.
 */
const Logo = ({ onDark = false }) => (
  <span
    className={`flex flex-none items-center justify-center ${
      onDark ? 'h-10 w-10 rounded-full bg-white' : 'lg:rounded-full lg:bg-os-surface/90'
    }`}
  >
    <picture>
      <source srcSet={logoWebp} type="image/webp" />
      <img
        src={logo}
        alt=""
        width="192"
        height="192"
        className={`object-contain ${onDark ? 'h-7 w-7' : 'h-8 w-8 lg:h-7 lg:w-7'}`}
      />
    </picture>
  </span>
);

/**
 * Pastille de navigation. Elle est montée seulement après l'hydratation :
 * sa largeur vient d'une mesure DOM, impossible à figer côté serveur. Le
 * rendu initial (serveur et client) n'a donc ni pastille ni libellé blanc,
 * ce qui évite toute divergence d'hydratation.
 */
const NavPill = ({ section, linkRefs }) => {
  const pillRef = useRef(null);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    const nav = pill?.parentElement;
    if (!pill || !nav) return;

    const update = () => {
      const target = linkRefs.current[section];
      if (!target) {
        pill.style.opacity = '0';
        return;
      }

      const linkRect = target.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      const first = !pill.dataset.ready;

      if (first) pill.style.transition = 'none';
      pill.style.width = `${linkRect.width}px`;
      pill.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
      pill.style.opacity = '1';

      if (first) {
        pill.dataset.ready = '1';
        requestAnimationFrame(() => {
          pill.style.transition = '';
        });
      }
    };

    update();
    window.addEventListener('resize', update);
    document.fonts?.ready.then(update).catch(() => {});

    return () => window.removeEventListener('resize', update);
  }, [section, linkRefs]);

  return <span ref={pillRef} aria-hidden="true" className="nav-pill" />;
};

/**
 * En-tête de la face publique — capsule en verre sur bureau, barre haute et
 * tiroir teal sous 1024 px.
 *
 * Le tiroir reprend le piège de focus du menu historique, et le lien actif
 * reste la seule source de l'état `aria-current`.
 */
const SiteHeaderFusion = ({
  activeSection = null,
  notesHref = '/#notes',
  projectsHref = '/projets',
}) => {
  const ownHref = { notes: notesHref, projets: projectsHref };
  const currentSection = activeSection;
  const [hovered, setHovered] = useState(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const linkRefs = useRef({});
  const drawerRef = useFocusTrap(open);

  const pillSection = hovered ?? currentSection;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onDesktop = () => {
      if (desktop.matches) setOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onDesktop);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stopLenis();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onDesktop);
      document.body.style.overflow = previousOverflow;
      startLenis();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className="fusion-header fixed z-50 lg:left-1/2 lg:right-auto lg:top-4 lg:w-max lg:-translate-x-1/2">
        <div className="fusion-capsule flex w-full items-center gap-2 rounded-full border border-os-text/10 bg-white py-1.5 pl-3.5 pr-1.5 shadow-[0_18px_50px_-34px_rgba(45,107,107,0.55)] lg:w-auto lg:border-os-text/15 lg:bg-white/80 lg:p-1.5 lg:backdrop-blur-lg lg:backdrop-saturate-150">
          <a
            href="/"
            aria-label="Accueil, Jean-David Zamblezie"
            className="flex min-w-0 flex-none items-center gap-2.5"
          >
            <Logo />
            {/* Nom court sous 380 px, nom complet au-dessus : le mot-symbole
                tient dans la capsule avec le bouton Menu dès 320 px. */}
            <span className="font-display text-[14px] font-bold leading-none tracking-[-0.02em] text-os-text min-[380px]:hidden">
              {site.firstName}
            </span>
            <span className="hidden font-display text-[14px] font-bold leading-none tracking-[-0.02em] text-os-text min-[380px]:inline lg:hidden">
              {site.name}
            </span>
          </a>

          <nav
            aria-label="Navigation principale"
            onMouseLeave={() => setHovered(null)}
            className="relative hidden items-center gap-0.5 p-0.5 lg:flex"
          >
            {mounted && <NavPill section={pillSection} linkRefs={linkRefs} />}

            {NAV_LINKS.map((link) => {
              const isPill = mounted && pillSection === link.section;
              const isActive = currentSection === link.section;

              return (
                <a
                  key={link.section}
                  ref={(el) => {
                    linkRefs.current[link.section] = el;
                  }}
                  href={ownHref[link.section] ?? link.href}
                  aria-current={isActive ? 'true' : undefined}
                  onMouseEnter={() => setHovered(link.section)}
                  onFocus={() => setHovered(link.section)}
                  onBlur={() => setHovered(null)}
                  className={`relative z-10 inline-flex h-11 items-center rounded-full px-3.5 font-display text-sm font-bold transition-colors duration-200 ${
                    isPill ? 'text-white' : 'text-os-reading hover:text-os-text'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setHovered(null);
              setOpen(true);
            }}
            aria-expanded={open}
            aria-controls="fusion-menu"
            aria-haspopup="dialog"
            aria-label="Ouvrir le menu"
            className="ml-auto inline-flex min-h-11 flex-none items-center gap-2 rounded-full bg-os-surface px-3.5 font-display text-[11px] font-bold uppercase tracking-[0.1em] text-os-text transition-colors duration-200 hover:bg-os-border/70 focus-visible:bg-os-text focus-visible:text-white focus-visible:outline-none lg:hidden"
          >
            <span>Menu</span>
            <span className="flex flex-col gap-[5px]" aria-hidden="true">
              <i className="block h-[1.5px] w-4 rounded-full bg-current" />
              <i className="block h-[1.5px] w-4 rounded-full bg-current" />
            </span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.aside
            key="fusion-menu"
            id="fusion-menu"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[9998] flex h-[100dvh] w-screen flex-col overflow-y-auto overflow-x-hidden overscroll-contain bg-os-text pl-[max(1.5rem,env(safe-area-inset-left,0px))] pr-[max(1.5rem,env(safe-area-inset-right,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.25rem+env(safe-area-inset-top,0px))] text-white lg:hidden"
          >
            <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col">
              <div className="flex flex-none items-center justify-between gap-4">
                <a
                  href="/"
                  onClick={close}
                  aria-label="Accueil, Jean-David Zamblezie"
                  className="flex items-center"
                >
                  <Logo onDark />
                </a>

                <button
                  type="button"
                  onClick={close}
                  aria-label="Fermer le menu"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-medium uppercase tracking-[0.12em] text-white transition-colors duration-200 hover:border-white/60 hover:bg-white/10"
                >
                  <span>Fermer</span>
                  <span aria-hidden="true" className="text-base leading-none">
                    ×
                  </span>
                </button>
              </div>

              <nav
                aria-label="Navigation mobile"
                className="mt-8 flex flex-1 flex-col justify-center sm:mt-10"
              >
                {NAV_LINKS.map((link, index) => {
                  const isActive = currentSection === link.section;

                  return (
                    <motion.a
                      key={link.section}
                      href={ownHref[link.section] ?? link.href}
                      onClick={close}
                      aria-current={isActive ? 'true' : undefined}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.1 + index * 0.055,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`group flex items-center justify-between gap-4 border-b border-white/15 py-[clamp(0.95rem,2.4svh,1.4rem)] font-display text-[clamp(2.1rem,9.5vw,3rem)] font-bold leading-[1.05] tracking-[-0.045em] transition-colors duration-200 first:border-t first:border-white/15 ${
                        isActive ? 'text-white' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <span>{link.label}</span>
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 flex-none rounded-full bg-white transition-transform duration-200 ${
                          isActive ? 'scale-100' : 'scale-0'
                        }`}
                      />
                    </motion.a>
                  );
                })}
              </nav>

              <div className="mt-8 flex-none border-t border-white/15 pt-6 sm:mt-10">
                <a
                  href={site.cv}
                  download={site.cvFilename}
                  className="inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-full bg-white px-5 text-sm font-medium text-os-text transition-colors duration-200 hover:bg-os-surface sm:w-auto sm:min-w-[260px]"
                >
                  Télécharger le CV
                  <span aria-hidden="true">↓</span>
                </a>

                <div className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <a
                    href={`mailto:${site.email}`}
                    className="inline-flex min-h-11 items-center break-all text-sm text-white/80 transition-colors duration-200 hover:text-white"
                  >
                    {site.email}
                  </a>
                  <div className="flex items-center gap-6">
                    <a
                      href={site.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-sm text-white/80 transition-colors duration-200 hover:text-white"
                    >
                      GitHub
                    </a>
                    <a
                      href={site.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-sm text-white/80 transition-colors duration-200 hover:text-white"
                    >
                      LinkedIn
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

export default SiteHeaderFusion;
