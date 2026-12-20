/**
 * Visibilité d'un dépôt GitHub, vérifiée depuis le navigateur.
 *
 * GitHub répond « introuvable » pour un dépôt privé : impossible de distinguer
 * les deux, mais dans les deux cas le lien ne marcherait pas pour un visiteur.
 *
 * Renvoie 'public', 'hidden', ou null si ce n'est pas un dépôt GitHub ou si
 * GitHub ne répond pas.
 */
export async function repositoryVisibility(url, signal) {
  const [, owner, name] = url.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/) ?? [];
  if (!name) return null;
  try {
    const response = await fetch(`https://api.github.com/repos/${owner}/${name}`, { signal });
    if (response.ok) return 'public';
    return response.status === 404 ? 'hidden' : null;
  } catch {
    return null;
  }
}
