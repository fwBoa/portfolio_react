/**
 * Ce que le site en ligne montre, comparé à ce qui est enregistré.
 *
 * Le build écrit /etat.json : la liste ordonnée des projets affichés, les notes
 * publiées et le CV, chacun avec son empreinte. C'est la seule source fiable,
 * puisque le site peut aussi être reconstruit par un changement de code.
 */

/** `{ projects: [{ slug, rev }], notes: [{ id, rev }], cv }`, ou null si l'état est illisible. */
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

const isPublished = (post) => post.status === 'published';

/** La version enregistrée d'une note publiée est-elle celle du site ? */
export const noteIsLive = (post, live) =>
  !live || live.notes.some((note) => note.id === String(post.id) && note.rev === post.rev);

/** Notes modifiées ou publiées depuis, et notes supprimées mais encore en ligne. */
const countNotes = (posts, live) => {
  const published = posts.filter(isPublished);
  const gone = live.notes.filter((note) => !published.some((post) => String(post.id) === note.id));
  return published.filter((post) => !noteIsLive(post, live)).length + gone.length;
};

/**
 * Empreinte de ce que le site montrera une fois reconstruit. Identique à celle
 * du site (`liveSignature`) quand tout est en ligne.
 */
export const savedSignature = ({ projects, posts, cv }, live) =>
  liveSignature({
    projects: projects.filter((project) => project.on_site),
    notes: posts.filter(isPublished),
    cv: cv?.hash ?? live?.cv,
  });

export const liveSignature = ({ projects, notes, cv }) =>
  JSON.stringify([
    projects.map(({ slug, rev }) => [slug, rev]),
    notes.map(({ id, rev }) => `${id}:${rev}`).sort(),
    cv,
  ]);

/** Nombre de changements à mettre en ligne. Un nouvel ordre compte pour un. */
export function countChanges({ projects, posts, cv }, live) {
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

  return (
    changed + orphans + (reordered ? 1 : 0) + countNotes(posts, live) + (cvIsLive(cv, live) ? 0 : 1)
  );
}
