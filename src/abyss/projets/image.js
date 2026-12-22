/**
 * Préparation d'une image avant l'envoi.
 *
 * 2 400 px suffisent au plus grand affichage de la page d'un projet ; le build
 * en tire les tailles plus petites. L'image est réduite et convertie dans le
 * navigateur : l'auteur peut déposer une capture telle quelle.
 */
import { toBase64 } from '../files';

const MAX_WIDTH = 2400;
const MAX_HEIGHT = 3600;

export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Cette image est illisible.'));
    image.src = src;
  });

const encode = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** Renvoie `{ element, data }` : l'image à dessiner, et son contenu en base64. */
export async function prepareImage(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = await loadImage(source);
    const scale = Math.min(1, MAX_WIDTH / image.naturalWidth, MAX_HEIGHT / image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let blob = await encode(canvas, 'image/webp', 0.84);
    // Safari ne sait pas écrire du WebP et renvoie un PNG, bien plus lourd : on
    // passe au JPEG. Il n'a pas de transparence, d'où le fond blanc.
    if (blob?.type !== 'image/webp') {
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await encode(canvas, 'image/jpeg', 0.86);
    }
    const data = await toBase64(blob);
    return { data, element: await loadImage(`data:${blob.type};base64,${data}`) };
  } finally {
    URL.revokeObjectURL(source);
  }
}
