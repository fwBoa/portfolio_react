/** Images des pages de projet, côté administration. Le build les lit par `src/lib/projects.js`. */
import { imageSize } from 'image-size';
import { getPool } from './db.js';

/**
 * Enregistre une image lue par `readImage` et renvoie `{ hash }`, ou null si elle
 * est abîmée. Déposée deux fois, elle n'est gardée qu'une.
 */
export async function savePageImage({ type, data, hash }) {
  let size;
  try {
    size = imageSize(data);
  } catch {
    return null;
  }
  await getPool().query(
    `insert into project_images (hash, type, width, height, data)
     values ($1, $2, $3, $4, decode($5, 'base64'))
     on conflict (hash) do update set created_at = now()`,
    [hash, type, size.width, size.height, data.toString('base64')]
  );
  return { hash };
}

export async function getPageImage(hash) {
  const { rows } = await getPool().query(
    `select type, encode(data, 'base64') as data from project_images where hash = $1`,
    [hash]
  );
  return rows[0] ? { type: rows[0].type, data: Buffer.from(rows[0].data, 'base64') } : null;
}

/** Celles de ces empreintes qui ne correspondent à aucune image. */
export async function unknownImages(hashes) {
  if (hashes.length === 0) return [];
  const { rows } = await getPool().query('select hash from project_images where hash = any($1)', [hashes]);
  const known = new Set(rows.map((row) => row.hash));
  return hashes.filter((hash) => !known.has(hash));
}

/**
 * Efface les images que plus aucune page ne montre.
 *
 * Un jour de délai : une image vient d'être déposée dans un projet qui n'est
 * peut-être pas encore enregistré.
 */
export const dropUnusedImages = () =>
  getPool().query(
    `delete from project_images
     where created_at < now() - interval '1 day'
       and hash not in (
         select used ->> 'hash'
         from projects, jsonb_path_query(page, '$[*].images[*]') as used
       )`
  );
