import laptop from '../../assets/competences/ordinateur.webp';
import phone from '../../assets/competences/telephone.webp';
import closeUp from '../../assets/competences/telephone-gros-plan.webp';
import studioA from '../../assets/competences/studio-a.webp';
import studioB from '../../assets/competences/studio-b.webp';
import studioC from '../../assets/competences/studio-c.webp';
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
const Apps = ({ step }) => (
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
            <strong>Planning</strong>
            <span>Mardi 12 janvier</span>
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
            <Slot title="Mode" at="10:00" hours={3} tone="clay" />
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
            <small>Mardi 12 janvier</small>
            <div className="sk-times">
              <span>14:00</span>
              <span className="is-picked">16:00</span>
              <span>18:00</span>
            </div>
            <div className="sk-cta">
              {step >= 4 && <Check />}
              <Swap>{step >= 4 ? 'Réservé' : 'Réserver'}</Swap>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* La dernière notification passe devant, comme sur un vrai téléphone. */
const NOTICES = [
  { tool: 'n8n', title: 'Nouvelle demande', text: 'Un studio mardi, quel prix\u00a0?' },
  { tool: 'MCP', title: 'Mardi est libre', text: 'Tarif\u00a0: 180\u00a0€ la journée' },
  { tool: 'Claude', title: 'Devis prêt', text: 'Studio C, mardi 12 janvier, 180\u00a0€' },
];

const Agents = ({ step }) => (
  <div className="sk-mock">
    <div className="sk-near">
      <img src={closeUp} alt="" width="936" height="1044" loading="lazy" decoding="async" />
      <div className="sk-screen sk-lock">
        <img src={studioC} alt="" width="620" height="660" loading="lazy" decoding="async" />
        <i className="sk-notch" />
        <div className="sk-clock">
          Mardi 5 janvier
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
              <b>{title}</b>
              <small>{text}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const DOCS = ['Contrat', 'Guide RH', 'Planning'];
const ANSWER = 'Deux jours par semaine, au choix.'.split(' ');
const CHAT_STATUS = ['Prêt', 'Lecture', 'Recherche', 'Rédaction', 'Répondu'];

/* Le bon document sort du lot, puis se range à côté de la réponse : la source
   reste sous les yeux. */
const Assistant = ({ step }) => (
  <div className="sk-panel">
    <div className="sk-bar">
      Assistant interne
      <Swap>{CHAT_STATUS[step]}</Swap>
    </div>
    <div className="sk-chat">
      <div className="sk-question">Combien de jours de télétravail&nbsp;?</div>
      <div className="sk-found">
        {DOCS.map((name) => (
          <div key={name} className="sk-doc">
            <i />
            <i />
            <i />
            <i />
            <span>{name}</span>
          </div>
        ))}
        <div className="sk-answer">
          <p>
            {ANSWER.map((word, n) => (
              <span key={word} style={{ '--n': n }}>
                {word}{' '}
              </span>
            ))}
          </p>
          <small>Source&nbsp;: guide RH, page&nbsp;4</small>
        </div>
      </div>
      <div className="sk-action">Poser mes jours</div>
    </div>
  </div>
);

/* `from` et `done` : l'étape où le contrôle démarre, puis celle où il passe. */
const CHECKS = [
  {
    name: 'Sécurité',
    waiting: 'Secrets et dépendances',
    passed: 'Clé retirée, aucune faille',
    time: '8 s',
    from: 1,
    done: 3,
  },
  {
    name: 'Tests',
    waiting: 'Environnement isolé',
    passed: '24 tests réussis',
    time: '24 s',
    from: 3,
    done: 4,
  },
  {
    name: 'Déploiement',
    waiting: 'Production',
    passed: 'Version 2.4 en ligne',
    time: '11 s',
    from: 4,
    done: 5,
  },
];

const PUSH_STATUS = ['Prêt', 'En cours', 'Bloqué', 'En cours', 'En cours', 'En ligne'];

const Delivery = ({ step }) => {
  const stateOf = ({ from, done }) => {
    if (step >= done) return 'done';
    if (step < from) return 'idle';
    return step === 2 ? 'failed' : 'running';
  };

  return (
    <div className="sk-panel">
      <div className="sk-bar">
        <code>git push</code>
        <Swap>{PUSH_STATUS[step]}</Swap>
      </div>
      {CHECKS.map((check) => {
        const state = stateOf(check);
        const detail = {
          idle: check.waiting,
          running: check.waiting,
          failed: 'Clé secrète exposée',
          done: check.passed,
        }[state];

        return (
          <div key={check.name} className={`sk-stage is-${state}`}>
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
              <b>{check.name}</b>
              <Swap>{detail}</Swap>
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
