import { useEffect, useRef, useState } from 'react';
import { pageImageUrl, savePageImage } from '../api';
import { LIMITS } from '../../lib/project-format';
import Field from '../Field';
import FileDrop from '../FileDrop';
import { prepareImage } from './image';

const emptyPart = () => ({ title: '', title_en: '', text: '', text_en: '', images: [] });

/** Copie de `list` où l'élément `from` a pris la place `to`. */
const moved = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

const TOOL =
  'grid min-h-9 min-w-8 place-items-center rounded-md px-1.5 text-[13px] text-os-body hover:bg-os-surface hover:text-os-text disabled:opacity-25 disabled:hover:bg-transparent';

/** Déplacer et retirer : les mêmes boutons pour une partie et pour une image. */
const Tools = ({ name, at, count, arrows, onMove, onRemove }) => (
  <div className="flex flex-none items-center">
    {[-1, 1].map((delta) => (
      <button
        key={delta}
        type="button"
        aria-label={`${delta < 0 ? 'Avancer' : 'Reculer'} ${name}`}
        disabled={at + delta < 0 || at + delta >= count}
        onClick={() => onMove(at + delta)}
        className={TOOL}
      >
        <span aria-hidden="true">{arrows[delta < 0 ? 0 : 1]}</span>
      </button>
    ))}
    <button type="button" aria-label={`Retirer ${name}`} onClick={onRemove} className={`${TOOL} ml-auto hover:text-red-700`}>
      <span aria-hidden="true">✕</span>
    </button>
  </div>
);

const CAPTION = 'w-full rounded-md border border-[#a9c4c4] px-2.5 py-2 text-sm';

const Picture = ({ image, at, count, onChange, onMove, onRemove }) => {
  const set = (key) => (event) => onChange({ ...image, [key]: event.target.value });
  const name = `l’image ${at + 1}`;
  return (
    <li className="rounded-lg border border-os-border bg-white p-1.5 sm:p-2">
      <img
        src={pageImageUrl(image.hash)}
        alt={image.alt || image.caption || ''}
        className="h-28 w-full rounded-md bg-os-surface object-contain"
      />
      <Tools name={name} at={at} count={count} arrows={['←', '→']} onMove={onMove} onRemove={onRemove} />
      <input
        aria-label={`Légende de ${name}`}
        placeholder="Légende"
        value={image.caption}
        onChange={set('caption')}
        maxLength={LIMITS.caption}
        className={CAPTION}
      />
      <input
        aria-label={`Légende de ${name} en anglais`}
        placeholder="En anglais"
        lang="en"
        value={image.caption_en ?? ''}
        onChange={set('caption_en')}
        maxLength={LIMITS.caption}
        className={`${CAPTION} mt-1.5`}
      />
      <details className="text-sm">
        <summary className="flex min-h-9 cursor-pointer items-center px-1 text-[13px] text-os-body hover:text-os-text">
          Détails{image.link || image.alt ? ' ✓' : ''}
        </summary>
        <div className="grid gap-3 pb-1 pt-1">
          <Field label="Lien au clic" type="url" placeholder="https://" value={image.link ?? ''} onChange={set('link')} />
          <Field
            label="Description"
            value={image.alt}
            onChange={set('alt')}
            maxLength={LIMITS.alt}
            hint="Pour Google et les lecteurs d’écran."
          />
          <Field
            label="Description en anglais"
            lang="en"
            value={image.alt_en ?? ''}
            onChange={set('alt_en')}
            maxLength={LIMITS.alt}
          />
        </div>
      </details>
    </li>
  );
};

