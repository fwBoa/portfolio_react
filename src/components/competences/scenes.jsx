import laptop from '../../assets/competences/ordinateur.webp';
import phone from '../../assets/competences/telephone.webp';
import closeUp from '../../assets/competences/telephone-gros-plan.webp';
import studioA from '../../assets/competences/studio-a.webp';
import studioB from '../../assets/competences/studio-b.webp';
import studioC from '../../assets/competences/studio-c.webp';
import { useLang } from '../../hooks/useLang';
import ToolLogo from './ToolLogo';

/**
 * Illustrations des cartes Compétences.
 *
 * Chaque scène reçoit l'étape en cours. Le conteneur porte les classes
 * `from-1`, `from-2`… de toutes les étapes déjà passées : le CSS s'en sert
 * pour les déplacements, le JSX ne change que les textes.
 */

/** Texte qui change d'une étape à l'autre, avec un court fondu. */
const Swap = ({ children }) => (
  <span key={children} className="sk-swap">
    {children}
  </span>
);

const Check = () => (
  <svg className="sk-check" viewBox="0 0 20 20">
    <path d="M4.5 10.5l3.6 3.6 7.4-8" />
  </svg>
);

const HOURS = ['10:00', '12:00', '14:00', '16:00', '18:00'];

/** Une ligne du planning : la photo du studio et ses réservations. */
const Row = ({ name, photo, children }) => (
  <div className="sk-row">
    <img src={photo} alt="" width="300" height="264" loading="lazy" decoding="async" />
    <span>{name}</span>
    {children}
  </div>
);

const Slot = ({ title, at, hours, tone }) => (
  <div
    className={`sk-slot is-${tone}`}
    style={{ '--at': HOURS.indexOf(at), '--hours': hours / 2 }}
  >
    {title}
    <small>{at}</small>
  </div>
);

/* Les appareils sont des images, leurs écrans du HTML posé dessus : les
   matrices des écrans, dans le CSS, viennent de la caméra du rendu 3D. */
