/**
 * Fichiers d'image des projets, tirés au build de ce qui est en base.
 *
 * L'administration garde une seule image, large. Chaque écran reçoit ici la
 * taille qui lui convient.
 */
import sharp from 'sharp';

/** Largeur des fiches du classeur : c'est aussi celle de leur dessin (cardArt.js). */
const CARD_WIDTH = 1560;

/** WebP de cette largeur au plus. Une image déjà prête n'est pas réencodée. */
async function webp(data, width) {
  const image = sharp(data);
  const meta = await image.metadata();
  if (meta.format === 'webp' && meta.width <= width) return data;
  return image.rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

/**
 * Une image et ses tailles : ce que reçoit `<img>`, et les fichiers à écrire.
 * `main` : la taille dont le fichier porte le nom court.
 */
async function variants(data, stem, widths, main) {
  const { width, height } = await sharp(data).metadata();
  const nameOf = (size) => (size === Math.min(main, width) ? `${stem}.webp` : `${stem}-${size}.webp`);
  const sizes = [...new Set(widths.map((wanted) => Math.min(wanted, width)))];
  const files = await Promise.all(
    sizes.map(async (size) => ({ file: nameOf(size), data: await webp(data, size), size }))
  );
  return {
    image: {
      src: `/${files.at(-1).file}`,
      srcSet: files.map(({ file, size }) => `/${file} ${size}w`).join(', '),
      width,
      height,
    },
    files,
  };
}

/** Image de partage (1 200 × 630), au même cadrage que la fiche. JPEG : lu partout. */
async function shareImage(data, top) {
  const resized = await sharp(data).resize({ width: 1200 }).toBuffer({ resolveWithObject: true });
  const { height } = resized.info;
  const image = sharp(resized.data);
  return (
    height > 630
      ? image.extract({ left: 0, top: Math.round((height - 630) * top), width: 1200, height: 630 })
      : image.resize(1200, 630, { fit: 'cover' })
  )
    .flatten({ background: '#fff' })
    .jpeg({ quality: 84 })
    .toBuffer();
}

/**
 * Image d'un projet : la fiche, la grande taille du plein écran et, s'il a une
 * page, son image de partage. La page et le plein écran partent du fichier de
 * la fiche, déjà chargé par le classeur.
 */
export async function coverFiles({ card, stem, data }) {
  const widths = card.page ? [800, CARD_WIDTH, 2400] : [CARD_WIDTH, 2400];
  const { image: cover, files } = await variants(data, stem, widths, CARD_WIDTH);
  if (cover.src !== card.image.src) card.image.large = cover.src;
  if (!card.page) return { files };
  const share = `${stem}-partage.jpg`;
  files.push({ file: share, data: await shareImage(data, card.image.top) });
  return { files, cover, share: `/${share}` };
}

/** Image du corps d'une page. */
export const pageImage = (data, hash) =>
  variants(data, `projets/img/${hash.slice(0, 16)}`, [480, 960, 1440, 2400], 2400);
