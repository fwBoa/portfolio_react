/** Signe dessiné d'un trait, à la couleur du texte. */
const Icon = ({ path }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="pj-icon">
    <path d={path} />
  </svg>
);

export default Icon;
