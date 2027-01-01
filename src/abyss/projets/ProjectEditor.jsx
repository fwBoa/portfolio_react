import { useEffect, useState } from 'react';
import { deleteProject, getProject, projectImageUrl, saveProject } from '../api';
import { LIMITS, missingForSite } from '../../lib/project-format';
import Field from '../Field';
import FileDrop from '../FileDrop';
import { PageHead } from '../Shell';
import CardPreview from './CardPreview';
import PageEditor from './PageEditor';
import PagePreview from './PagePreview';
import { loadImage, prepareImage } from './image';
import { repositoryVisibility } from './repository';

const EMPTY = {
  name: '',
  tint: '#2d6b6b',
  url: '',
  code_url: '',
  line: '',
  line_en: '',
  what: '',
  what_en: '',
  page: [],
  tools: '',
  date_label: '',
  date_label_en: '',
  image_top: 0,
  image_left: 0.5,
  image_full: false,
};

const toForm = (project) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, project[key] ?? EMPTY[key]])),
  tools: (project.tools ?? []).join(', '),
});

const toolList = (text) => [...new Set(text.split(',').map((tool) => tool.trim()).filter(Boolean))];

const RANGE = '[&_input]:border-0 [&_input]:px-0 [&_input]:accent-os-text';
const PREVIEW = 'min-h-11 justify-self-start text-sm text-os-text underline underline-offset-4';

/**
 * Éditeur d'un projet.
 *
 * Enregistrer ne change pas le site : la liste propose ensuite de mettre en
 * ligne, pour regrouper plusieurs changements dans une seule reconstruction.
 *
 * `unsaved` (une ref) prévient l'application qu'une saisie serait perdue.
 * `index` et `count` situent la fiche dans le classeur : la place de l'onglet
 * en dépend.
 */
