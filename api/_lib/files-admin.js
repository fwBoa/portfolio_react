/** Fichiers du site, côté administration. Le build les lit par `src/lib/files.js`. */
import { hashOf } from '../../src/lib/files.js';
import { getPool } from './db.js';

const COLUMNS = `name, hash, octet_length(data) as size, updated_at`;

/** Ce qu'on sait d'un fichier, sans son contenu ; null s'il n'a jamais été remplacé. */
export async function getFileInfo(key) {
  const { rows } = await getPool().query(`select ${COLUMNS} from site_files where key = $1`, [key]);
  return rows[0] ?? null;
}

export async function saveFile(key, name, data) {
  const { rows } = await getPool().query(
    `insert into site_files (key, name, data, hash)
     values ($1, $2, decode($3, 'base64'), $4)
     on conflict (key) do update
       set name = excluded.name, data = excluded.data, hash = excluded.hash, updated_at = now()
     returning ${COLUMNS}`,
    [key, name, data.toString('base64'), hashOf(data)]
  );
  return rows[0];
}