const Part = ({ part, at, count, onChange, onMove, onRemove, onBusy }) => {
  const [sending, setSending] = useState(0);
  const [error, setError] = useState(null);
  const [textOpen] = useState(Boolean(part.text || part.text_en));
  const set = (key) => (event) => onChange((prev) => ({ ...prev, [key]: event.target.value }));
  const name = part.title ? `« ${part.title} »` : `la partie ${at + 1}`;

  // Une image à la fois : elles arrivent dans l'ordre où elles ont été choisies,
  // et un échec n'emporte pas les autres.
  const add = async (files) => {
    const room = LIMITS.images - part.images.length;
    setError(files.length > room ? `${LIMITS.images} images au maximum par partie.` : null);
    const kept = files.slice(0, room);
    setSending(kept.length);
    onBusy(1);
    for (const file of kept) {
      try {
        const { data } = await prepareImage(file);
        const { hash } = await savePageImage(data);
        onChange((prev) => ({ ...prev, images: [...prev.images, { hash, caption: '', caption_en: '', alt: '', alt_en: '', link: '' }] }));
      } catch (err) {
        setError(`${file.name} : ${err.message}`);
      }
      setSending((left) => left - 1);
    }
    onBusy(-1);
  };

  const images = (change) => onChange((prev) => ({ ...prev, images: change(prev.images) }));

  return (
    <li className="rounded-xl border border-os-border p-3 sm:p-5">
      <div className="mb-2 flex items-center gap-2">
        <input
          aria-label={`Titre de la partie ${at + 1}`}
          placeholder="Titre de la partie"
          value={part.title}
          onChange={set('title')}
          maxLength={LIMITS.partTitle}
          className="min-w-0 flex-1 rounded-lg border border-[#a9c4c4] px-3 py-2.5 font-display text-lg font-bold text-os-text"
        />
        <Tools
          name={name}
          at={at}
          count={count}
          arrows={['▲', '▼']}
          onMove={onMove}
          onRemove={() => {
            const filled = part.images.length > 0 || part.text;
            if (!filled || window.confirm(`Retirer ${name} et son contenu ?`)) onRemove();
          }}
        />
      </div>
      <input
        aria-label={`Titre de la partie ${at + 1} en anglais`}
        placeholder="Titre en anglais"
        lang="en"
        value={part.title_en ?? ''}
        onChange={set('title_en')}
        maxLength={LIMITS.partTitle}
        className="mb-3 w-full rounded-lg border border-[#a9c4c4] px-3 py-2.5 text-os-text"
      />

      {part.images.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-3">
          {part.images.map((image, n) => (
            <Picture
              // La même image peut servir deux fois dans une partie.
              key={`${image.hash}-${part.images.slice(0, n).filter(({ hash }) => hash === image.hash).length}`}
              image={image}
              at={n}
              count={part.images.length}
              onChange={(next) => images((list) => list.map((item, i) => (i === n ? next : item)))}
              onMove={(to) => images((list) => moved(list, n, to))}
              onRemove={() => images((list) => list.filter((_, i) => i !== n))}
            />
          ))}
        </ul>
      )}

      <FileDrop
        accept="image/*"
        label={`Images de la partie ${at + 1}`}
        multiple
        disabled={sending > 0 || part.images.length >= LIMITS.images}
        onFile={add}
      >
        <span className="px-1" role="status">
          {sending > 0 ? `Envoi des images… ${sending} à venir` : 'Déposer des images ou choisir des fichiers'}
        </span>
      </FileDrop>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <details className="mt-1" open={textOpen}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm text-os-body hover:text-os-text">
          Texte sous les images
        </summary>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            as="textarea"
            rows={3}
            label="En français"
            value={part.text}
            onChange={set('text')}
            maxLength={LIMITS.partText}
            hint="Facultatif. Un lien s’écrit [texte](https://adresse)."
          />
          <Field
            as="textarea"
            rows={3}
            label="En anglais"
            lang="en"
            value={part.text_en ?? ''}
            onChange={set('text_en')}
            maxLength={LIMITS.partText}
          />
        </div>
      </details>
    </li>
  );
};

/**
 * Page d'un projet : des parties, chacune avec un titre et des images.
 *
 * `onChange` reçoit une fonction, comme un setState : les images arrivent l'une
 * après l'autre pendant que l'auteur continue d'écrire. `onBusy(±1)` signale un
 * envoi en cours, pour ne pas enregistrer une page incomplète.
 */
const PageEditor = ({ page, onChange, onBusy }) => {
  // Une clé stable par partie : elle garde son envoi en cours quand on la déplace.
  const keys = useRef([]);
  const next = useRef(0);
  while (keys.current.length < page.length) keys.current.push(next.current++);
  const list = useRef(null);
  const added = useRef(false);

  useEffect(() => {
    if (!added.current) return;
    added.current = false;
    list.current.lastElementChild.querySelector('input').focus();
  }, [page.length]);

  const update = (key) => (change) =>
    onChange((prev) => prev.map((part, i) => (keys.current[i] === key ? change(part) : part)));

  return (
    <div>
      {page.length > 0 && (
        <ol ref={list} className="mb-3 grid grid-cols-[minmax(0,1fr)] gap-3">
          {page.map((part, at) => {
            const key = keys.current[at];
            return (
              <Part
                key={key}
                part={part}
                at={at}
                count={page.length}
                onBusy={onBusy}
                onChange={update(key)}
                onMove={(to) => {
                  keys.current = moved(keys.current, at, to);
                  onChange((prev) => moved(prev, at, to));
                }}
                onRemove={() => {
                  keys.current = keys.current.filter((_, i) => i !== at);
                  onChange((prev) => prev.filter((_, i) => i !== at));
                }}
              />
            );
          })}
        </ol>
      )}
      {page.length < LIMITS.parts && (
        <button
          type="button"
          onClick={() => {
            added.current = true;
            onChange((prev) => [...prev, emptyPart()]);
          }}
          className="portfolio-action"
        >
          Ajouter une partie
        </button>
      )}
    </div>
  );
};

export default PageEditor;
