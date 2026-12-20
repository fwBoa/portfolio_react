/**
 * Ce qui reste à mettre en ligne, et le bouton pour le faire.
 *
 * Commun aux rubriques : une mise en ligne emporte tout ce qui est enregistré.
 */
const PublishBar = ({ site }) => {
  const { live, error, notice, publishing, changes, publish } = site;

  let message = notice;
  if (publishing) message = 'Le site se reconstruit. Compter une à deux minutes.';
  else if (changes > 0)
    message = `${notice ? `${notice} ` : ''}${changes} changement${changes > 1 ? 's' : ''} à mettre en ligne.`;
  else if (!live) message = 'Impossible de comparer avec le site en ligne.';

  return (
    <>
      {error && (
        <p role="alert" className="mb-5 text-red-700">
          {error}
        </p>
      )}
      <div role="status">
        {message && (
          <div className="mb-7 flex min-h-[68px] flex-wrap items-center justify-between gap-3 rounded-xl bg-os-surface py-3 pl-5 pr-3">
            <p>{message}</p>
            {(changes > 0 || !live) && !publishing && (
              <button type="button" onClick={publish} className="portfolio-action portfolio-action-primary">
                Mettre en ligne
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default PublishBar;
