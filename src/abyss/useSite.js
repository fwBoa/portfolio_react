import { useCallback, useEffect, useState } from 'react';
import { getCv, listProjects, orderProjects, publishSite } from './api';
import { countChanges, fetchLive } from './live';

const POLL_MS = 8000;
/** Un build dure une à deux minutes. Au-delà de six, on rend la main. */
const GIVE_UP_MS = 6 * 60 * 1000;

/** Ce que le site doit montrer une fois reconstruit. */
const signature = (projects, cv) =>
  JSON.stringify([projects.map(({ slug, rev }) => [slug, rev]), cv]);

/**
 * Projets et CV enregistrés, état du site en ligne, et mise en ligne.
 *
 * Vit au-dessus des écrans : la reconstruction continue d'être suivie quand on
 * change de rubrique.
 */
export function useSite(enabled) {
  const [projects, setProjects] = useState(null);
  const [cv, setCv] = useState(null);
  const [live, setLive] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [awaited, setAwaited] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [list, file, online] = await Promise.all([listProjects(), getCv(), fetchLive()]);
      setProjects(list.projects);
      setCv(file.cv);
      setLive(online);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);

  /** Déplace un projet d'un cran. L'écran n'attend pas le serveur. */
  const move = async (id, delta) => {
    const order = projects.filter((project) => project.on_site);
    const from = order.findIndex((project) => project.id === id);
    const [moved] = order.splice(from, 1);
    order.splice(from + delta, 0, moved);
    setNotice(null);
    setProjects([...order, ...projects.filter((project) => !project.on_site)]);
    try {
      const { projects: rows } = await orderProjects(order.map((project) => project.id));
      setProjects(rows);
      setError(null);
    } catch (err) {
      await refresh();
      setError(err.message);
    }
  };

  const publish = async () => {
    setError(null);
    setNotice(null);
    setAwaited({
      projects: projects.filter((project) => project.on_site),
      cv: cv?.hash,
    });
    try {
      await publishSite();
    } catch (err) {
      setAwaited(null);
      setError(err.message);
    }
  };

  // Le site est à jour quand il montre ce qui était enregistré au clic.
  useEffect(() => {
    if (!awaited) return undefined;
    const since = Date.now();
    const timer = setInterval(async () => {
      const online = await fetchLive();
      if (online) setLive(online);
      if (
        online &&
        signature(online.projects, online.cv) === signature(awaited.projects, awaited.cv ?? online.cv)
      ) {
        setAwaited(null);
        setNotice('C’est en ligne.');
      } else if (Date.now() - since > GIVE_UP_MS) {
        setAwaited(null);
        setError('Le site n’est toujours pas à jour. Vérifier le dernier déploiement sur Vercel.');
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [awaited]);

  return {
    projects,
    cv,
    setCv,
    live,
    error,
    notice,
    setNotice,
    publishing: awaited !== null,
    changes: projects ? countChanges({ projects, cv }, live) : 0,
    refresh,
    move,
    publish,
  };
}
