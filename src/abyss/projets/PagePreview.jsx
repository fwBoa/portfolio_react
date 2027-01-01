import { useEffect, useRef, useState } from 'react';
import { marked } from 'marked';
import { ImmersionLayer } from '../../components/projets/ProjectImmersion';
import ProjectPage from '../../components/projets/ProjectPage';
import { LangContext, readLang } from '../../hooks/useLang';
import { pick } from '../../lib/lang';
import { inkFor, isFilled } from '../../lib/project-format';
import { pageImageUrl } from '../api';

/** Adresse du cadre d'aperçu : main.jsx y affiche `PreviewFrame` à la place de l'administration. */
export const PREVIEW_HASH = '#apercu';

const WIDTHS = [
  { label: 'Ordinateur', width: '100%' },
  { label: 'Téléphone', width: '390px' },
];

const TOGGLE =
  'min-h-11 rounded-lg px-3 text-sm text-os-body aria-pressed:bg-os-surface aria-pressed:text-os-text';

const LANGS = [
  { label: 'Français', lang: 'fr' },
  { label: 'English', lang: 'en' },
];

/** Ce que le build donnerait du projet, à partir de la saisie en cours. */
const toProject = ({ view, form, tools, image, index, count }, lang) => ({
  view,
  lang,
  id: '',
  name: form.name || 'Nom',
  tint: form.tint,
  ink: inkFor(form.tint),
  line: pick(form, 'line', lang),
  what: pick(form, 'what', lang),
  page: form.page.some(isFilled),
  url: form.url,
  code: form.code_url,
  date: pick(form, 'date_label', lang),
  tools,
  index,
  count,
  cover: { src: image?.src },
  image: {
    src: image?.src,
    top: Number(form.image_top),
    left: Number(form.image_left),
    full: form.image_full,
  },
  parts: form.page.filter(isFilled).map((part) => ({
    title: pick(part, 'title', lang),
    html: part.text && marked.parse(pick(part, 'text', lang)),
    images: part.images.map((item) => ({
      caption: pick(item, 'caption', lang),
      alt: pick(item, 'alt', lang),
      link: item.link,
      image: { src: pageImageUrl(item.hash) },
    })),
  })),
});

/** Contenu du cadre. Inerte : un lien cliqué par mégarde y chargerait un autre site. */
export const PreviewFrame = () => {
  const project = JSON.parse(window.name);
  return (
    <LangContext value={readLang(project.lang === 'en' ? '/en' : '/')}>
      <main inert className="relative min-h-screen bg-os-surface text-os-text">
        {project.view === 'screen' ? <ImmersionLayer project={project} /> : <ProjectPage project={project} />}
      </main>
    </LangContext>
  );
};

/**
 * Aperçu du projet : en plein écran (`view` : 'screen') ou sa page. Dessiné par le même code que le site.
 *
 * Un cadre à part et non un bloc : la mise en page dépend de la largeur de
 * l'écran. Les données passent par le nom du cadre, lu à son ouverture.
 */
const PagePreview = ({ onClose, ...content }) => {
  const dialog = useRef(null);
  const [width, setWidth] = useState(WIDTHS[0].width);
  const [lang, setLang] = useState('fr');
  // La saisie ne bouge pas tant que l'aperçu est ouvert.
  const data = JSON.stringify(toProject(content, lang));

  useEffect(() => dialog.current.showModal(), []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="Aperçu"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-os-border px-3 py-2 sm:px-5">
          {WIDTHS.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={width === item.width}
              onClick={() => setWidth(item.width)}
              className={`${TOGGLE} hidden sm:block`}
            >
              {item.label}
            </button>
          ))}
          <span className="hidden h-5 w-px bg-os-border sm:block" />
          {LANGS.map((item) => (
            <button
              key={item.lang}
              type="button"
              lang={item.lang}
              aria-pressed={lang === item.lang}
              onClick={() => setLang(item.lang)}
              className={TOGGLE}
            >
              {item.label}
            </button>
          ))}
          <button type="button" onClick={() => dialog.current.close()} className="portfolio-action ml-auto">
            Fermer
          </button>
        </div>
        <iframe
          // Le nom du cadre n'est lu qu'à l'ouverture : changer de langue en ouvre un autre.
          key={lang}
          title="Aperçu du projet"
          name={data}
          src={`/abyss/${PREVIEW_HASH}`}
          className="mx-auto min-h-0 max-w-full flex-1 border-x border-os-border"
          style={{ width }}
        />
      </div>
    </dialog>
  );
};

export default PagePreview;
