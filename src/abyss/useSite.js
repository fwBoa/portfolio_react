import { useCallback, useEffect, useState } from 'react';
import { getCv, listPosts, listProjects, orderProjects, publishSite } from './api';
import { countChanges, fetchLive, liveSignature, savedSignature } from './live';

const POLL_MS = 8000;
/** Un build dure une à deux minutes. Au-delà de six, on rend la main. */
const GIVE_UP_MS = 6 * 60 * 1000;

/**
 * Tout ce qui est enregistré, l'état du site en ligne, et la mise en ligne.
 *
 * Vit au-dessus des écrans : la reconstruction continue d'être suivie quand on
 * change de rubrique ou qu'on ouvre un éditeur.
 */
export function useSite(enabled) {
  const [saved, setSaved] = useState(null); // { projects, posts, cv }
  const [live, setLive] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [awaited, setAwaited] = useState(null); // signature attendue en ligne

  /** Relit la base et l'état du site. Renvoie ce qui a été lu, ou null. */
  const refresh = useCallback(async () => {
    try {
      const [{ projects }, { posts }, { cv }, online] = await Promise.all([
        listProjects(),
        listPosts(),
        getCv(),
        fetchLive(),
      ]);
      const read = { projects, posts, cv };
      setSaved(read);
      setLive(online);
      setError(null);
      return { read, online };
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);

  useEffect(() => {
    if (enabled) refresh();
    else setSaved(null);
  }, [enabled, refresh]);

  const setProjects = (projects) => setSaved((prev) => ({ ...prev, projects }));

  /** Déplace un projet d'un cran. L'écran n'attend pas le serveur. */
  const move = async (id, delta) => {
    const order = saved.projects.filter((project) => project.on_site);
    const from = order.findIndex((project) => project.id === id);
    const [moved] = order.splice(from, 1);
    order.splice(from + delta, 0, moved);
    setNotice(null);
    setProjects([...order, ...saved.projects.filter((project) => !project.on_site)]);
    try {
      const { projects } = await orderProjects(order.map((project) => project.id));
      setProjects(projects);
      setError(null);
    } catch (err) {
      await refresh();
      setError(err.message);
    }
  };

  /** Suit une reconstruction déjà lancée, comme le fait la publication d'une note. */
  const follow = async () => {
    setNotice(null);
    const state = await refresh();
    if (state) setAwaited(savedSignature(state.read, state.online));
  };

  const publish = async () => {
    setError(null);
    setNotice(null);
    setAwaited(savedSignature(saved, live));
    try {
      await publishSite();
    } catch (err) {
      setAwaited(null);
      setError(err.message);
    }
  };

  // Le site est à jour quand il montre ce qui était enregistré au lancement.
  useEffect(() => {
    if (awaited === null) return undefined;
    const since = Date.now();
    const timer = setInterval(async () => {
      const online = await fetchLive();
      if (online) setLive(online);
      if (online && liveSignature(online) === awaited) {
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
    loaded: saved !== null,
    ...saved,
    setCv: (cv) => setSaved((prev) => ({ ...prev, cv })),
    live,
    error,
    notice,
    setNotice,
    publishing: awaited !== null,
    changes: saved ? countChanges(saved, live) : 0,
    refresh,
    move,
    follow,
    publish,
  };
}
