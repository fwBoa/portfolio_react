import { useState, useMemo, useDeferredValue } from 'react';
import { marked } from 'marked';
import {
  createPost,
  updatePost,
  publishPost,
  deletePost,
  slugify,
} from '../api-helpers';

/**
 * Éditeur d'une note.
 *
 * Trois partis pris
 * -----------------
 * 1. Aperçu côte à côte plutôt qu'un onglet. Écrire du markdown sans voir le
 *    résultat oblige à alterner, ce qui casse le fil. L'aperçu est rendu avec
 *    le même moteur `marked` que le build, donc ce qui s'affiche ici est ce
 *    qui sera publié.
 *
 * 2. L'aperçu n'est PAS assaini ici. Il est injecté dans la page courante, et
 *    son contenu est celui de l'auteur lui-même : le risque est nul. L'étape
 *    qui compte est le build, où le HTML est assaini avant d'être figé — c'est
 *    là que le contenu quitte la confiance de l'auteur.
 *
 * 3. Le slug se dérive du titre tant qu'on n'y a pas touché à la main. Dès
 *    qu'il est modifié manuellement, il n'est plus écrasé : un slug se
 *    choisit, il ne doit pas changer sous les doigts de l'auteur.
 *
 * Une note publiée ne peut pas redevenir brouillon (contrainte de la base) :
 * le bouton correspondant est donc absent, et le serveur refuse de toute façon.
 *
 * Les thèmes viennent de `src/lib/themes.js`, la même liste que celle utilisée
 * par l'API pour valider — deux listes séparées auraient fini par diverger.
 * Le choix est multiple : une note sur « LangChain chez un client » relève à la
 * fois de l'IA et des Projets, et le singulier forçait à en sacrifier un.
 */
import { THEMES, normalizeThemes } from '../../lib/themes';

const fmtDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

