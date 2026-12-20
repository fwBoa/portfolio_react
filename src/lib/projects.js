/**
 * Projets du site, lus dans la base au moment du build.
 *
 * Seuls les projets « sur le site » sortent par ici : un brouillon ne quitte
 * jamais l'administration. Le texte long n'est pas lu, puisqu'aucune page ne
 * l'affiche encore.
 */
import { createHash } from 'node:crypto';
import { getPool, hasDatabase } from './db.js';
import { inkFor } from './project-format.js';

const EXTENSIONS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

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
  ];
  return createHash('sha256').update(JSON.stringify(shown)).digest('hex').slice(0, 12);
}

/**
 * Projets du site, dans l'ordre du classeur.
 *
 * `card` est ce que reçoit la page ; `file` et `data`, l'image à écrire. Le nom
 * du fichier porte son empreinte : il peut rester en cache pour toujours.
 */
export async function listOnSite() {
  if (!hasDatabase) return [];
  const { rows } = await getPool().query(
    `select slug, name, tint, line, what, tools, date_label, url, code_url,
            image_type, image_hash, image_top, updated_at,
            encode(image, 'base64') as image_data
     from projects
     where on_site
     order by position, id`
  );

  return rows.map((row) => {
    const file = `projets/img/${row.slug}-${row.image_hash.slice(0, 10)}.${EXTENSIONS[row.image_type]}`;
    return {
      rev: projectRev(row),
      updatedAt: row.updated_at,
      file,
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
        image: { src: `/${file}`, top: Number(row.image_top) },
      },
    };
  });
}
