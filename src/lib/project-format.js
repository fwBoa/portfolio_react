/**
 * Règles communes aux projets.
 *
 * Partagé par l'administration (navigateur), l'API et le build : une limite ou
 * une couleur calculée à deux endroits finirait par diverger. Ce module reste
 * donc sans dépendance.
 */

/** Les premiers projets du classeur sont aussi ceux de l'accueil. */
export const HOME_COUNT = 3;

export const LIMITS = {
  /** Au-delà, les onglets ne se lisent plus dans le tiroir. */
  onSite: 8,
  name: 18,
  line: 160,
  what: 400,
  date: 30,
  tools: 8,
  tool: 30,
  url: 300,
  /** Taille d'une image enregistrée, en octets. L'administration la réduit avant. */
  image: 2_500_000,
  /** Page d'un projet. */
  parts: 12,
  partTitle: 60,
  partText: 1000,
  images: 12,
  caption: 60,
  alt: 200,
  /** Plus long que celui d'un projet : l'adresse d'une fleur de Lys fait 800 signes. */
  link: 1200,
  /** Une fonction Vercel reçoit 4,5 Mo au plus, et le base64 ajoute un tiers. */
  cv: 3_000_000,
};

const DARK_INK = '#12302c';

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** Texte de l'onglet : blanc s'il se lit (4,5:1), sinon le plus contrasté des deux. */
export function inkFor(tint) {
  const white = contrast('#ffffff', tint);
  return white >= 4.5 || white >= contrast(DARK_INK, tint) ? '#fff' : DARK_INK;
}

/**
 * Page d'un projet : une liste de parties, dans l'ordre.
 *
 *   { title, text, images: [{ hash, caption, alt, link }] }
 *
 * Tout est facultatif, mais une partie vide n'est pas gardée. Chaque texte a son
 * anglais à côté : `title_en`, `text_en`, `caption_en`, `alt_en`.
 */
export const isFilled = ({ title, text, images }) => Boolean(title || text || images.length);

/** Images par ligne, selon leur nombre : la page n'a rien à régler. */
export const columnsFor = (count) => (count <= 5 ? count : count % 3 === 0 && count < 12 ? 3 : 4);

/** Empreintes des images d'une page. */
export const imagesOf = (page) => page.flatMap((part) => part.images.map((image) => image.hash));

/**
 * Ce qui manque à un projet pour aller sur le site, en clair.
 * `hasImage` plutôt que l'image : l'API et l'interface ne la portent pas pareil.
 */
export function missingForSite({ name, line, url, code_url: code, hasImage }) {
  return [
    !name?.trim() && 'un nom',
    !hasImage && 'une image',
    !line?.trim() && 'une phrase courte',
    !url?.trim() && !code?.trim() && 'un lien',
  ].filter(Boolean);
}
