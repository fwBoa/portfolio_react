import { useState, useEffect, useRef } from 'react';
import Login from './Login';
import Shell, { PageHead } from './Shell';
import NoteList from './notes/NoteList';
import NoteEditor from './notes/NoteEditor';
import ProjectList from './projets/ProjectList';
import ProjectEditor from './projets/ProjectEditor';
import CvPage from './cv/CvPage';
import { useSite } from './useSite';
import { getSession, getPost, logout } from './api';

/** Rubriques, dans l'ordre du menu. */
const SECTIONS = [
  { id: 'projets', label: 'Projets' },
  { id: 'notes', label: 'Notes' },
  { id: 'cv', label: 'CV' },
];

/**
 * Application d'administration.
 *
 * Trois rubriques : Projets et Notes, une liste et un éditeur chacune, et le CV.
 * Pas de routeur : seule la rubrique ouverte est retenue dans l'adresse
 * (/abyss#notes), pour la retrouver après un rechargement.
 *
 * La session est vérifiée au montage. C'est un confort, pas une protection :
 * chaque appel d'API revérifie la session côté serveur pour son propre compte.
 * Si l'interface se trompait sur l'état de la session, le serveur refuserait
 * quand même.
 */
const AdminApp = () => {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const [section, setSection] = useState(
    () => SECTIONS.find(({ id }) => `#${id}` === window.location.hash)?.id ?? 'projets'
  );
  const [editing, setEditing] = useState(null); // note ouverte
  const [project, setProject] = useState(null); // projet ouvert ({} : nouveau)
  const unsaved = useRef(false); // une saisie de projet serait perdue
  const site = useSite(authenticated);

  const canLeave = () =>
    !unsaved.current || window.confirm('Quitter sans enregistrer les changements ?');

  // Vérification initiale de la session.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { authenticated: ok } = await getSession();
        if (!cancelled) setAuthenticated(ok);
      } catch {
        if (!cancelled) setAuthenticated(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Une session expirée en cours d'utilisation ramène à la connexion.
  useEffect(() => {
    const onUnauthorized = () => {
      setAuthenticated(false);
      setEditing(null);
      setProject(null);
    };
    window.addEventListener('admin:unauthorized', onUnauthorized);
    return () => window.removeEventListener('admin:unauthorized', onUnauthorized);
  }, []);

  /**
   * Ouvre une note dans l'éditeur.
   *
   * La liste ne transporte pas le contenu (trop lourd) : il faut donc le
   * recharger pour l'article visé. Pour une note qui vient d'être créée ou
   * enregistrée, l'objet reçu contient déjà tout et on évite l'aller-retour.
   */
  const openPost = async (row) => {
    if (row.content !== undefined) {
      setEditing(row);
      return;
    }
    try {
      const { post } = await getPost(row.id);
      setEditing(post);
    } catch {
      // En cas d'échec, on ouvre avec ce qu'on a : mieux vaut un éditeur
      // partiel qu'aucun retour visuel.
      setEditing(row);
    }
  };

  const handleLogout = async () => {
    if (!canLeave()) return;
    try {
      await logout();
    } finally {
      setAuthenticated(false);
      setEditing(null);
      setProject(null);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-os-bg text-os-body flex items-center justify-center text-sm">
        Vérification de la session…
      </div>
    );
  }

  if (!authenticated) {
    return <Login onSuccess={() => setAuthenticated(true)} />;
  }

  const closeNote = () => {
    setEditing(null);
    site.refresh();
  };

  if (editing) {
    return (
      <NoteEditor
        post={editing}
        onSaved={setEditing}
        onPublished={site.follow}
        onCancel={closeNote}
        onDeleted={closeNote}
      />
    );
  }

  const openSection = (id) => {
    if (!canLeave()) return;
    window.history.replaceState(null, '', `#${id}`);
    setSection(id);
    setProject(null);
    site.setNotice(null);
  };

  const closeProject = (notice) => {
    if (!notice && !canLeave()) return;
    setProject(null);
    site.setNotice(notice);
    if (notice) site.refresh();
  };

  const onSite = site.projects?.filter((item) => item.on_site) ?? [];
  const place = onSite.findIndex((item) => item.id === project?.id);

  return (
    <Shell
      sections={SECTIONS.map((item) => ({
        ...item,
        count: { projets: site.projects?.length, notes: site.posts?.length }[item.id],
      }))}
      current={section}
      onSelect={openSection}
      onLogout={handleLogout}
    >
      {!site.loaded && (
        <>
          <PageHead title={SECTIONS.find(({ id }) => id === section).label} />
          <p role={site.error ? 'alert' : undefined} className={site.error ? 'text-red-700' : 'text-os-body'}>
            {site.error ?? 'Chargement…'}
          </p>
        </>
      )}
      {site.loaded && section === 'notes' && <NoteList site={site} onOpen={openPost} />}
      {site.loaded && section === 'cv' && <CvPage site={site} />}
      {site.loaded && section === 'projets' && !project && (
        <ProjectList site={site} onOpen={setProject} />
      )}
      {section === 'projets' && project && (
        <ProjectEditor
          key={project.id ?? 'nouveau'}
          project={project}
          // Un projet qui n'est pas encore sur le site arrivera en tête.
          index={Math.max(0, place)}
          count={place < 0 ? onSite.length + 1 : onSite.length}
          unsaved={unsaved}
          onDone={closeProject}
        />
      )}
    </Shell>
  );
};

export default AdminApp;
