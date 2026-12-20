import { useState } from 'react';
import { createPost } from '../api';
import { themeLabels } from '../../lib/themes';
import PublishBar from '../PublishBar';
import { PageHead } from '../Shell';
import { noteIsLive } from '../live';

/**
 * Liste des notes, brouillons compris.
 *
 * Tri par dernière modification, ce qui place en tête ce sur quoi on vient de
 * travailler. Brouillons et notes publiées sont séparés : une note publiée ne
 * peut pas redevenir brouillon.
 */

const fmtDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const NoteList = ({ site, onOpen }) => {
  const { posts, live } = site;
  const [creating, setCreating] = useState(false);

  const create = async () => {
    setCreating(true);
    try {
      // Une note vide est créée immédiatement : l'auteur se retrouve dans
      // l'éditeur sans formulaire intermédiaire. Elle reste un brouillon, donc
      // invisible sur le site.
      const { post } = await createPost({
        title: 'Nouvelle note',
        slug: `note-${Date.now()}`,
        content: 'Contenu à écrire.',
        status: 'draft',
      });
      onOpen(post);
    } catch {
      setCreating(false);
      site.refresh();
    }
  };

  return (
    <>
      <PageHead title="Notes">
        <button type="button" onClick={create} disabled={creating} className="portfolio-action">
          {creating ? 'Création…' : 'Nouvelle note'}
        </button>
      </PageHead>

      <PublishBar site={site} />

      {posts.length === 0 && <p>Aucune note pour l’instant.</p>}
      <Group title="Brouillons" posts={posts.filter((post) => post.status === 'draft')} onOpen={onOpen} />
      <Group
        title="Publiées"
        posts={posts.filter((post) => post.status === 'published')}
        live={live}
        onOpen={onOpen}
      />
    </>
  );
};

const Group = ({ title, posts, live, onOpen }) =>
  posts.length > 0 && (
    <section className="mb-9">
      <h2 className="mb-2.5 text-sm text-os-body">{title}</h2>
      <ul className="border-t border-os-border">
        {posts.map((post) => (
          <li key={post.id} className="border-b border-os-border">
            <button
              type="button"
              onClick={() => onOpen(post)}
              className="group flex w-full flex-wrap items-baseline gap-x-5 gap-y-1 py-4 text-left"
            >
              <span className="min-w-[200px] flex-1 font-display text-lg font-bold leading-tight tracking-[-0.02em] text-os-text decoration-2 underline-offset-4 group-hover:underline">
                {post.title}
              </span>
              <span className="text-[13px] text-os-body">
                {[
                  themeLabels(post.theme_slugs ?? []).join(', '),
                  post.status === 'published'
                    ? `publiée le ${fmtDate(post.published_at)}`
                    : `modifiée le ${fmtDate(post.updated_at)}`,
                  post.reading_minutes && `${post.reading_minutes} min`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              {post.status === 'published' && !noteIsLive(post, live) && (
                <span className="text-[13px] text-[#8a4b12]">À mettre en ligne</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

export default NoteList;