const NoteEditor = ({ post, onSaved, onCancel, onDeleted }) => {
  const isNew = !post?.id;

  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(post?.slug));
  const [summary, setSummary] = useState(post?.summary ?? '');
  // Tableau de slugs. `normalizeThemes` tolère l'absence et l'ancienne forme
  // (chaîne unique) : un brouillon créé avant la migration ne casse rien.
  const [themeSlugs, setThemeSlugs] = useState(normalizeThemes(post?.theme_slugs));
  const [content, setContent] = useState(post?.content ?? '');
  const [metaTitle, setMetaTitle] = useState(post?.meta_title ?? '');
  const [metaDescription, setMetaDescription] = useState(post?.meta_description ?? '');
  const [ogImage, setOgImage] = useState(post?.og_image ?? '');

  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pending, setPending] = useState(false);

  const status = post?.status ?? 'draft';
  const isPublished = status === 'published';

  // Le slug suit le titre jusqu'à la première modification manuelle.
  const effectiveSlug = slugTouched ? slug : slugify(title);

  // Rendu de l'aperçu. Le calcul portait sur chaque frappe (useMemo([content]))
  // et bloquait la saisie le temps de la conversion.
  //
  // `useDeferredValue` demande à React de rendre cet aperçu en priorité basse :
  // le champ se met à jour immédiatement, la conversion suit. Mieux qu'un
  // délai fixe, React abandonne le calcul différé dès qu'une nouvelle frappe
  // arrive — les conversions intermédiaires sont donc sautées pendant une
  // saisie continue, sans minuterie à régler ni à maintenir.
  //
  // Le `# titre` en tête est rétrogradé en `##`, exactement comme le fait
  // scripts/prerender.mjs au build. Sans cela, l'aperçu montrerait deux titres
  // de niveau 1 et ne représenterait pas ce qui sera réellement publié — la
  // page publique n'a qu'un seul h1, le sien.
  const deferredContent = useDeferredValue(content);
  const previewHtml = useMemo(() => {
    try {
      const source = (deferredContent || '').replace(/^\s*#\s+(.+)$/m, '## $1');
      return marked.parse(source || '_Rien à prévisualiser pour l\'instant._');
    } catch {
      return '<p>Aperçu indisponible.</p>';
    }
  }, [deferredContent]);

  /** Enregistre sans publier. */
  const save = async () => {
    setError(null);
    setNotice(null);
    setPending(true);

    const values = {
      title,
      slug: effectiveSlug,
      summary,
      theme_slugs: themeSlugs,
      content,
      meta_title: metaTitle || null,
      meta_description: metaDescription || null,
      og_image: ogImage || null,
    };

    try {
      const saved = isNew
        ? await createPost(values)
        : await updatePost(post.id, values);
      setNotice(isNew ? 'Note créée.' : 'Modifications enregistrées.');
      onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  /** Enregistre puis publie, en déclenchant la reconstruction du site. */
  const publish = async () => {
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      // On enregistre d'abord : publier une version antérieure à ce qui est
      // affiché serait déroutant.
      const values = {
        title,
        slug: effectiveSlug,
        summary,
        theme_slugs: themeSlugs,
        content,
        meta_title: metaTitle || null,
        meta_description: metaDescription || null,
        og_image: ogImage || null,
      };

      const saved = isNew ? await createPost(values) : await updatePost(post.id, values);

      if (!saved.summary || !saved.content) {
        setError('Renseignez le résumé et le contenu avant de publier.');
        onSaved(saved);
        return;
      }

      const result = await publishPost(saved.id);
      setNotice(result.message);
      onSaved(result.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!post?.id) return;
    // Suppression définitive : elle mérite une confirmation explicite.
    const confirmed = window.confirm(
      `Supprimer « ${post.title} » définitivement ? Cette action est irréversible.`
    );
    if (!confirmed) return;

    setError(null);
    setPending(true);
    try {
      await deletePost(post.id);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  };

  const fieldClass =
    'w-full px-4 py-2.5 bg-white border border-os-border rounded-lg text-os-text text-sm focus:border-os-text transition-colors duration-300 disabled:opacity-50 scroll-mt-24';

  return (
    <div className="min-h-screen bg-os-bg text-os-text">
      {/* Barre d'action — reste visible en haut pendant l'édition. */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-os-border">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 py-3 flex flex-wrap items-center gap-3">
          <button
            onClick={onCancel}
            className="py-2 text-[11px] uppercase tracking-[0.15em] font-medium text-os-body hover:text-os-text transition-colors duration-300"
          >
            ← Retour
          </button>

          <span className="flex-1 text-xs text-os-body truncate">
            {isPublished ? (
              <>Publiée le {fmtDate(post.published_at)}</>
            ) : (
              'Brouillon — invisible sur le site'
            )}
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={remove}
              disabled={pending}
              className="px-3 py-2 text-[11px] uppercase tracking-[0.15em] font-medium text-os-body hover:text-red-700 transition-colors duration-300 disabled:opacity-40"
            >
              Supprimer
            </button>
            <button
              onClick={save}
              disabled={pending || !title || !content}
              className="px-4 py-2 border border-os-border rounded-lg text-[11px] uppercase tracking-[0.15em] font-medium text-os-text hover:border-os-text transition-colors duration-300 disabled:opacity-40"
            >
              {pending ? '…' : 'Enregistrer'}
            </button>
            {!isPublished && (
              <button
                onClick={publish}
                disabled={pending || !title || !content || !summary}
                className="px-4 py-2 bg-os-text text-white rounded-lg text-[11px] uppercase tracking-[0.15em] font-medium hover:bg-os-reading transition-colors duration-300 disabled:opacity-40"
              >
                Publier
              </button>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" className="max-w-[1600px] mx-auto px-5 sm:px-8 pb-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        {notice && (
          <div role="status" className="max-w-[1600px] mx-auto px-5 sm:px-8 pb-3">
            <p className="text-sm text-os-body">{notice}</p>
          </div>
        )}
      </header>

      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ---------------- Colonne de saisie ---------------- */}
        <div className="space-y-6">
          <div>
            <label htmlFor="f-title" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
              Titre
            </label>
            <input
              id="f-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ce que j'ai compris du RAG en production"
              className={`${fieldClass} text-base`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="f-slug" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
                Lien permanent
              </label>
              <input
                id="f-slug"
                value={effectiveSlug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(event.target.value);
                }}
                placeholder="derive-du-titre"
                className={`${fieldClass} text-xs`}
              />
              <p className="mt-1.5 text-[11px] text-os-body truncate">
                zamblezie.fr/blog/{effectiveSlug || '…'}
              </p>
            </div>

            <div>
              {/* Choix multiple : le formulaire reste valide sans thème, un
                  thème est une aide au classement, pas une obligation. */}
              <fieldset className="scroll-mt-24">
                <legend className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
                  Thèmes
                </legend>
                <div className="flex flex-wrap gap-2">
                  {/* La case est masquée (`.sr-only`) pour que le libellé fasse
                      office de bouton. Conséquence : le contour de focus
                      global, porté par l'input, tombe sur un carré de 1px
                      clippé — donc invisible. `focus-within` reporte le
                      contour sur le libellé, seul élément réellement affiché. */}
                  {THEMES.map((item) => {
                    const checked = themeSlugs.includes(item.slug);
                    return (
                      <label
                        key={item.slug}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] uppercase tracking-[0.15em] font-medium cursor-pointer transition-colors duration-300 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-os-text ${
                          checked
                            ? 'border-os-text bg-os-surface text-os-text'
                            : 'border-os-border text-os-body hover:border-os-text hover:text-os-text'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setThemeSlugs((prev) =>
                              prev.includes(item.slug)
                                ? prev.filter((slug) => slug !== item.slug)
                                : // L'ordre suit toujours celui de la liste :
                                  // l'affichage reste donc stable d'une note à
                                  // l'autre, quel que soit l'ordre des clics.
                                  THEMES.map((t) => t.slug).filter(
                                    (slug) => slug === item.slug || prev.includes(slug)
                                  )
                            )
                          }
                          className="sr-only"
                        />
                        {checked && (
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                        {item.label}
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-os-body">
                  Plusieurs choix possibles. Facultatif.
                </p>
              </fieldset>
            </div>
          </div>

          <div>
            <label htmlFor="f-summary" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
              Résumé — affiché dans la liste et sous le titre
            </label>
            <textarea
              id="f-summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              rows={3}
              placeholder="Une ou deux phrases qui disent de quoi parle la note."
              className={`${fieldClass} resize-y leading-relaxed`}
            />
          </div>

          <div>
            <label htmlFor="f-content" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
              Contenu — markdown
            </label>
            <textarea
              id="f-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={26}
              placeholder={'## Une section\n\nUn paragraphe.\n\n- un point\n- un autre\n\n`du code en ligne`\n\n```js\nconsole.log("bloc de code");\n```'}
              className={`${fieldClass} font-mono text-[13px] leading-relaxed resize-y`}
            />
          </div>

          <details className="border border-os-border rounded-lg">
            <summary className="px-4 py-3 text-[11px] uppercase tracking-[0.15em] font-medium text-os-body cursor-pointer hover:text-os-text transition-colors duration-300">
              Référencement (facultatif)
            </summary>
            <div className="px-4 pb-4 space-y-4">
              <div>
                <label htmlFor="f-meta-title" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
                  Titre dans les résultats — {metaTitle.length}/70
                </label>
                <input
                  id="f-meta-title"
                  value={metaTitle}
                  onChange={(event) => setMetaTitle(event.target.value)}
                  placeholder={title || 'Par défaut, le titre de la note'}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="f-meta-desc" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
                  Description dans les résultats — {metaDescription.length}/200
                </label>
                <textarea
                  id="f-meta-desc"
                  value={metaDescription}
                  onChange={(event) => setMetaDescription(event.target.value)}
                  rows={3}
                  placeholder={summary || 'Par défaut, le résumé'}
                  className={`${fieldClass} resize-y`}
                />
              </div>
              <div>
                <label htmlFor="f-og-image" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-2">
                  Image de partage — URL complète
                </label>
                <input
                  id="f-og-image"
                  value={ogImage}
                  onChange={(event) => setOgImage(event.target.value)}
                  placeholder="https://zamblezie.fr/og-image.png"
                  className={fieldClass}
                />
                <p className="mt-1.5 text-[11px] text-os-body leading-relaxed">
                  Format attendu : 1200 × 630. Laissée vide, l'image du site est
                  utilisée — ce qui convient à la plupart des notes.
                </p>
              </div>
            </div>
          </details>
        </div>

        {/* ---------------- Colonne d'aperçu ---------------- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <span className="block text-[11px] uppercase tracking-[0.15em] font-medium text-os-body mb-4">
            Aperçu
          </span>
          {/* L'aperçu reprend la typographie de lecture de la page publique
              (.article-body) : ce qu'on voit ici est ce qui sera publié. */}
          <div className="border border-os-border rounded-lg p-6 sm:p-8 bg-white max-h-[70vh] overflow-y-auto">
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight leading-tight mb-4">
              {title || 'Sans titre'}
            </h1>
            {summary && (
              <p className="text-base leading-relaxed text-os-body border-l-2 border-os-text pl-4 mb-8">
                {summary}
              </p>
            )}
            <div
              className="article-body"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteEditor;
