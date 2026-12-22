/**
 * Projets du site, lus dans la base au moment du build.
 *
 * Seuls les projets « sur le site » sortent par ici : un brouillon ne quitte
 * jamais l'administration.
 */
import { createHash } from 'node:crypto';
import { getPool, hasDatabase } from './db.js';
import { inkFor } from './project-format.js';

/**
 * Empreinte de ce que le site montre d'un projet.
 *
 * Le build l'écrit dans /etat.json et l'administration la compare à la
 * sienne : elle sait ainsi ce qui est vraiment en ligne, quelle que soit la
 * façon dont le site a été reconstruit.
 */
export function projectRev(row) {
  const shown = [
    row.slug,
    row.name,
    row.tint,
    row.line,
    row.what,
    row.tools,
    row.date_label,
    row.url,
    row.code_url,
    row.image_hash,
    Number(row.image_top).toFixed(3),
    row.page,
    Number(row.image_left).toFixed(3),
    row.image_full,
  ];
  return createHash('sha256').update(JSON.stringify(shown)).digest('hex').slice(0, 12);
}

/**
 * Projets du site, dans l'ordre du classeur.
 *
 * `card` est la fiche telle que la reçoit le classeur, `page` le contenu de la
 * page du projet, et `data` l'image d'origine. Les fichiers qui en sont tirés
 * portent son empreinte (`stem`) : ils peuvent rester en cache pour toujours.
 */
export async function listOnSite() {
  if (!hasDatabase) return [];
  const { rows } = await getPool().query(
    `select slug, name, tint, line, what, tools, date_label, url, code_url,
            image_hash, image_top, image_left, image_full, page, updated_at,
            encode(image, 'base64') as image_data
     from projects
     where on_site
     order by position, id`
  );

  return rows.map((row) => {
    const stem = `projets/img/${row.slug}-${row.image_hash.slice(0, 10)}`;
    return {
      rev: projectRev(row),
      updatedAt: row.updated_at,
      stem,
      page: row.page,
      data: Buffer.from(row.image_data, 'base64'),
      card: {
        id: row.slug,
        name: row.name,
        tint: row.tint,
        ink: inkFor(row.tint),
        line: row.line,
        what: row.what ?? undefined,
        tools: row.tools,
        date: row.date_label ?? undefined,
        url: row.url ?? undefined,
        code: row.code_url ?? undefined,
        image: {
          src: `/${stem}.webp`,
          top: Number(row.image_top),
          left: Number(row.image_left),
          full: row.image_full,
        },
        // Sans page, la fiche mène droit au lien du projet.
        page: row.page.length > 0,
      },
    };
  });
}

/** Images des pages : empreinte → contenu. */
export async function readPageImages(hashes) {
  if (hashes.length === 0) return new Map();
  const { rows } = await getPool().query(
    `select hash, encode(data, 'base64') as data from project_images where hash = any($1)`,
    [hashes]
  );
  return new Map(rows.map((row) => [row.hash, Buffer.from(row.data, 'base64')]));
}
