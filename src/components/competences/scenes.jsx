import laptop from '../../assets/competences/ordinateur.webp';
import phone from '../../assets/competences/telephone.webp';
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

const AGENT_STATUS = [
  'En attente',
  'En attente',
  'Lit la demande',
  'Consulte vos outils',
  'Rédige le devis',
  'Terminé',
  'Terminé',
];

const FOUND = [
  { source: 'Agenda', result: 'Mardi est libre' },
  { source: 'Tarifs', result: '180 € la journée' },
];

const Agents = ({ step }) => (
  <div className="sk-flow">
    <svg className="sk-wires" viewBox="0 0 360 262" preserveAspectRatio="none">
      <path className={step === 2 ? 'is-live' : ''} d="M180 42V72" />
      <path
        className={step === 3 ? 'is-live' : ''}
        d="M88 150V135H272V150M180 120V135"
      />
    </svg>
    <div className="sk-node sk-ask">
      <ToolLogo name="n8n" size={18} />
      Un studio mardi, quel prix&nbsp;?
    </div>
    <div className="sk-node sk-agent">
      <ToolLogo name="Claude" size={18} />
      <Swap>{AGENT_STATUS[step]}</Swap>
    </div>
    <div className="sk-sources">
      {FOUND.map(({ source, result }) => (
        <div key={source} className="sk-node">
          <small>{source}</small>
          <span>{result}</span>
        </div>
      ))}
    </div>
    <div className="sk-approve">
      <Swap>{step >= 5 ? 'Devis prêt\u00a0: 180\u00a0€' : 'Devis'}</Swap>
      <span className="sk-send">
        <Swap>{step >= 6 ? 'Envoyé' : 'Envoyer'}</Swap>
      </span>
    </div>
  </div>
);

const ANSWER = 'Deux jours par semaine, au choix.'.split(' ');

const Assistant = () => (
  <div className="sk-chat">
    <div className="sk-question">Combien de jours de télétravail&nbsp;?</div>
    <div className="sk-docs">
      {[0, 1, 2].map((n) => (
        <div key={n}>
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
    <div className="sk-answer">
      {ANSWER.map((word, n) => (
        <span key={word} style={{ '--n': n }}>
          {word}{' '}
        </span>
      ))}
      <small>Source&nbsp;: guide interne, page 4</small>
    </div>
    <div className="sk-action">Poser mes jours</div>
  </div>
);

const Delivery = ({ step }) => {
  const scan =
    step < 2
      ? 'En attente'
      : step === 2
        ? 'Clé secrète exposée\u00a0: arrêt'
        : 'Clé retirée, aucune faille';

  const checks = [
    { name: 'Analyse de sécurité', status: scan, done: step >= 3, failed: step === 2 },
    { name: 'Tests', status: step >= 4 ? 'Tout passe' : 'En attente', done: step >= 4 },
    { name: 'Déploiement', status: step >= 5 ? 'En ligne' : 'En attente', done: step >= 5 },
  ];

  return (
    <div className="sk-pipe">
      <code>git push</code>
      {checks.map(({ name, status, done, failed }) => (
        <div
          key={name}
          className={`sk-stage ${done ? 'is-done' : ''} ${failed ? 'is-failed' : ''}`}
        >
          <span className="sk-state">
            {failed ? (
              <svg className="sk-cross" viewBox="0 0 20 20">
                <path d="M6 6l8 8M14 6l-8 8" />
              </svg>
            ) : (
              <Check />
            )}
          </span>
          <div>
            <b>{name}</b>
            <small>
              <Swap>{status}</Swap>
            </small>
          </div>
        </div>
      ))}
    </div>
  );
};

const SCENES = { apps: Apps, agents: Agents, ia: Assistant, livraison: Delivery };

/** L'illustration redit ce que la carte explique : elle est décorative. */
const Scene = ({ id, step }) => {
  const Drawing = SCENES[id];
  const passed = Array.from({ length: step }, (_, n) => `from-${n + 1}`).join(' ');

  return (
    <div className={`sk-scene ${passed}`} aria-hidden="true">
      <Drawing step={step} />
    </div>
  );
};

export default Scene;
