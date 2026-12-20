import { useEffect, useRef } from 'react';
import { projectImageUrl } from '../api';
import { HOME_COUNT } from '../../lib/project-format';
import PublishBar from '../PublishBar';
import { PageHead } from '../Shell';
import { statusOf } from '../live';

const STATUS = {
  online: 'En ligne',
  onSite: 'Sur le site',
  toPublish: 'À mettre en ligne',
  toRemove: 'Sera retiré',
  draft: 'Brouillon',
};

/**
 * Le classeur, rangé comme sur le site : l'accueil, la page Projets, puis ce
 * qui n'est pas en ligne.
 */
const ProjectList = ({ site, onOpen }) => {
  const { projects, live, error, move } = site;

  // Déplacer une ligne lui fait perdre le focus : on le rend au même bouton,
  // ou à son voisin quand la ligne arrive au bout.
  const moved = useRef(null);
  const list = useRef(null);
  useEffect(() => {
    if (!moved.current) return;
    const { id, delta } = moved.current;
    moved.current = null;
    const buttons = [delta, -delta].map((d) => list.current.querySelector(`[data-move="${id}:${d}"]`));
    buttons.find((button) => button && !button.disabled)?.focus();
  }, [projects]);

  if (!projects) {
    return (
      <>
        <PageHead title="Projets" />
        <p role={error ? 'alert' : undefined} className={error ? 'text-red-700' : 'text-os-body'}>
          {error ?? 'Chargement…'}
        </p>
      </>
    );
  }

  const onSite = projects.filter((project) => project.on_site);
  const rows = (items) =>
    items.map((project) => {
      const at = onSite.indexOf(project);
      const status = statusOf(project, live);
      return (
        <li
          key={project.id}
          className="grid grid-cols-[2rem_64px_minmax(0,1fr)] items-center gap-x-3.5 border-b border-os-border py-2.5 sm:grid-cols-[2rem_80px_minmax(0,1fr)_auto]"
        >
          <span className="flex flex-col">
            {at >= 0 &&
              [-1, 1].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  data-move={`${project.id}:${delta}`}
                  aria-label={`${delta < 0 ? 'Monter' : 'Descendre'} ${project.name}`}
                  disabled={!onSite[at + delta]}
                  onClick={() => {
                    moved.current = { id: project.id, delta };
                    move(project.id, delta);
                  }}
                  className="grid h-7 w-8 place-items-center rounded-md text-xs text-os-body hover:bg-os-surface hover:text-os-text disabled:opacity-25 disabled:hover:bg-transparent"
                >
                  <span aria-hidden="true">{delta < 0 ? '▲' : '▼'}</span>
                </button>
              ))}
          </span>

          {project.image_hash ? (
            <img
              src={projectImageUrl(project)}
              alt=""
              width="80"
              height="50"
              className="aspect-[8/5] w-full rounded-md bg-os-surface object-cover"
              style={{ objectPosition: `50% ${project.image_top * 100}%` }}
            />
          ) : (
            <span className="aspect-[8/5] w-full rounded-md" style={{ background: project.tint }} />
          )}

          <button
            type="button"
            onClick={() => onOpen(project)}
            className="min-h-11 text-left font-display text-lg font-bold leading-tight tracking-[-0.02em] text-os-text decoration-2 underline-offset-4 hover:underline"
          >
            {project.name}
          </button>

          <span
            className={`col-start-3 text-[13px] sm:col-start-auto ${
              ['toPublish', 'toRemove'].includes(status) ? 'text-[#8a4b12]' : 'text-os-body'
            }`}
          >
            {STATUS[status]}
          </span>
        </li>
      );
    });

  const group = (title, items) =>
    items.length > 0 && (
      <section className="mb-8">
        <h2 className="mb-2.5 text-sm text-os-body">{title}</h2>
        <ul className="border-t border-os-border">{rows(items)}</ul>
      </section>
    );

  return (
    <div ref={list}>
      <PageHead title="Projets">
        <button type="button" onClick={() => onOpen({})} className="portfolio-action">
          Nouveau projet
        </button>
      </PageHead>

      <PublishBar site={site} />

      {projects.length === 0 && <p>Aucun projet pour l’instant.</p>}
      {group('Sur l’accueil et la page Projets', onSite.slice(0, HOME_COUNT))}
      {group('Sur la page Projets seulement', onSite.slice(HOME_COUNT))}
      {group('Pas sur le site', projects.filter((project) => !project.on_site))}
    </div>
  );
};

export default ProjectList;
