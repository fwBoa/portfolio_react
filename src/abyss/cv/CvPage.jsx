import { useState } from 'react';
import { saveCv } from '../api';
import { LIMITS } from '../../lib/project-format';
import { site as publicSite } from '../../data/site';
import FileDrop from '../FileDrop';
import PublishBar from '../PublishBar';
import { PageHead } from '../Shell';
import { toBase64 } from '../files';
import { cvIsLive } from '../live';

const fmtSize = (bytes) =>
  bytes < 1_000_000
    ? `${Math.round(bytes / 1000)} Ko`
    : `${(bytes / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;

const fmtDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Le CV que téléchargent les visiteurs, et de quoi le remplacer. */
const CvPage = ({ site }) => {
  const { cv, live } = site;
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  const replace = async (file) => {
    setError(null);
    site.setNotice(null);
    if (file.size > LIMITS.cv) {
      setError('Ce PDF est trop lourd : 3 Mo au maximum.');
      return;
    }
    setPending(true);
    try {
      const { cv: saved } = await saveCv(file.name, await toBase64(file));
      site.setCv(saved);
      site.setNotice('Le CV est enregistré.');
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <PageHead title="CV" />
      <PublishBar site={site} />

      <div className="mb-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-y border-os-border py-4">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight tracking-[-0.02em] text-os-text [overflow-wrap:anywhere]">
            {cv?.name ?? 'CV d’origine'}
          </p>
          {cv && (
            <p className="mt-1 text-[13px] text-os-body">
              {fmtSize(cv.size)}, ajouté le {fmtDate(cv.updated_at)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-5">
          <span className={`text-[13px] ${cvIsLive(cv, live) ? 'text-os-body' : 'text-[#8a4b12]'}`}>
            {cvIsLive(cv, live) ? 'En ligne' : 'À mettre en ligne'}
          </span>
          <a
            href={cv ? `/api/cv?file=1&v=${cv.hash.slice(0, 10)}` : publicSite.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-medium text-os-text underline underline-offset-4"
          >
            Ouvrir
          </a>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-red-700">
          {error}
        </p>
      )}
      <FileDrop accept="application/pdf" label="Fichier du CV" disabled={pending} onFile={replace}>
        <span className="px-2">
          {pending ? 'Envoi…' : 'Déposer un nouveau CV ou choisir un fichier'}
          <span className="block text-[13px] text-os-body">
            PDF, 3 Mo au maximum. Toujours à la même adresse : zamblezie.fr{publicSite.cv}
          </span>
        </span>
      </FileDrop>
    </>
  );
};

export default CvPage;
