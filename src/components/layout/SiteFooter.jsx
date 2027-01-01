import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaEnvelope, FaGithub, FaLinkedin, FaTimes } from 'react-icons/fa';
import useFocusTrap from '../../hooks/useFocusTrap';
import { useLang } from '../../hooks/useLang';
import { startLenis, stopLenis } from '../../lib/smooth-scroll';
import { site, LEGAL_LAST_UPDATED } from '../../data/site';
import { legalSections, privacySections } from '../../data/legal';
import avatar from '../../assets/Img/avatarportfoliobackgroundremove.png';
import avatarWebp from '../../assets/Img/avatar.webp';

/**
 * Pied de page du site, partagé par toutes les pages. C'est aussi la section
 * Contact (`#contact`) : l'email, GitHub et LinkedIn n'existent qu'ici.
 *
 * Il porte aussi l'accès aux mentions légales et à la politique de
 * confidentialité : ces informations doivent rester joignables depuis
 * n'importe quelle page (obligation LCEN art. 6-III), pas seulement depuis
 * l'accueil. Le pied de page et la modale forment donc un seul composant —
 * le bouton et ce qu'il ouvre ne peuvent pas se désynchroniser.
 */

const legalTabs = [
  { id: 'legal', label: ['Mentions légales', 'Legal notice'], sections: legalSections },
  { id: 'privacy', label: ['Confidentialité', 'Privacy'], sections: privacySections },
];

// Sur mobile, chaque contact a sa ligne : une cible large, facile au pouce.
const contactRows = [
  { label: 'Email', value: site.email, href: `mailto:${site.email}`, icon: FaEnvelope },
  { label: 'GitHub', value: site.githubLabel, href: site.github, icon: FaGithub, external: true },
  {
    label: 'LinkedIn',
    value: site.linkedinLabel.replace('linkedin.com/', ''),
    href: site.linkedin,
    icon: FaLinkedin,
    external: true,
  },
];

