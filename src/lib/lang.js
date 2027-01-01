/**
 * Langues du site : le français à la racine, l'anglais sous /en.
 *
 * Partagé par le navigateur, le build et l'administration : ce module reste donc
 * sans dépendance. Une page se désigne par son adresse française.
 */

export const langOf = (path) => (/^\/en(\/|$)/.test(path) ? 'en' : 'fr');

/** Les notes n'existent qu'en français. */
export const hasEnglish = (path) => !path.startsWith('/blog');

/** `/projets/lys` → `/en/projects/lys`. Une page sans version anglaise garde son adresse. */
export const toEnglish = (path) =>
  hasEnglish(path)
    ? `/en${path.replace(/^\/projets/, '/projects').replace(/^\/(?=#|$)/, '')}`
    : path;

/** `/en/projects/lys` → `/projets/lys`. */
export const toFrench = (path) =>
  langOf(path) === 'fr' ? path : path.slice(3).replace(/^\/projects/, '/projets') || '/';

/**
 * Texte saisi dans l'administration : `line` en français, `line_en` en anglais.
 * Sans traduction, la version anglaise montre le français plutôt qu'un trou.
 */
export const pick = (source, key, lang) => (lang === 'en' && source[`${key}_en`]) || source[key];
