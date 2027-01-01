import { Fragment } from 'react';
import { useLang } from '../../hooks/useLang';
import { hasEnglish, toEnglish, toFrench } from '../../lib/lang';

const NAMES = { fr: 'Français', en: 'English' };

/**
 * FR / EN : la même page dans l'autre langue. Depuis une note, qui n'existe
 * qu'en français, l'anglais mène à l'accueil.
 */
const LangSwitch = () => {
  const { lang, path, t } = useLang();
  const href = { fr: toFrench(path), en: hasEnglish(path) ? toEnglish(path) : '/en' };

  return (
    <span className="lang-switch" role="group" aria-label={t('Langue', 'Language')}>
      {['fr', 'en'].map((code) => (
        <Fragment key={code}>
          {code === 'en' && <i aria-hidden="true">/</i>}
          <a
            href={href[code]}
            hrefLang={code}
            lang={code}
            aria-label={NAMES[code]}
            aria-current={code === lang ? 'true' : undefined}
          >
            {code.toUpperCase()}
          </a>
        </Fragment>
      ))}
    </span>
  );
};

export default LangSwitch;
