/**
 * Ce que le site en ligne montre, comparé à ce qui est enregistré.
 *
 * Le build écrit /etat.json : la liste ordonnée des projets affichés, avec leur
 * empreinte, et celle du CV. C'est la seule source fiable, puisque le site peut
 * aussi être reconstruit par une note publiée ou un changement de code.
 */

/** `{ projects: [{ slug, rev }], cv }`, ou null si l'état est illisible. */
export async function fetchLive() {
  try {
    const response = await fetch('/etat.json', { cache: 'no-store' });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** État d'un projet : ce qui est en ligne, et ce que changera la mise en ligne. */
export function statusOf(project, live) {
  const online = live?.projects.find((item) => item.slug === project.slug);
  if (project.on_site) {
    if (!live) return 'onSite';
    return online?.rev === project.rev ? 'online' : 'toPublish';
  }
  return online ? 'toRemove' : 'draft';
}

/** Le CV enregistré est-il celui du site ? Sans CV en base, c'est celui du dépôt. */
export const cvIsLive = (cv, live) => !cv || !live || cv.hash === live.cv;

/** Nombre de changements à mettre en ligne. Un nouvel ordre compte pour un. */
export function countChanges({ projects, cv }, live) {
  if (!live) return 0;
  const changed = projects.filter((project) =>
    ['toPublish', 'toRemove'].includes(statusOf(project, live)),
  ).length;

  const saved = projects.filter((project) => project.on_site).map((project) => project.slug);
  const shown = live.projects.map((item) => item.slug);
  // Un projet supprimé de la base peut encore être en ligne.
  const orphans = shown.filter((slug) => !projects.some((project) => project.slug === slug)).length;
  const common = (list, other) => list.filter((slug) => other.includes(slug)).join();
  const reordered = common(saved, shown) !== common(shown, saved);

  return changed + orphans + (reordered ? 1 : 0) + (cvIsLive(cv, live) ? 0 : 1);
}