const ProjectEditor = ({ project, index, count, unsaved, onDone }) => {
  const isNew = !project.id;
  const [form, setForm] = useState(() => toForm(project));
  const [saved, setSaved] = useState(() => JSON.stringify(toForm(project)));
  const [image, setImage] = useState(null); // élément <img> dessiné
  const [upload, setUpload] = useState(null); // contenu à envoyer, si l'image a changé
  const [visibility, setVisibility] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(!isNew);
  const [sending, setSending] = useState(0); // parties dont les images partent
  const [previewing, setPreviewing] = useState(null); // 'screen' ou 'page'

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target?.value ?? event }));

  const setPage = (change) => setForm((prev) => ({ ...prev, page: change(prev.page) }));

  // Le projet a pu changer depuis la liste : on le relit, et on bloque
  // l'enregistrement d'ici là pour ne pas effacer ce qu'on n'a pas lu.
  useEffect(() => {
    if (isNew) return undefined;
    let active = true;
    (async () => {
      try {
        const [{ project: full }, picture] = await Promise.all([
          getProject(project.id),
          project.image_hash && loadImage(projectImageUrl(project)),
        ]);
        if (!active) return;
        setForm(toForm(full));
        setSaved(JSON.stringify(toForm(full)));
        setImage((current) => current ?? (picture || null));
        setPending(false);
      } catch (err) {
        if (active) setError(`${err.message} Revenir à la liste et réessayer.`);
      }
    })();
    return () => {
      active = false;
    };
  }, [isNew, project]);

  const dirty = upload !== null || sending > 0 || JSON.stringify(form) !== saved;
  useEffect(() => {
    unsaved.current = dirty;
    return () => {
      unsaved.current = false;
    };
  }, [dirty, unsaved]);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Une seconde de pause dans la frappe, pour ne pas interroger GitHub à chaque lettre.
  useEffect(() => {
    setVisibility(null);
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      const result = await repositoryVisibility(form.code_url.trim(), abort.signal);
      if (!abort.signal.aborted) setVisibility(result);
    }, 600);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [form.code_url]);

  const pickImage = async (file) => {
    setError(null);
    try {
      const { element, data } = await prepareImage(file);
      setImage(element);
      setUpload(data);
      setForm((prev) => ({ ...prev, image_top: 0, image_left: 0.5 }));
    } catch (err) {
      setError(err.message);
    }
  };

  const run = async (action) => {
    setError(null);
    setPending(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  };

  const save = (onSite, notice) =>
    run(async () => {
      const { project: row } = await saveProject(project.id, {
        ...form,
        image_top: Number(form.image_top),
        image_left: Number(form.image_left),
        tools: toolList(form.tools),
        on_site: onSite,
        ...(upload && { image: upload }),
      });
      onDone(notice(row.name));
    });

  const remove = () => {
    if (!window.confirm(`Supprimer « ${project.name} » définitivement ?`)) return;
    run(async () => {
      await deleteProject(project.id);
      onDone(`${project.name} est supprimé.`);
    });
  };

  const missing = missingForSite({ ...form, hasImage: image !== null });
  // La fiche est au format 16:10. En dessous de 5 % de hauteur cachée, régler le
  // cadrage ne se verrait pas.
  const croppable = image && image.naturalHeight / image.naturalWidth > 0.66;
  const codeHint = {
    public: 'Dépôt public.',
    hidden: 'Dépôt privé ou introuvable : ce lien ne marcherait pas pour un visiteur.',
  }[visibility];

  return (
    <>
      <button type="button" onClick={() => onDone(null)} className="mb-2 min-h-11 text-sm text-os-body hover:text-os-text">
        ← Projets
      </button>
      <PageHead title={form.name || 'Nouveau projet'}>
        <p className="text-sm text-os-body">{project.on_site ? 'Sur le site' : 'Brouillon'}</p>
      </PageHead>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-11">
        <aside className="max-w-[380px] lg:sticky lg:top-9 lg:order-2">
          <h2 className="mb-2.5 text-sm text-os-body">Aperçu de la fiche</h2>
          <CardPreview
            name={form.name}
            tint={form.tint}
            image={image}
            top={Number(form.image_top)}
            index={index}
            count={count}
          />
        </aside>

        <form className="min-w-0" onSubmit={(event) => event.preventDefault()}>
          <fieldset disabled={pending} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
            <div>
              <p className="mb-1.5 text-sm font-medium">Image</p>
              <FileDrop accept="image/*" label="Fichier image" onFile={pickImage}>
                {image && (
                  <img
                    src={image.src}
                    alt=""
                    className="h-[60px] w-24 flex-none rounded-md object-cover"
                    style={{ background: form.tint, objectPosition: `50% ${form.image_top * 100}%` }}
                  />
                )}
                <span>
                  {image ? 'Remplacer l’image' : 'Déposer une image ou choisir un fichier'}
                  <span className="block text-[13px] text-os-body">Réduite et convertie automatiquement.</span>
                </span>
              </FileDrop>
            </div>
            {croppable && (
              <Field
                label="Cadrage vertical"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={form.image_top}
                onChange={set('image_top')}
                className={RANGE}
              />
            )}

            {image && (
              <div className="grid gap-4">
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form.image_full}
                    onChange={(event) => setForm((prev) => ({ ...prev, image_full: event.target.checked }))}
                    className="h-5 w-5 flex-none accent-os-text"
                  />
                  <span>
                    L’image remplit tout l’écran
                    <span className="block text-[13px] text-os-body">Pour une image sombre : le texte est en blanc.</span>
                  </span>
                </label>
                <Field
                  label="Cadrage sur téléphone"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={form.image_left}
                  onChange={set('image_left')}
                  hint="Un téléphone ne montre qu’une partie de l’image, de gauche à droite."
                  className={RANGE}
                />
                <button type="button" onClick={() => setPreviewing('screen')} className={PREVIEW}>
                  Voir le plein écran
                </button>
              </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              <Field
                label="Nom"
                value={form.name}
                onChange={set('name')}
                maxLength={LIMITS.name}
                hint={project.on_site ? `zamblezie.fr/projets${form.page.length > 0 ? '/' : '#'}${project.slug}` : 'C’est l’onglet de la fiche.'}
              />
              <Field
                label="Couleur de l’onglet"
                type="color"
                value={form.tint}
                onChange={set('tint')}
                hint="Le texte passe en clair ou en foncé tout seul."
                className="[&_input]:h-[46px] [&_input]:w-16 [&_input]:cursor-pointer [&_input]:p-1"
              />
              <Field
                label="Lien du projet"
                type="url"
                value={form.url}
                onChange={set('url')}
                placeholder="https://"
                maxLength={LIMITS.url}
              />
              <Field
                label="Lien du code"
                type="url"
                value={form.code_url}
                onChange={set('code_url')}
                placeholder="https://github.com/"
                maxLength={LIMITS.url}
                hint={codeHint ?? 'À laisser vide si le dépôt est privé.'}
                warn={visibility === 'hidden'}
              />
            </div>

            <Field label="Outils" value={form.tools} onChange={set('tools')} hint="Séparés par des virgules." />

            {/* Chaque texte a son anglais à côté, ou dessous sur téléphone. */}
            <div className="grid gap-6 sm:grid-cols-2">
              <Field
                label="Phrase courte"
                value={form.line}
                onChange={set('line')}
                maxLength={LIMITS.line}
                hint="Elle présente le projet en plein écran et sur sa page."
              />
              <Field
                label="Phrase courte en anglais"
                lang="en"
                value={form.line_en}
                onChange={set('line_en')}
                maxLength={LIMITS.line}
                hint="Vide, la version anglaise montre le français."
              />
              <Field
                as="textarea"
                rows={5}
                label="Description"
                value={form.what}
                onChange={set('what')}
                maxLength={LIMITS.what}
                hint="Quelques lignes sous la phrase courte. Google et les IA la lisent aussi."
              />
              <Field
                as="textarea"
                rows={5}
                label="Description en anglais"
                lang="en"
                value={form.what_en}
                onChange={set('what_en')}
                maxLength={LIMITS.what}
              />
              <Field
                label="Date"
                value={form.date_label}
                onChange={set('date_label')}
                maxLength={LIMITS.date}
                placeholder="Décembre 2026"
              />
              <Field
                label="Date en anglais"
                lang="en"
                value={form.date_label_en}
                onChange={set('date_label_en')}
                maxLength={LIMITS.date}
                placeholder="December 2026"
              />
            </div>

            <section aria-labelledby="page-titre">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4">
                <div>
                  <h2 id="page-titre" className="text-sm font-medium">
                    Page du projet
                  </h2>
                  <p className="text-[13px] text-os-body">
                    {form.page.length > 0
                      ? 'Un titre et des images par partie suffisent.'
                      : 'Sans partie, le projet n’a pas de page : sa fiche mène droit à son lien.'}
                  </p>
                </div>
                {form.page.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewing('page')}
                    className={PREVIEW}
                  >
                    Voir l’aperçu
                  </button>
                )}
              </div>
              <PageEditor
                page={form.page}
                onChange={setPage}
                onBusy={(delta) => setSending((count) => count + delta)}
              />
            </section>

            <div className="sticky bottom-0 -mx-5 border-t border-os-border bg-white px-5 py-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
              {error && (
                <p role="alert" className="mb-3 text-red-700">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                {project.on_site ? (
                  <>
                    <button
                      type="button"
                      disabled={missing.length > 0 || sending > 0}
                      onClick={() => save(true, (name) => `${name} est enregistré.`)}
                      className="portfolio-action portfolio-action-primary disabled:opacity-45"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      disabled={!form.name.trim() || sending > 0}
                      onClick={() => save(false, (name) => `${name} quitte le classeur.`)}
                      className="portfolio-action disabled:opacity-45"
                    >
                      Retirer du site
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={missing.length > 0 || sending > 0}
                      onClick={() => save(true, (name) => `${name} rejoint le classeur.`)}
                      className="portfolio-action portfolio-action-primary disabled:opacity-45"
                    >
                      Ajouter au site
                    </button>
                    <button
                      type="button"
                      disabled={!form.name.trim() || sending > 0}
                      onClick={() => save(false, (name) => `${name} est gardé en brouillon.`)}
                      className="portfolio-action disabled:opacity-45"
                    >
                      Garder en brouillon
                    </button>
                    {!isNew && (
                      <button
                        type="button"
                        onClick={remove}
                        className="min-h-11 px-3 text-sm text-os-body hover:text-red-700 disabled:opacity-45"
                      >
                        Supprimer
                      </button>
                    )}
                  </>
                )}
                {sending > 0 && <p className="text-[13px] text-os-body">Les images partent…</p>}
                {missing.length > 0 && (
                  <p className="text-[13px] text-os-body">Pour le site, il manque {missing.join(', ')}.</p>
                )}
              </div>
            </div>
          </fieldset>
        </form>
      </div>

      {previewing && (
        <PagePreview
          view={previewing}
          form={form}
          tools={toolList(form.tools)}
          image={image}
          index={index}
          count={count}
          onClose={() => setPreviewing(null)}
        />
      )}
    </>
  );
};

export default ProjectEditor;
