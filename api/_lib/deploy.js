/**
 * Reconstruction du site.
 *
 * Les notes et les projets sont figés en HTML au moment du build : les écrire
 * en base ne suffit pas, il faut relancer un build par le Deploy Hook Vercel.
 */

/**
 * Délai accordé au Deploy Hook.
 *
 * Mesuré le 01/12/2026 : la réponse du hook arrive en ~8,2 s. Un plafond de
 * 8 s coupait donc la requête à chaque fois, alors même que Vercel avait reçu
 * l'appel et lancé le build — l'auteur lisait un échec pour une publication
 * qui allait aboutir. 20 s laisse la marge nécessaire sans approcher la
 * limite d'exécution de la fonction (voir `maxDuration` dans vercel.json).
 */
const DEPLOY_TIMEOUT_MS = 20_000;

/** Appelle le hook. Si l'URL manque, le dit plutôt que de laisser croire à un succès. */
export async function triggerDeploy() {
  const url = process.env.DEPLOY_HOOK_URL;
  if (!url) return { triggered: false, reason: 'DEPLOY_HOOK_URL absente.' };

  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(DEPLOY_TIMEOUT_MS),
    });
    return response.ok
      ? { triggered: true }
      : { triggered: false, reason: `Le hook a répondu ${response.status}.` };
  } catch (error) {
    return { triggered: false, reason: error.message };
  }
}