const Apps = ({ step }) => {
  const { t } = useLang();
  const day = t('Mardi 12 janvier', 'Tuesday, January 12');

  return (
    <div className="sk-mock">
      <div className="sk-kit">
        <div className="sk-device">
          <img src={laptop} alt="" width="1440" height="930" loading="lazy" decoding="async" />
          <div className="sk-screen sk-desk">
            <div className="sk-side">
              <i />
              <i />
              <i />
            </div>
            <div className="sk-head">
              <strong>{t('Planning', 'Schedule')}</strong>
              <span>{day}</span>
            </div>
            <div className="sk-hours">
              {HOURS.map((hour) => (
                <span key={hour}>{hour}</span>
              ))}
            </div>
            <Row name="Studio A" photo={studioA}>
              <Slot title="Portrait" at="10:00" hours={4} tone="sand" />
            </Row>
            <Row name="Studio B" photo={studioB}>
              <Slot title="Packshot" at="14:00" hours={4} tone="teal" />
            </Row>
            <Row name="Studio C" photo={studioC}>
              <Slot title={t('Mode', 'Fashion')} at="10:00" hours={3} tone="clay" />
              <Slot title="Lookbook" at="16:00" hours={3.8} tone="new" />
            </Row>
          </div>
        </div>
        <div className="sk-device sk-hand">
          <img src={phone} alt="" width="1440" height="930" loading="lazy" decoding="async" />
          <div className="sk-screen sk-phone">
            <img src={studioC} alt="" width="620" height="660" loading="lazy" decoding="async" />
            <i className="sk-notch" />
            <div className="sk-sheet">
              <strong>Studio C</strong>
              <small>{day}</small>
              <div className="sk-times">
                <span>14:00</span>
                <span className="is-picked">16:00</span>
                <span>18:00</span>
              </div>
              <div className="sk-cta">
                {step >= 4 && <Check />}
                <Swap>{step >= 4 ? t('Réservé', 'Booked') : t('Réserver', 'Book')}</Swap>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* La dernière notification passe devant, comme sur un vrai téléphone. */
const NOTICES = [
  { tool: 'n8n', title: ['Nouvelle demande', 'New request'], text: ['Un studio mardi, quel prix\u00a0?', 'A studio on Tuesday, how much?'] },
  { tool: 'MCP', title: ['Mardi est libre', 'Tuesday is free'], text: ['Tarif\u00a0: 180\u00a0€ la journée', 'Rate: €180 per day'] },
  { tool: 'Claude', title: ['Devis prêt', 'Quote ready'], text: ['Studio C, mardi 12 janvier, 180\u00a0€', 'Studio C, January 12, €180'] },
];

const Agents = ({ step }) => {
  const { t } = useLang();

  return (
    <div className="sk-mock">
      <div className="sk-near">
        <img src={closeUp} alt="" width="936" height="1044" loading="lazy" decoding="async" />
        <div className="sk-screen sk-lock">
          <img src={studioC} alt="" width="620" height="660" loading="lazy" decoding="async" />
          <i className="sk-notch" />
          <div className="sk-clock">
            {t('Mardi 5 janvier', 'Tuesday, January 5')}
            <strong>07:42</strong>
          </div>
          {NOTICES.map(({ tool, title, text }, n) => (
            <div
              key={tool}
              className={`sk-notice ${step > n ? 'is-here' : ''}`}
              style={{ '--row': Math.max(0, step - n - 1) }}
            >
              <u>
                <ToolLogo name={tool} size={23} />
              </u>
              <div>
                <b>{t(...title)}</b>
                <small>{t(...text)}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const DOCS = [
  ['Contrat', 'Contract'],
  ['Guide RH', 'HR guide'],
  ['Planning', 'Schedule'],
];
const CHAT_STATUS = [
  ['Prêt', 'Ready'],
  ['Lecture', 'Reading'],
  ['Recherche', 'Searching'],
  ['Rédaction', 'Writing'],
  ['Répondu', 'Answered'],
];

/* Le bon document sort du lot, puis se range à côté de la réponse : la source
   reste sous les yeux. */
const Assistant = ({ step }) => {
  const { t } = useLang();
  const answer = t('Deux jours par semaine, au choix.', 'Two days a week, you choose which.').split(' ');

  return (
    <div className="sk-panel">
      <div className="sk-bar">
        {t('Assistant interne', 'Internal assistant')}
        <Swap>{t(...CHAT_STATUS[step])}</Swap>
      </div>
      <div className="sk-chat">
        <div className="sk-question">{t('Combien de jours de télétravail\u00a0?', 'How many remote days do I get?')}</div>
        <div className="sk-found">
          {DOCS.map((name) => (
            <div key={name[0]} className="sk-doc">
              <i />
              <i />
              <i />
              <i />
              <span>{t(...name)}</span>
            </div>
          ))}
          <div className="sk-answer">
            <p>
              {answer.map((word, n) => (
                <span key={word} style={{ '--n': n }}>
                  {word}{' '}
                </span>
              ))}
            </p>
            <small>{t('Source\u00a0: guide RH, page\u00a04', 'Source: HR guide, page\u00a04')}</small>
          </div>
        </div>
        <div className="sk-action">{t('Poser mes jours', 'Book my days')}</div>
      </div>
    </div>
  );
};

/* `from` et `done` : l'étape où le contrôle démarre, puis celle où il passe. */
const CHECKS = [
  {
    name: ['Sécurité', 'Security'],
    waiting: ['Secrets et dépendances', 'Secrets and dependencies'],
    passed: ['Clé retirée, aucune faille', 'Key removed, no vulnerabilities'],
    time: '8 s',
    from: 1,
    done: 3,
  },
  {
    name: ['Tests', 'Tests'],
    waiting: ['Environnement isolé', 'Isolated environment'],
    passed: ['24 tests réussis', '24 tests passed'],
    time: '24 s',
    from: 3,
    done: 4,
  },
  {
    name: ['Déploiement', 'Deployment'],
    waiting: ['Production', 'Production'],
    passed: ['Version 2.4 en ligne', 'Version 2.4 is live'],
    time: '11 s',
    from: 4,
    done: 5,
  },
];

const RUNNING = ['En cours', 'Running'];
const PUSH_STATUS = [
  ['Prêt', 'Ready'],
  RUNNING,
  ['Bloqué', 'Blocked'],
  RUNNING,
  RUNNING,
  ['En ligne', 'Live'],
];

const Delivery = ({ step }) => {
  const { t } = useLang();
  const stateOf = ({ from, done }) => {
    if (step >= done) return 'done';
    if (step < from) return 'idle';
    return step === 2 ? 'failed' : 'running';
  };

  return (
    <div className="sk-panel">
      <div className="sk-bar">
        <code>git push</code>
        <Swap>{t(...PUSH_STATUS[step])}</Swap>
      </div>
      {CHECKS.map((check) => {
        const state = stateOf(check);
        const detail = {
          idle: check.waiting,
          running: check.waiting,
          failed: ['Clé secrète exposée', 'Secret key exposed'],
          done: check.passed,
        }[state];

        return (
          <div key={check.name[0]} className={`sk-stage is-${state}`}>
            <span className="sk-state">
              {state === 'failed' ? (
                <svg className="sk-cross" viewBox="0 0 20 20">
                  <path d="M6 6l8 8M14 6l-8 8" />
                </svg>
              ) : (
                <Check />
              )}
            </span>
            <div>
              <b>{t(...check.name)}</b>
              <Swap>{t(...detail)}</Swap>
            </div>
            <small>{check.time}</small>
          </div>
        );
      })}
    </div>
  );
};

const SCENES = { apps: Apps, agents: Agents, ia: Assistant, livraison: Delivery };

/**
 * L'illustration redit ce que la carte explique : elle est décorative.
 * `data-nosnippet` évite que Google reprenne ses textes d'exemple dans
 * l'extrait affiché sous le lien du site.
 */
const Scene = ({ id, step }) => {
  const Drawing = SCENES[id];
  const passed = Array.from({ length: step }, (_, n) => `from-${n + 1}`).join(' ');

  return (
    <div className={`sk-scene ${passed}`} aria-hidden="true" data-nosnippet="">
      <Drawing step={step} />
    </div>
  );
};

export default Scene;
