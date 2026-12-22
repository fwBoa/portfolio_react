/**
 * Contrôle du défilement Lenis depuis les couches qui bloquent la page
 * (menu mobile, projet en plein écran, modale légale). Lenis écrit le scroll au niveau de la
 * fenêtre : `body { overflow: hidden }` ne suffit pas à l'arrêter.
 *
 * Une seule instance vit par page. En mouvement réduit, elle est absente et ces
 * fonctions ne font rien.
 */
let instance = null;

export function registerLenis(lenis) {
  instance = lenis;
}

export function unregisterLenis(lenis) {
  if (instance === lenis) instance = null;
}

export function stopLenis() {
  instance?.stop();
}

export function startLenis() {
  instance?.start();
}
