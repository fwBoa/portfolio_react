/**
 * Fichiers du site remplacés depuis l'administration, lus au moment du build.
 */
import { createHash } from 'node:crypto';
import { getPool, hasDatabase } from './db.js';

export const hashOf = (data) => createHash('sha256').update(data).digest('hex');

/** Contenu d'un fichier, ou null : le site garde alors celui du dépôt. */
export async function readSiteFile(key) {
  if (!hasDatabase) return null;
  const { rows } = await getPool().query(
    `select encode(data, 'base64') as data from site_files where key = $1`,
    [key]
  );
  return rows[0] ? Buffer.from(rows[0].data, 'base64') : null;
}
