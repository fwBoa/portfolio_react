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

const Apps = ({ step }) => (
  <div className="sk-apps">
    <div className="sk-frame sk-web">
      <div className="sk-dots">
        <i />
        <i />
        <i />
      </div>
      <strong>
        Réservez
        <br />
        un studio
      </strong>
      <span className="sk-cta">Voir les studios</span>
      <span className="sk-photo" />
    </div>
    <div className="sk-frame sk-desk">
      <div className="sk-side">
        <i />
        <i />
        <i />
      </div>
      <div className="sk-plan">
        <strong>Planning</strong>
        <div>
          Studio A<span>10:00</span>
        </div>
        <div>
          Studio B<span>14:30</span>
        </div>
        <div className="sk-new">
          Studio C<span>16:00</span>
        </div>
      </div>
    </div>
    <div className="sk-frame sk-phone">
      <span className="sk-photo" />
      <strong>Studio C</strong>
      <small>16:00</small>
      <span className="sk-cta">
        <Swap>{step >= 4 ? 'Réservé' : 'Réserver'}</Swap>
      </span>
    </div>
  </div>
);

const AGENT_STATUS = [
  'En attente',
  'En attente',
  'Lit la demande',
  'Vérifie les infos',
  'Rédige le devis',
  'Terminé',
  'Terminé',
];

const Agents = ({ step }) => (
  <div className="sk-flow">
    <svg className="sk-wires" viewBox="0 0 360 300" preserveAspectRatio="none">
      <path className={step === 2 ? 'is-live' : ''} d="M180 58V100" />
      <path
        className={step === 3 ? 'is-live' : ''}
        d="M62 204V178H298V204M180 150V204"
      />
    </svg>
    <div className="sk-node sk-ask">
      <ToolLogo name="n8n" size={18} />
      Demande client
    </div>
    <div className="sk-node sk-agent">
      <ToolLogo name="Claude" size={18} />
      <Swap>{AGENT_STATUS[step]}</Swap>
    </div>
    <div className="sk-sources">
      {['Clients', 'Agenda', 'Tarifs'].map((name) => (
        <div key={name} className="sk-node">
          {name}
          <Check />
        </div>
      ))}
    </div>
    <div className="sk-approve">
      Devis prêt
      <span>
        <Swap>{step >= 6 ? 'Envoyé' : 'Envoyer'}</Swap>
      </span>
    </div>
  </div>
);

const ANSWER = 'Oui, c’est gratuit jusqu’à 24 h avant.'.split(' ');

const Assistant = () => (
  <div className="sk-chat">
    <div className="sk-question">Je peux annuler ma réservation&nbsp;?</div>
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
      <small>Source&nbsp;: conditions, page 2</small>
    </div>
    <div className="sk-action">Annuler ma réservation</div>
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
    { name: 'Mise en ligne', status: step >= 5 ? 'En ligne' : 'En attente', done: step >= 5 },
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