const SiteFooter = () => {
  const { t } = useLang();
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState('legal');
  // La modale se superpose à la page : le focus reste dedans tant qu'elle est
  // ouverte, et revient au bouton qui l'a ouverte ensuite.
  const modalRef = useFocusTrap(isOpen);

  const activeTab = legalTabs.find((tab) => tab.id === activeId) ?? legalTabs[0];

  // Fermeture au clavier + blocage du défilement d'arrière-plan
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stopLenis();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      startLenis();
    };
  }, [isOpen]);

  const openLegal = (tab) => {
    setActiveId(tab);
    setIsOpen(true);
  };

  return (
    <>
      <footer id="contact" className="site-foot bg-white text-os-text">
        <div className="site-container flex flex-col pt-20 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:pt-14">
          <h2 className="font-display text-4xl font-bold leading-[1.03] tracking-tight sm:pb-12 sm:text-5xl lg:pb-16 lg:text-6xl xl:text-7xl">
            {t('Travaillons', 'Let’s work')}
            <br />
            {t('ensemble.', 'together.')}
          </h2>
          {/* Le personnage du hero, caché derrière le bord du pied de page.
              Il se lève au survol ou au focus d'un lien (`.site-foot`,
              global.css) ; sans survol possible, il est déjà levé. */}
          <div className="foot-window mt-5 sm:mt-0" aria-hidden="true">
            <picture>
              <source srcSet={avatarWebp} type="image/webp" />
              <img src={avatar} alt="" width="320" height="480" loading="lazy" className="foot-avatar" />
            </picture>
          </div>
        </div>

        <div className="bg-os-text text-white">
          <div className="site-container pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-2 sm:pb-6 sm:pt-12 lg:pt-14">
            <ul className="sm:hidden">
              {contactRows.map((row) => (
                <li key={row.label} className="border-b border-white/20">
                  <a
                    href={row.href}
                    target={row.external ? '_blank' : undefined}
                    rel={row.external ? 'noopener noreferrer' : undefined}
                    className="foot-row flex items-center gap-3 py-4 min-[360px]:gap-4"
                  >
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-white/35">
                      <row.icon size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs text-white/85">{row.label}</span>
                      <span className="block whitespace-nowrap text-sm font-medium min-[360px]:text-base">
                        {row.value}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="foot-measure hidden sm:block">
              <a href={`mailto:${site.email}`} className="foot-mail">
                <span>{site.email}</span>
              </a>
            </div>

            <nav
              aria-label={t('Liens de pied de page', 'Footer links')}
              className="mt-3 flex text-[13px] sm:mt-8 sm:justify-between sm:text-sm lg:mt-10"
            >
              <div className="hidden gap-x-6 sm:flex">
                <a href={site.github} target="_blank" rel="noopener noreferrer" className="foot-link">
                  GitHub
                </a>
                <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="foot-link">
                  LinkedIn
                </a>
              </div>
              <div className="flex gap-x-4 sm:gap-x-6">
                <button type="button" onClick={() => openLegal('privacy')} className="foot-link">
                  {t('Confidentialité', 'Privacy')}
                </button>
                <button type="button" onClick={() => openLegal('legal')} className="foot-link">
                  {t('Mentions légales', 'Legal notice')}
                </button>
                <span className="py-3 text-white/85">© {new Date().getFullYear()}</span>
              </div>
            </nav>
          </div>
        </div>
      </footer>

      {/* ===== MODALE LÉGALE ===== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                key="legal-modal"
                className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 lg:p-10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <div
                  onClick={() => setIsOpen(false)}
                  className="absolute inset-0 bg-os-reading/35 backdrop-blur-sm"
                />
                {/* Centrage par flex, pas par `translate` : Framer écrit son
                    propre `transform` pour l'animation et écraserait la
                    translation Tailwind, décalant la modale hors écran. */}
                <motion.div
                  ref={modalRef}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 16 }}
                  transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="legal-modal-title"
                  className="relative flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-os-border bg-white shadow-[0_30px_80px_-30px_rgba(39,94,94,0.45)] sm:max-h-[85svh] lg:max-h-[80vh]"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-os-border px-4 py-3 sm:px-6 sm:py-4">
                    <h2 id="legal-modal-title" className="sr-only">
                      {t('Informations légales', 'Legal information')}
                    </h2>
                    <div
                      role="tablist"
                      aria-label={t('Informations légales', 'Legal information')}
                      className="flex items-center gap-1 rounded-full bg-os-surface p-1"
                    >
                      {legalTabs.map((tab) => {
                        const isActive = tab.id === activeId;
                        return (
                          <button
                            key={tab.id}
                            role="tab"
                            id={`legal-tab-${tab.id}`}
                            aria-selected={isActive}
                            aria-controls={`legal-panel-${tab.id}`}
                            onClick={() => setActiveId(tab.id)}
                            className={`min-h-9 rounded-full px-3 text-xs font-medium transition-colors duration-200 sm:px-4 sm:text-[13px] ${
                              isActive
                                ? 'bg-white text-os-text shadow-[0_2px_8px_-4px_rgba(39,94,94,0.35)]'
                                : 'text-os-body hover:text-os-text'
                            }`}
                          >
                            {t(...tab.label)}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-os-border text-os-body transition-colors duration-200 hover:border-os-text hover:text-os-text"
                      aria-label={t('Fermer', 'Close')}
                    >
                      <FaTimes size={13} aria-hidden="true" />
                    </button>
                  </div>

                  <div
                    id={`legal-panel-${activeTab.id}`}
                    role="tabpanel"
                    aria-labelledby={`legal-tab-${activeTab.id}`}
                    lang="fr" // ces textes n'existent qu'en français
                    className="flex-1 space-y-6 overflow-y-auto p-5 sm:space-y-8 sm:p-8"
                  >
                    {activeTab.sections.map((section) => (
                      <div key={section.title}>
                        <h3 className="mb-2 text-sm font-bold text-os-text sm:mb-3">
                          {section.title}
                        </h3>
                        <p className="whitespace-pre-line text-sm leading-[1.7] text-os-body">
                          {section.body}
                        </p>
                      </div>
                    ))}
                    <div className="border-t border-os-border pt-4">
                      <p className="text-xs text-os-body">
                        Dernière mise à jour : {LEGAL_LAST_UPDATED}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-os-border px-4 py-3 sm:px-6 sm:py-4">
                    {/* `hover:bg-os-reading` et non `hover:bg-os-muted` :
                        os-muted est clair (#6b9e9e), le libellé blanc dessus
                        tombait à 3.00:1 en survol. os-reading donne 7.37:1. */}
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="portfolio-action portfolio-action-primary"
                    >
                      {t('Fermer', 'Close')}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

export default SiteFooter;
