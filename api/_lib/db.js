/**
 * Connexion à la base pour l'administration.
 *
 * Séparée de `src/lib/db.js`, qui sert au build : celle-ci donne accès aux
 * brouillons. Le driver est celui de Neon en WebSocket — voir src/lib/db.js
 * pour la raison du choix (le port 5432 est filtré sur certains réseaux).
 */
import { Pool } from '@neondatabase/serverless';

let pool = null;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL absente.');
    }
    // max 2 : un back-office à un seul utilisateur n'a pas besoin de plus, et
    // chaque instance serverless ouvre son propre pool.
    pool = new Pool({ connectionString, max: 2 });
  }
  return pool;
}
