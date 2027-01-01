import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icon';
import ProjectImmersion from './ProjectImmersion';
import { useLang } from '../../hooks/useLang';
import modelUrl from '../../assets/projets/classeur.glb?url'; // meuble modélisé dans Blender

/** Fiche demandée par l'adresse : /projets#lys ouvre directement Lys. */
const indexFromHash = (items) =>
  items.findIndex((project) => `#${project.id}` === window.location.hash);

/** Attend qu'un élément approche de l'écran, ou y entre (selon `options`). */
const untilSeen = (element, options, signal) =>
  new Promise((resolve) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      resolve();
    }, options);
    observer.observe(element);
    signal.addEventListener('abort', () => observer.disconnect());
  });

const setHash = (id) =>
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}${id ? `#${id}` : ''}`,
  );

/**
 * Le classeur à fiches : un meuble 3D. La fiche choisie en sort ; « Voir plus »
 * l'agrandit jusqu'à remplir l'écran (voir ProjectImmersion).
 *
 * Tout ce que fait la souris sur le meuble passe aussi par la liste des noms :
 * elle reste à l'écran, sauf sur un téléphone très bas où elle ne sert plus
 * qu'au clavier.
 */
const ProjectDrawer = ({ items, heading: Heading, full, onUnavailable }) => {
  const { t, to } = useLang();
  const title = t('Projets', 'Projects');
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const introRef = useRef(null);
  const listRef = useRef(null);
  const rectoRef = useRef(null);
  const moreRef = useRef(null);
  const sceneRef = useRef(null);
  const wantedRef = useRef(-1);

  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hovered, setHovered] = useState(-1);
  const [shown, setShown] = useState(null); // { index, art }
  const [box, setBox] = useState(null);
  const [immersed, setImmersed] = useState(-1); // projet ouvert en plein écran

  useEffect(() => {
    const stage = stageRef.current;
    const abort = new AbortController();
    let resize;

    (async () => {
      // Three.js (environ 155 Ko compressés) et les images ne sont téléchargés
      // qu'à un écran de distance : le haut de l'accueil reste aussi léger.
      await untilSeen(stage, { rootMargin: '100% 0px' }, abort.signal);
      const { createDrawer, cardBox } = await import('./drawerScene');
      if (abort.signal.aborted) return;

      const place = () => setBox(cardBox(stage.clientWidth, stage.clientHeight));
      resize = new ResizeObserver(place);
      resize.observe(stage);

      const scene = await createDrawer({
        canvas: canvasRef.current,
        stage,
        projects: items,
        modelUrl,
        title,
        signal: abort.signal,
        onHover: setHovered,
        onDrawer: setDrawerOpen,
        // Place laissée au meuble entre le titre et la liste.
        measure: (height) => {
          const top = stage.getBoundingClientRect().top;
          const list = listRef.current.getBoundingClientRect();
          const narrow = getComputedStyle(stage).getPropertyValue('--pj-narrow').trim() === '1';
          if (!narrow) return { top: 88, bottom: height - 24 };
          return {
            top: introRef.current.getBoundingClientRect().bottom - top + 20,
            bottom: list.right > 0 ? list.top - top - 20 : height - 16,
          };
        },
        // `flushSync` : la fiche HTML doit exister dans l'image même où la
        // fiche 3D disparaît, sinon elle clignote.
        onShow: (index, art, previous) => {
          if (index === null) {
            if (full) setHash('');
            const buttons = listRef.current.querySelectorAll('button');
            buttons[previous].focus({ preventScroll: true, focusVisible: false });
            return;
          }
          flushSync(() => setShown({ index, art }));
          if (full) setHash(items[index].id);
          moreRef.current?.focus({ preventScroll: true, focusVisible: false });
        },
        onHide: () => flushSync(() => setShown(null)),
      });
      if (!scene) return;

      sceneRef.current = scene;
      if (import.meta.env.DEV) stage.drawer = scene; // pour inspecter le cadrage
      setReady(true);
      const linked = full ? indexFromHash(items) : -1;
      const wanted = wantedRef.current >= 0 ? wantedRef.current : linked;
      if (wanted >= 0) scene.pick(wanted);
      // Le tiroir s'ouvre sous les yeux du visiteur, pas pendant qu'il lit plus haut.
      else untilSeen(stage, { threshold: 0.45 }, abort.signal).then(scene.open);
    })().catch((error) => {
      if (abort.signal.aborted) return;
      console.error('[projets] classeur indisponible', error);
      onUnavailable();
    });

    return () => {
      abort.abort();
      resize?.disconnect();
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, [items, onUnavailable, full, title]);

  // Le recto est le canvas qui a servi de texture : on le déplace, sans copie.
  useEffect(() => {
    if (shown) rectoRef.current.replaceChildren(shown.art);
  }, [shown]);

  const pick = (index) => {
    // Cliqué avant la fin du chargement : la fiche sortira dès que possible.
    if (sceneRef.current) sceneRef.current.pick(index);
    else wantedRef.current = index;
  };

  const index = shown?.index ?? -1;
  const step = useCallback(
    (delta) => sceneRef.current?.pick((index + delta + items.length) % items.length),
    [index, items],
  );

  // Le plein écran a ses propres touches.
  const listening = index >= 0 && immersed < 0;
  useEffect(() => {
    if (!listening) return undefined;
    const onKeyDown = (event) => {
      // Le menu et les mentions légales aussi.
      if (event.target.closest?.('[role="dialog"]') || event.metaKey || event.ctrlKey || event.altKey)
        return;
      // Dans le fil de l'accueil, la fiche peut être restée ouverte plus haut.
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.bottom < 80 || rect.top > window.innerHeight - 80) return;
      if (event.key === 'Escape') sceneRef.current?.putAway();
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listening, step]);

  return (
    <div
      ref={stageRef}
      className="pj-stage"
      data-full={full ? '' : undefined}
      data-ready={ready ? '' : undefined}
      data-open={drawerOpen ? '' : undefined}
      data-card={shown ? '' : undefined}
    >
      <canvas ref={canvasRef} className="pj-canvas" aria-hidden="true" />

      <div className="pj-column">
        <div ref={introRef} className="pj-intro">
          <Heading id="projets-title" className="pj-heading">
            {title}.
          </Heading>
        </div>

        <div ref={listRef} className="pj-index">
          <ul>
            {items.map((item, n) => (
              <li key={item.id}>
                <button
                  type="button"
                  data-hovered={hovered === n ? '' : undefined}
                  style={{ '--tint': item.tint }}
                  onClick={() => pick(n)}
                  onMouseEnter={() => sceneRef.current?.hover(n)}
                  onMouseLeave={() => sceneRef.current?.hover(-1)}
                  onFocus={() => sceneRef.current?.hover(n)}
                  onBlur={() => sceneRef.current?.hover(-1)}
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
          {!full && (
            <a href={to('/projets')} className="portfolio-action pj-all">
              {t('Tous les projets', 'All projects')}
              <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      {shown && box && (
        <>
          {/* La fiche est un raccourci de souris : le bouton annoncé est dessous. */}
          <div
            ref={rectoRef}
            className="pj-card"
            aria-hidden="true"
            onClick={() => setImmersed(index)}
            style={{ width: box.w, height: box.h, left: box.x - box.w / 2, top: box.y - box.h / 2 }}
          />
          <div
            className="pj-bar"
            role="group"
            aria-label={items[index].name}
            style={{ top: box.y + box.h / 2 + 16 }}
          >
            <button type="button" aria-label={t('Fiche précédente', 'Previous card')} onClick={() => step(-1)}>
              <Icon path="M15 4l-8 8 8 8" />
            </button>
            <button ref={moreRef} type="button" className="pj-more" onClick={() => setImmersed(index)}>
              {t('Voir plus', 'See more')}
            </button>
            <button type="button" aria-label={t('Fiche suivante', 'Next card')} onClick={() => step(1)}>
              <Icon path="M9 4l8 8-8 8" />
            </button>
            <button
              type="button"
              className="pj-away"
              aria-label={t('Ranger la fiche', 'Put the card away')}
              onClick={() => sceneRef.current?.putAway()}
            >
              <Icon path="M5 5l14 14M19 5L5 19" />
            </button>
          </div>
        </>
      )}

      {immersed >= 0 && (
        <ProjectImmersion
          items={items}
          index={immersed}
          cardRect={() => {
            const stage = stageRef.current.getBoundingClientRect();
            const [left, top] = [stage.left + box.x - box.w / 2, stage.top + box.y - box.h / 2];
            return { left, top, right: left + box.w, bottom: top + box.h, width: box.w, height: box.h };
          }}
          onStep={(at) => full && setHash(items[at].id)}
          onLeave={(at) => sceneRef.current?.swap(at)}
          onClose={() => {
            // La page redevient active avant de recevoir le focus.
            flushSync(() => setImmersed(-1));
            moreRef.current?.focus({ preventScroll: true, focusVisible: false });
          }}
        />
      )}
    </div>
  );
};

export default ProjectDrawer;
