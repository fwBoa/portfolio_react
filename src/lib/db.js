/**
 * Connexion à la base, pour le build (notes et projets).
 *
 * **Driver : `@neondatabase/serverless`, en WebSocket.**
 *
 * Il remplace TCP par WebSocket, donc par le port 443. Le port 5432 s'est
 * révélé filtré sur certains réseaux (constaté le 01/10/2026 : refus en 21 ms,
 * soit cinq fois plus rapide qu'un aller-retour réel vers Neon — le refus vient
 * donc d'un équipement en amont, pas de la base). Avec le 443, le build local
 * et la production ne peuvent plus être bloqués de la sorte.
 *
 * C'est le cas d'usage que la documentation Neon recommande explicitement :
 * « use WebSockets if you require session support or compatibility with
 * node-postgres ». L'API est celle de `pg`, seul l'import change.
 *
 * `attachDatabasePool` ne vérifie pas la classe du pool mais sa forme (`on()`
 * et `options.idleTimeoutMillis`), que le Pool Neon possède. Vérifié — un
 * contrôle de classe aurait levé une exception en production.
 *
 * `WebSocket` est natif à partir de Node 22 ; aucun paquet `ws` n'est requis.
 */
import { Pool } from '@neondatabase/serverless';
import { attachDatabasePool } from '@vercel/functions';

const connectionString = process.env.DATABASE_URL; // -pooler : c'est le bon pour le web

/** Sans base, les lectures renvoient des listes vides et le build se termine. */
export const hasDatabase = Boolean(connectionString);

if (!hasDatabase) {
  console.warn('[base] DATABASE_URL absente — ni notes ni projets.');
}

let pool = null;

export function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString, max: 3 });
    attachDatabasePool(pool);
  }
  return pool;
}

/**
 * Ferme le pool de connexions.
 *
 * Utile aux scripts qui s'exécutent hors requête HTTP : sans cet appel, le pool
 * garde une connexion ouverte et le processus Node ne se termine pas de
 * lui-même.
 */
export async function closePool() {
  if (!pool) return;
  await pool.end();
  pool = null;
}
