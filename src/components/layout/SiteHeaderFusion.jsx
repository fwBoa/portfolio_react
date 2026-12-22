import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

/** Logo : 32 px sur téléphone, 28 px dans sa pastille grise sur ordinateur. */
const Logo = () => (
  <span className="flex flex-none items-center justify-center lg:rounded-full lg:bg-os-surface/90">
    <picture>
      <source srcSet={logoWebp} type="image/webp" />
      <img src={logo} alt="" width="192" height="192" className="h-8 w-8 object-contain lg:h-7 lg:w-7" />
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
 * En-tête de la face publique : une capsule. Sur ordinateur, elle porte les
 * liens ; sous 1024 px, elle se déplie en carte.
 *
 * Ouverte, elle garde le focus (piège de focus) et le lien actif reste la seule
 * source de l'état `aria-current`.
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
      <div className="menu-veil lg:hidden" data-open={open ? '' : undefined} onClick={close} aria-hidden="true" />
      <header
        ref={drawerRef}
        className="fusion-header fixed z-50 lg:left-1/2 lg:right-auto lg:top-4 lg:w-max lg:-translate-x-1/2"
      >
        <div className="fusion-capsule flex w-full flex-wrap items-center gap-x-2 rounded-[29px] border border-os-text/10 bg-white py-1.5 pl-3.5 pr-1.5 shadow-[0_18px_50px_-34px_rgba(45,107,107,0.55)] lg:w-auto lg:flex-nowrap lg:rounded-full lg:border-os-text/15 lg:bg-white/80 lg:p-1.5 lg:backdrop-blur-lg lg:backdrop-saturate-150">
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
              setOpen(!open);
            }}
            aria-expanded={open}
            aria-controls="fusion-menu"
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="menu-button ml-auto grid h-11 w-11 flex-none place-items-center rounded-full bg-os-surface text-os-text lg:hidden"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>

          {/* La capsule se déplie : le menu reste dans le même objet. */}
          <div id="fusion-menu" className="menu-panel lg:hidden" data-open={open ? '' : undefined} inert={!open}>
            <div className="menu-inner">
              <nav aria-label="Navigation mobile">
                {NAV_LINKS.map((link, index) => (
                  <a
                    key={link.section}
                    href={ownHref[link.section] ?? link.href}
                    onClick={close}
                    aria-current={currentSection === link.section ? 'true' : undefined}
                    style={{ '--i': index }}
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <p className="menu-more">
                <a href={site.cv} download={site.cvFilename}>
                  CV
                </a>
                <a href={site.github} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </p>
            </div>
          </div>
        </div>
      </header>

    </>
  );
};

export default SiteHeaderFusion;
