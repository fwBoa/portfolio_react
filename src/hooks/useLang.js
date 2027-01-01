import { createContext, useContext } from 'react';
import { langOf, toEnglish } from '../lib/lang';

/**
 * Langue d'une page, déduite de son adresse.
 *
 * `t('français', 'english')` garde les deux textes côte à côte : on ne modifie
 * pas l'un sans voir l'autre. `to('/projets')` donne l'adresse dans la langue
 * de la page ; une ancre seule (`#contact`) reste telle quelle.
 */
export const readLang = (path) => {
  const lang = langOf(path);
  return {
    path,
    lang,
    t: (fr, en) => (lang === 'en' ? en : fr),
    to: (href) => (lang === 'en' && href.startsWith('/') ? toEnglish(href) : href),
  };
};

export const LangContext = createContext(readLang('/'));

export const useLang = () => useContext(LangContext);
