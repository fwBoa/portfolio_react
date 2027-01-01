import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { startLenis, stopLenis } from '../../lib/smooth-scroll';
import { useLang } from '../../hooks/useLang';
import Icon from './Icon';
import '../../styles/immersion.css';

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const WHOLE = 'inset(0px 0px 0px 0px round 0px)';
const outside = { target: '_blank', rel: 'noopener noreferrer' };

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Couleurs de l'écran : celles de l'onglet, sauf si l'image le remplit. */
const colorsOf = ({ tint, ink, image }) => ({
  '--tint': image.full ? '#000' : tint,
  '--ink': image.full ? '#fff' : ink,
});

const clipOf = (rect) =>
  `inset(${rect.top}px ${window.innerWidth - rect.right}px ${window.innerHeight - rect.bottom}px ${rect.left}px round 14px)`;

const placeOf = (rect) => ({
  left: `${rect.left}px`,
  top: `${rect.top}px`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
});

/**
 * Fait passer l'image d'un cadre à un autre. Elle quitte la mise en page le
 * temps du trajet : ses proportions changent, une simple échelle la déformerait.
 */
function travel(image, from, to, options) {
  Object.assign(image.style, { position: 'fixed', minHeight: 0, ...placeOf(to) });
  return image.animate([placeOf(from), placeOf(to)], options);
}

const settle = (image) => {
  for (const property of ['position', 'min-height', 'left', 'top', 'width', 'height'])
    image.style.removeProperty(property);
};

/**
 * Un projet en plein écran.
 *
 * `from` : la fiche dont il sort. Sans elle, il arrive par le côté (`side`).
 * `leaving` : la fiche où il rentre ; `onGone` est appelé une fois rangé.
 */
