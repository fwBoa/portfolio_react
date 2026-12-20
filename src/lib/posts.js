/**
 * Accès aux articles depuis la base Neon.
 *
 * Toutes les requêtes filtrent sur les articles publiés : les brouillons ne
 * quittent jamais la base par cette voie. Les fonctions admin (phase 4)
 * utilisent leur propre module, au même driver.
 */
import { getPool, hasDatabase } from './db.js';

/**
 * Liste les articles publiés, du plus récent au plus ancien.
 *
 * @param {object} [options]
 * @param {number} [options.limit]   Nombre maximal d'articles. Sans limite,
 *                                   renvoie tout — utilisé par la page archive.
 * @param {string} [options.theme]   Filtrer sur un thème (slug).
 * @returns {Promise<Array<{slug,title,summary,theme_slugs,note_number,reading_minutes,published_at}>>}
 */
export async function listPublished({ limit, theme } = {}) {
  if (!hasDatabase) return [];
  const conditions = ["status = 'published'"];
  const values = [];
  if (theme) {
    // Les thèmes sont un tableau : l'égalité ne convient plus, il faut tester
    // la contenance (`@>`), seule forme que l'index GIN sait accélérer.
    values.push([theme]);
    conditions.push(`theme_slugs @> $${values.length}`);
  }
  const where = conditions.join(' and ');
  // La limite est bornée par construction, jamais une chaîne externe : elle
  // n'entre donc pas dans les paramètres, qui restent réservés aux valeurs.
  const clause = limit ? `limit ${Math.max(0, Number(limit) | 0)}` : '';
  const { rows } = await getPool().query(
    `select slug, title, summary, theme_slugs, note_number, reading_minutes, published_at
     from posts
     where ${where}
     order by published_at desc
     ${clause}`,
    values
  );
  return rows;
}

/**
 * Retourne un article publié par son slug, avec son contenu.
 * Renvoie null si absent ou non publié : les brouillons ne sont pas adressables.
 *
 * @param {string} slug
 */
export async function getPublishedBySlug(slug) {
  if (!hasDatabase || !slug) return null;
  const { rows } = await getPool().query(
    `select slug, title, summary, content, theme_slugs, note_number, reading_minutes,
            published_at, updated_at, meta_title, meta_description, og_image
     from posts
     where slug = $1 and status = 'published'`,
    [slug]
  );
  return rows[0] ?? null;
}

/**
 * Récupère les articles voisins d'un article : le précédent et le suivant
 * dans l'ordre chronologique de publication.
 *
 * `previous` est la note publiée AVANT (plus ancienne), `next` celle publiée
 * APRÈS (plus récente). C'est le sens qu'un lecteur donne à « note
 * précédente » / « note suivante », et il ne dépend pas de l'ordre
 * d'affichage de la liste (qui va, elle, du plus récent au plus ancien).
 *
 * @param {string} slug
 * @returns {Promise<{previous: {slug,title,published_at}|null, next: {slug,title,published_at}|null}>}
 */
export async function getNeighbours(slug) {
  if (!hasDatabase || !slug) return { previous: null, next: null };
  const pool = getPool();
  const previous = await pool.query(
    `select slug, title, published_at
     from posts
     where status = 'published'
       and published_at < (select published_at from posts where slug = $1)
     order by published_at desc
     limit 1`,
    [slug]
  );
  const next = await pool.query(
    `select slug, title, published_at
     from posts
     where status = 'published'
       and published_at > (select published_at from posts where slug = $1)
     order by published_at asc
     limit 1`,
    [slug]
  );
  return {
    previous: previous.rows[0] ?? null,
    next: next.rows[0] ?? null,
  };
}
