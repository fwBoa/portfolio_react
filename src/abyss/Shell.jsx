/**
 * Cadre de l'administration : le menu des rubriques, et la rubrique ouverte.
 *
 * Le menu est à gauche sur ordinateur, en haut sur téléphone ; les liens
 * secondaires y passent sous la page, faute de place.
 */
const Links = ({ onLogout, className }) => (
  <div className={`gap-1 text-sm ${className}`}>
    <a
      href="/"
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 items-center rounded-lg px-3 hover:bg-white/60"
    >
      Voir le site
    </a>
    <button
      type="button"
      onClick={onLogout}
      className="flex min-h-11 items-center rounded-lg px-3 hover:bg-white/60"
    >
      Se déconnecter
    </button>
  </div>
);

const Shell = ({ sections, current, onSelect, onLogout, children }) => (
  <div className="min-h-screen bg-os-bg text-os-reading md:grid md:grid-cols-[210px_minmax(0,1fr)]">
    <div className="sticky top-0 z-20 flex items-center bg-os-surface px-3 py-2 md:h-screen md:flex-col md:items-stretch md:px-4 md:py-7">
      <p className="hidden px-3 pb-5 font-display text-lg font-bold tracking-[-0.02em] text-os-text md:block">
        Administration
      </p>

      <nav aria-label="Administration" className="flex gap-1 md:flex-col">
        {sections.map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={current === id ? 'page' : undefined}
            className={`flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 transition-colors duration-200 ${
              current === id ? 'bg-white font-medium text-os-text' : 'hover:bg-white/60'
            }`}
          >
            {label}
            {count !== undefined && <span className="text-[13px] text-os-body">{count}</span>}
          </button>
        ))}
      </nav>

      <Links onLogout={onLogout} className="mt-auto hidden flex-col md:flex" />
    </div>

    <main className="min-w-0 px-5 pb-16 pt-7 sm:px-8 md:pt-9 lg:px-12">
      <div className="mx-auto max-w-[1080px]">{children}</div>
      <Links onLogout={onLogout} className="-mx-3 mt-12 flex md:hidden" />
    </main>
  </div>
);

/** Titre d'une rubrique et son action principale. */
export const PageHead = ({ title, children }) => (
  <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
    <h1 className="font-display text-3xl font-bold tracking-[-0.04em] text-os-text sm:text-4xl">
      {title}
    </h1>
    {children}
  </header>
);

export default Shell;
