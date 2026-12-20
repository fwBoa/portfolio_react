/**
 * Une fiche : son onglet et son image, dessinés une fois dans un canvas.
 *
 * Le même dessin sert de texture à la fiche 3D et d'image à la fiche HTML :
 * quand l'une laisse la place à l'autre, rien ne bouge à l'écran.
 */

/** Dimensions d'une fiche et de son onglet, en mètres (échelle du meuble). */
export const CARD = { w: 0.306, h: 0.306 / 1.6, tab: 0.026, tabW: 0.082 };

/** Largeur de référence du dessin : toutes les tailles ci-dessous s'y rapportent. */
const REF = 1560;

/** Les onglets se décalent de gauche à droite pour rester tous lisibles. */
export const tabLeft = (index, count) =>
  -CARD.w / 2 + 0.01 + (index * (CARD.w - 0.02 - CARD.tabW)) / Math.max(1, count - 1);

/** Contour de la fiche : rectangle arrondi prolongé par son onglet. */
export function outline(path, index, count) {
  const { h, tab, tabW } = CARD;
  const w = CARD.w / 2;
  const r = 0.006;
  const q = 0.004;
  const a = tabLeft(index, count);
  const b = a + tabW;

  path.moveTo(-w + r, 0);
  path.lineTo(w - r, 0);
  path.quadraticCurveTo(w, 0, w, r);
  path.lineTo(w, h - r);
  path.quadraticCurveTo(w, h, w - r, h);
  path.lineTo(b + q, h);
  path.quadraticCurveTo(b, h, b, h + q);
  path.lineTo(b, h + tab - q);
  path.quadraticCurveTo(b, h + tab, b - q, h + tab);
  path.lineTo(a + q, h + tab);
  path.quadraticCurveTo(a, h + tab, a, h + tab - q);
  path.lineTo(a, h + q);
  path.quadraticCurveTo(a, h, a - q, h);
  path.lineTo(-w + r, h);
  path.quadraticCurveTo(-w, h, -w, h - r);
  path.lineTo(-w, r);
  path.quadraticCurveTo(-w, 0, -w + r, 0);
  return path;
}

export function paintCard({ project, image, cover, index, count, width }) {
  const k = REF / CARD.w;
  const height = Math.round((CARD.h + CARD.tab) * k);
  const top = Math.round(CARD.tab * k);
  const view = height - top;

  const canvas = document.createElement('canvas');
  const scale = width / REF;
  canvas.width = width;
  canvas.height = Math.round(height * scale);
  const g = canvas.getContext('2d');
  const toDrawing = () => g.setTransform(scale, 0, 0, scale, 0, 0);

  // Le contour est en mètres, axe vertical vers le haut : on change de repère
  // le temps de poser le masque.
  toDrawing();
  g.scale(k, -k);
  g.translate(CARD.w / 2, -(CARD.h + CARD.tab));
  g.clip(outline(new Path2D(), index, count));
  toDrawing();

  g.fillStyle = project.tint;
  g.fillRect(0, 0, REF, height);

  const ratio = image.height / image.width;
  const w = Math.max(REF, view / ratio);
  const h = w * ratio;
  g.save();
  g.beginPath();
  g.rect(0, top, REF, view);
  g.clip();
  g.drawImage(image, (REF - w) / 2, top + (view - h) * (cover.top ?? 0), w, h);
  g.restore();

  const tabX = (tabLeft(index, count) + CARD.w / 2) * k;
  const tabW = CARD.tabW * k;
  g.fillStyle = project.ink;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.font = '700 58px Archivo';
  g.fillText(project.name, tabX + tabW / 2, top * 0.56, tabW - 36);

  return canvas;
}

/** Étiquette glissée dans le porte-étiquette du tiroir. */
export function paintLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 1110;
  canvas.height = 296;
  const g = canvas.getContext('2d');
  g.fillStyle = '#f7f8f2';
  g.fillRect(0, 0, 1110, 296);
  g.fillStyle = '#2d6b6b';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 168px Archivo';
  g.fillText(text, 555, 158);
  return canvas;
}

/** Ombre de contact : une tache floue, étirée sous le meuble. */
export function paintShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const fade = (x) => Math.max(0, Math.min(1, x));
  const data = g.createImageData(256, 256);
  // Calculée pixel par pixel : `filter: blur()` n'existe pas sur le canvas de
  // Safari, et l'ombre y serait un carré net.
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = fade((Math.abs(x - 127.5) - 36) / 76);
      const dy = fade((Math.abs(y - 127.5) - 36) / 76);
      const d = fade(1 - Math.hypot(dx, dy));
      const i = (y * 256 + x) * 4;
      data.data[i] = 13;
      data.data[i + 1] = 53;
      data.data[i + 2] = 52;
      data.data[i + 3] = 255 * d * d * (3 - 2 * d);
    }
  }
  g.putImageData(data, 0, 0);
  return canvas;
}