export const ImmersionLayer = ({ project, from, side = 0, leaving, onGone }) => {
  const { t, to } = useLang();
  const layerRef = useRef(null);
  const mediaRef = useRef(null);
  const imageRef = useRef(null);
  const { image } = project;
  const words = project.name.split(' ');

  useLayoutEffect(() => {
    const [layer, media, picture] = [layerRef.current, mediaRef.current, imageRef.current];
    const options = { duration: reducedMotion() ? 0 : 720, easing: EASE };

    if (from) {
      const trip = travel(picture, from, media.getBoundingClientRect(), options);
      trip.finished.then(() => settle(picture), () => {});
      layer.animate([{ clipPath: clipOf(from) }, { clipPath: WHOLE }], options);
    } else if (side) {
      const start = side > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      layer.animate([{ clipPath: start }, { clipPath: 'inset(0)' }], options);
      picture.animate([{ transform: `translateX(${side * 22}vw)` }, { transform: 'none' }], options);
    }

    // La fiche suffit pendant le mouvement ; la grande image prend le relais.
    if (!image.large) return undefined;
    const large = new Image();
    large.src = image.large;
    large.decode().then(
      () => {
        if (picture.isConnected) picture.src = image.large;
      },
      () => {},
    );
    return () => {
      large.src = '';
    };
    // L'entrée ne se joue qu'une fois, depuis la fiche de départ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!leaving) return;
    const options = { duration: reducedMotion() ? 0 : 560, easing: EASE, fill: 'forwards' };
    travel(imageRef.current, mediaRef.current.getBoundingClientRect(), leaving, options);
    layerRef.current
      .animate([{ clipPath: WHOLE }, { clipPath: clipOf(leaving) }], options)
      .finished.then(onGone, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <div
      ref={layerRef}
      className="im-layer"
      data-full={image.full ? '' : undefined}
      data-leaving={leaving ? '' : undefined}
      style={{ ...colorsOf(project), '--letters': Math.max(...words.map((word) => word.length)) }}
    >
      <h2 className="im-name">{project.name}</h2>
      <div className="im-about">
        <p className="im-line">{project.line}</p>
        {project.what && <p>{project.what}</p>}
        <p className="im-links">
          {project.page && <a href={to(`/projets/${project.id}`)}>{t('Découvrir', 'Discover')}</a>}
          {project.url && (
            <a href={project.url} {...outside}>
              {t('Ouvrir', 'Open')}
            </a>
          )}
          {project.code && (
            <a href={project.code} {...outside}>
              Code
            </a>
          )}
        </p>
      </div>
      <div ref={mediaRef} className="im-media">
        <img
          ref={imageRef}
          src={image.src}
          alt=""
          style={{ objectPosition: `${(image.left ?? 0.5) * 100}% ${image.top * 100}%` }}
        />
      </div>
    </div>
  );
};

/**
 * Le projet choisi remplit l'écran : la fiche grandit depuis le classeur, et y
 * retourne. On passe au suivant du doigt, au clavier ou avec les flèches.
 *
 * `cardRect` donne la place de la fiche au moment voulu. `onLeave(index)` pose
 * la bonne fiche dessous avant le retour, puis `onClose` rend la main.
 *
 * L'ouverture ajoute une entrée à l'historique : le geste « retour » du
 * téléphone ferme le projet au lieu de quitter la page.
 */
const ProjectImmersion = ({ items, index, cardRect, onStep, onLeave, onClose }) => {
  const { t } = useLang();
  const [layers, setLayers] = useState(() => [{ key: 0, index, from: cardRect() }]);
  const [leaving, setLeaving] = useState(null);
  const count = useRef(1);
  const closeRef = useRef(null);
  const start = useRef(null);
  const closing = useRef(false);
  const top = layers.at(-1);
  const project = items[top.index];

  const step = (side) => {
    if (closing.current || items.length < 2) return;
    const next = (top.index + side + items.length) % items.length;
    // La couche d'avant reste dessous, le temps que la nouvelle la recouvre.
    setLayers((prev) => [...prev.slice(-1), { key: count.current++, index: next, side }]);
    onStep(next);
  };

  const leave = useRef(null);
  useEffect(() => {
    leave.current = async () => {
      if (closing.current) return;
      closing.current = true;
      await onLeave(top.index);
      setLayers((prev) => prev.slice(-1));
      setLeaving(cardRect());
    };
  });

  useEffect(() => {
    const page = document.getElementById('root');
    const { body, documentElement: root } = document;
    const edge = body.style.backgroundColor;
    const onBack = () => leave.current();

    // Déjà posée si la page a été rechargée avec un projet ouvert.
    if (!window.history.state?.project)
      window.history.pushState({ ...window.history.state, project: true }, '');
    window.addEventListener('popstate', onBack);
    stopLenis();
    root.style.overflow = 'hidden';
    page.inert = true;
    closeRef.current.focus({ preventScroll: true, focusVisible: false });
    return () => {
      window.removeEventListener('popstate', onBack);
      startLenis();
      root.style.overflow = '';
      page.inert = false;
      body.style.backgroundColor = edge;
    };
  }, []);

  // Safari peint ses bords avec le fond de `body` (voir useEdgeColor).
  useEffect(() => {
    document.body.style.backgroundColor = colorsOf(project)['--tint'];
  }, [project]);

  const onKeyDown = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Escape') window.history.back();
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  };

  const onTouchEnd = ({ changedTouches: [touch] }) => {
    if (!start.current) return;
    const [x, y] = [touch.clientX - start.current.clientX, touch.clientY - start.current.clientY];
    if (Math.abs(x) > 60 && Math.abs(x) > Math.abs(y) * 1.5) step(x < 0 ? 1 : -1);
  };

  return createPortal(
    <div
      className="im"
      role="dialog"
      aria-modal="true"
      aria-label={project.name}
      onKeyDown={onKeyDown}
      onTouchStart={({ touches }) => {
        start.current = touches.length === 1 ? touches[0] : null;
      }}
      onTouchEnd={onTouchEnd}
    >
      {layers.map((layer) => (
        <ImmersionLayer
          key={layer.key}
          project={items[layer.index]}
          from={layer.from}
          side={layer.side}
          leaving={layer === top ? leaving : null}
          onGone={onClose}
        />
      ))}
      <nav className="im-tools" aria-label={t('Projets', 'Projects')} data-leaving={leaving ? '' : undefined} style={colorsOf(project)}>
        {items.length > 1 && (
          <div className="im-steps">
            <button type="button" aria-label={t('Projet précédent', 'Previous project')} onClick={() => step(-1)}>
              <Icon path="M15 4l-8 8 8 8" />
            </button>
            <button type="button" aria-label={t('Projet suivant', 'Next project')} onClick={() => step(1)}>
              <Icon path="M9 4l8 8-8 8" />
            </button>
          </div>
        )}
        <button
          ref={closeRef}
          type="button"
          className="im-close"
          aria-label={t('Réduire', 'Close')}
          onClick={() => window.history.back()}
        >
          <Icon path="M5 5l14 14M19 5L5 19" />
        </button>
      </nav>
    </div>,
    document.body,
  );
};

export default ProjectImmersion;
