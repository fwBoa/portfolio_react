import { useEffect, useId, useMemo, useState } from 'react';
import { marked } from 'marked';
import { deleteProject, getProject, projectImageUrl, saveProject } from '../api';
import { LIMITS, missingForSite } from '../../lib/project-format';
import FileDrop from '../FileDrop';
import { PageHead } from '../Shell';
import CardPreview from './CardPreview';
import { loadImage, prepareImage } from './image';
import { repositoryVisibility } from './repository';

const EMPTY = {
  name: '',
  tint: '#2d6b6b',
  url: '',
  code_url: '',
  line: '',
  what: '',
  body: '',
  tools: '',
  date_label: '',
  image_top: 0,
};

const toForm = (project) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, project[key] ?? EMPTY[key]])),
  tools: (project.tools ?? []).join(', '),
});

const INPUT =
  'w-full rounded-lg border border-[#a9c4c4] bg-white px-3 py-2.5 text-os-reading focus-visible:border-os-text';

/** Champ avec son libellé et son aide, reliés pour les lecteurs d'écran. */
const Field = ({ label, hint, warn, as: Tag = 'input', className = '', ...props }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Tag id={id} aria-describedby={hint ? `${id}-aide` : undefined} className={INPUT} {...props} />
      {hint && (
        <p id={`${id}-aide`} className={`mt-1.5 text-[13px] ${warn ? 'text-[#8a4b12]' : 'text-os-body'}`}>
          {hint}
        </p>
      )}
    </div>
  );
};

/** Texte long en markdown, avec son aperçu. */
const LongText = ({ value, onChange }) => {
  const id = useId();
  const [preview, setPreview] = useState(false);
  const html = useMemo(() => (preview ? marked.parse(value || '_Rien à afficher._') : ''), [preview, value]);

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          Texte long
        </label>
        <button
          type="button"
          aria-pressed={preview}
          onClick={() => setPreview(!preview)}
          className="min-h-8 text-sm text-os-text underline underline-offset-4"
        >
          {preview ? 'Écrire' : 'Aperçu'}
        </button>
      </div>
      {preview ? (
        <div
          className="article-body min-h-[300px] rounded-lg border border-os-border p-5"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          aria-describedby={`${id}-aide`}
          className={`${INPUT} resize-y font-mono text-[13px] leading-relaxed`}
        />
      )}
      <p id={`${id}-aide`} className="mt-1.5 text-[13px] text-os-body">
        En markdown, comme une note. Pas encore affiché sur le site : il servira à la future page du projet.
      </p>
    </div>
  );
};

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

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target?.value ?? event }));

  // La liste ne porte ni le texte long ni l'image : on les charge ici, et on
  // bloque l'enregistrement d'ici là pour ne pas effacer ce qu'on n'a pas lu.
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

  const dirty = upload !== null || JSON.stringify(form) !== saved;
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
      setForm((prev) => ({ ...prev, image_top: 0 }));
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
        tools: form.tools.split(',').map((tool) => tool.trim()).filter(Boolean),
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

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-11">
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

        <form onSubmit={(event) => event.preventDefault()}>
          <fieldset disabled={pending} className="grid gap-6">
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
                className="[&_input]:border-0 [&_input]:px-0 [&_input]:accent-os-text"
              />
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              <Field
                label="Nom"
                value={form.name}
                onChange={set('name')}
                maxLength={LIMITS.name}
                hint={project.on_site ? `zamblezie.fr/projets#${project.slug}` : 'C’est l’onglet de la fiche.'}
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

            <Field label="Phrase courte" value={form.line} onChange={set('line')} maxLength={LIMITS.line} />
            <Field
              as="textarea"
              rows={3}
              label="Description"
              value={form.what}
              onChange={set('what')}
              maxLength={LIMITS.what}
              hint="Ces deux textes ne s’affichent pas sur la page. Ils servent à Google, aux IA et aux lecteurs d’écran."
            />

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Outils" value={form.tools} onChange={set('tools')} hint="Séparés par des virgules." />
              <Field
                label="Date"
                value={form.date_label}
                onChange={set('date_label')}
                maxLength={LIMITS.date}
                placeholder="Décembre 2026"
              />
            </div>

            <LongText value={form.body} onChange={set('body')} />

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
                      disabled={missing.length > 0}
                      onClick={() => save(true, (name) => `${name} est enregistré.`)}
                      className="portfolio-action portfolio-action-primary disabled:opacity-45"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      disabled={!form.name.trim()}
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
                      disabled={missing.length > 0}
                      onClick={() => save(true, (name) => `${name} rejoint le classeur.`)}
                      className="portfolio-action portfolio-action-primary disabled:opacity-45"
                    >
                      Ajouter au site
                    </button>
                    <button
                      type="button"
                      disabled={!form.name.trim()}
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
                {missing.length > 0 && (
                  <p className="text-[13px] text-os-body">Pour le site, il manque {missing.join(', ')}.</p>
                )}
              </div>
            </div>
          </fieldset>
        </form>
      </div>
    </>
  );
};

export default ProjectEditor;
