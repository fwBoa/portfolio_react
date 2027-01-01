import { useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { FaEnvelope, FaGithub, FaLinkedin } from 'react-icons/fa';
import { useLang } from '../../hooks/useLang';
import { site } from '../../data/site';
import { legalSections, privacySections } from '../../data/legal';
import avatar from '../../assets/Img/avatarportfoliobackgroundremove.png';
import avatarWebp from '../../assets/Img/avatar.webp';
import FooterLegal from './FooterLegal';

/**
 * Pied de page du site, partagé par toutes les pages. C'est aussi la section
 * Contact (`#contact`) : l'email, GitHub et LinkedIn n'existent qu'ici.
 *
 * Il porte aussi l'accès aux mentions légales et à la politique de
 * confidentialité : ces informations doivent rester joignables depuis
 * n'importe quelle page (obligation LCEN art. 6-III), pas seulement depuis
 * l'accueil. Elles se déplient sous le pied de page (voir FooterLegal).
 */

const LEGAL = [
  { title: ['Confidentialité', 'Privacy'], sections: privacySections },
  { title: ['Mentions légales', 'Legal notice'], sections: legalSections },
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
  const [open, setOpen] = useState(null); // texte déplié : sa place dans LEGAL
  const buttons = useRef([]);

  const close = () => {
    buttons.current[open].focus({ preventScroll: true });
    setOpen(null);
  };

  return (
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
              {LEGAL.map(({ title }, n) => (
                <button
                  key={title[0]}
                  ref={(el) => {
                    buttons.current[n] = el;
                  }}
                  type="button"
                  aria-expanded={open === n}
                  aria-controls={open === n ? 'legal' : undefined}
                  onClick={() => setOpen(open === n ? null : n)}
                  className="foot-link"
                >
                  {t(...title)}
                </button>
              ))}
              <span className="py-3 text-white/85">© {new Date().getFullYear()}</span>
            </div>
          </nav>

          <AnimatePresence>
            {open !== null && (
              <FooterLegal
                id="legal"
                title={t(...LEGAL[open].title)}
                sections={LEGAL[open].sections}
                onClose={close}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
