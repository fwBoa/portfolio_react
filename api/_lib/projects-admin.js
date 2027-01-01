/**
 * Accès aux projets pour l'administration, brouillons compris.
 *
 * Le site public passe par `src/lib/projects.js`, qui ne connaît que les
 * projets « sur le site ».
 */
import { LIMITS, imagesOf, isFilled, missingForSite } from '../../src/lib/project-format.js';
import { projectRev } from '../../src/lib/projects.js';
import { getPool } from './db.js';
import { readImage } from './images.js';
import { dropUnusedImages, unknownImages } from './page-images.js';
import { slugify } from './posts-admin.js';

/** Tout sauf l'image, trop lourde pour une liste. */
const COLUMNS = `
  id, slug, name, tint, line, what, tools, date_label, line_en, what_en, date_label_en, url, code_url,
  image_hash, image_top, image_left, image_full, page, position, on_site, created_at, updated_at
`;

const withRev = (row) => row && { ...row, rev: projectRev(row) };

/** Ceux du site d'abord, dans l'ordre du classeur ; puis les brouillons, récents en tête. */
export async function listProjects() {
  const { rows } = await getPool().query(
    `select ${COLUMNS} from projects
     order by on_site desc, case when on_site then position end, updated_at desc, id`
  );
  return rows.map(withRev);
}

export async function getProject(id) {
  const { rows } = await getPool().query(`select ${COLUMNS} from projects where id = $1`, [id]);
  return withRev(rows[0]) ?? null;
}

/** Image d'un projet : `{ type, data }`, ou null. */
export async function getProjectImage(id) {
  const { rows } = await getPool().query(
    `select image_type as type, encode(image, 'base64') as data
     from projects where id = $1 and image is not null`,
    [id]
  );
  return rows[0] ? { type: rows[0].type, data: Buffer.from(rows[0].data, 'base64') } : null;
}

/** Déjà pris : `/projets#contact` mène au pied de page, `/projets/img/` contient les images. */
const RESERVED = ['contact', 'main', 'projets', 'img'];

/** Slug libre le plus proche du nom : « lys », puis « lys-2 » s'il est pris. */
async function freeSlug(name, excludeId = null) {
  const base = slugify(name).slice(0, 40) || 'projet';
  const { rows } = await getPool().query(
    `select slug from projects where slug like $1 || '%' and ($2::bigint is null or id <> $2)`,
    [base, excludeId]
  );
  const taken = new Set([...RESERVED, ...rows.map((row) => row.slug)]);
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Adresse http(s) normalisée, null si vide, undefined si invalide. */
function webUrl(value, max = LIMITS.url) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return ['http:', 'https:'].includes(url.protocol) && text.length <= max ? text : undefined;
  } catch {
    return undefined;
  }
}

/** Page d'un projet, validée : `{ page }`, ou `{ error }`. Les parties vides sont écartées. */
function readPage(input) {
  if (!Array.isArray(input)) return { error: 'La page est illisible.' };
  if (input.length > LIMITS.parts) return { error: `${LIMITS.parts} parties au maximum.` };

  const text = (value) => String(value ?? '').trim();
  const page = [];
  for (const part of input) {
    const next = {
      title: text(part?.title),
      title_en: text(part?.title_en),
      text: text(part?.text),
      text_en: text(part?.text_en),
      images: [],
    };
    const name = next.title ? `« ${next.title} »` : 'Une partie sans titre';
    if (Math.max(next.title.length, next.title_en.length) > LIMITS.partTitle)
      return { error: `Un titre de partie ne doit pas dépasser ${LIMITS.partTitle} caractères.` };
    if (Math.max(next.text.length, next.text_en.length) > LIMITS.partText)
      return { error: `${name} : le texte ne doit pas dépasser ${LIMITS.partText} caractères.` };
    if ((part?.images ?? []).length > LIMITS.images)
      return { error: `${name} : ${LIMITS.images} images au maximum.` };

    for (const image of part?.images ?? []) {
      const hash = text(image?.hash);
      const link = webUrl(image?.link, LIMITS.link);
      const [caption, alt] = [text(image?.caption), text(image?.alt)];
      const [captionEn, altEn] = [text(image?.caption_en), text(image?.alt_en)];
      if (!/^[0-9a-f]{64}$/.test(hash)) return { error: `${name} : une image est illisible.` };
      if (link === undefined) return { error: `${name} : le lien d'une image doit commencer par https://.` };
      if (
        Math.max(caption.length, captionEn.length) > LIMITS.caption ||
        Math.max(alt.length, altEn.length) > LIMITS.alt
      )
        return { error: `${name} : une légende ou une description est trop longue.` };
      next.images.push({ hash, caption, caption_en: captionEn, alt, alt_en: altEn, link });
    }
    if (isFilled(next)) page.push(next);
  }
  return { page };
}

/** Champs qu'un client peut fournir, validés. Ce qui est absent reste inchangé. */
export function validateProjectInput(input) {
  const errors = [];
  const values = {};

  if (input.name !== undefined) {
    const name = String(input.name ?? '').trim();
    if (!name) errors.push('Le nom est obligatoire.');
    else if (name.length > LIMITS.name) errors.push(`Le nom ne doit pas dépasser ${LIMITS.name} caractères.`);
    else values.name = name;
  }

  if (input.tint !== undefined) {
    const tint = String(input.tint).toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(tint)) values.tint = tint;
    else errors.push('La couleur est invalide.');
  }

  for (const [field, max, label] of [
    ['line', LIMITS.line, 'La phrase courte'],
    ['what', LIMITS.what, 'La description'],
    ['date_label', LIMITS.date, 'La date'],
    ['line_en', LIMITS.line, 'La phrase courte en anglais'],
    ['what_en', LIMITS.what, 'La description en anglais'],
    ['date_label_en', LIMITS.date, 'La date en anglais'],
  ]) {
    if (input[field] === undefined) continue;
    const text = String(input[field] ?? '').trim();
    if (text.length > max) errors.push(`${label} ne doit pas dépasser ${max} caractères.`);
    else values[field] = text || null;
  }

  for (const [field, label] of [
    ['url', 'Le lien du projet'],
    ['code_url', 'Le lien du code'],
  ]) {
    if (input[field] === undefined) continue;
    const url = webUrl(input[field]);
    if (url === undefined) errors.push(`${label} doit commencer par https://.`);
    else values[field] = url;
  }

  if (input.tools !== undefined) {
    const tools = [...new Set([input.tools ?? []].flat().map((tool) => String(tool).trim()).filter(Boolean))];
    if (tools.length > LIMITS.tools) errors.push(`${LIMITS.tools} outils au maximum.`);
    else if (tools.some((tool) => tool.length > LIMITS.tool))
      errors.push(`Un outil ne doit pas dépasser ${LIMITS.tool} caractères.`);
    else values.tools = tools;
  }

  for (const field of ['image_top', 'image_left']) {
    if (input[field] === undefined) continue;
    const at = Number(input[field]);
    if (at >= 0 && at <= 1) values[field] = at;
    else errors.push('Le cadrage est invalide.');
  }

  if (input.image_full !== undefined) values.image_full = input.image_full === true;

  if (input.image !== undefined) {
    const { image, error } = readImage(input.image);
    if (error) errors.push(error);
    else values.image = image;
  }

  if (input.page !== undefined) {
    const { page, error } = readPage(input.page);
    if (error) errors.push(error);
    else values.page = page;
  }

  if (input.on_site !== undefined) values.on_site = input.on_site === true;

  return { errors, values };
}

/**
 * Raison de refuser un enregistrement, ou null : une image de la page absente
 * de la base, ou un projet qui ne peut pas aller sur le site.
 * `existing` porte ce que la requête ne modifie pas.
 */
export async function refusalFor(existing, values) {
  if (values.page && (await unknownImages(imagesOf(values.page))).length > 0) {
    return 'Une image de la page est introuvable. Déposez-la à nouveau.';
  }

  const merged = { ...existing, ...values };
  if (!merged.on_site) return null;

  const missing = missingForSite({ ...merged, hasImage: Boolean(values.image || existing?.image_hash) });
  if (missing.length > 0) return `Pour aller sur le site, il manque ${missing.join(', ')}.`;

  if (existing?.on_site) return null;
  const { rows } = await getPool().query('select count(*)::int as n from projects where on_site');
  return rows[0].n >= LIMITS.onSite
    ? `Le classeur est plein : ${LIMITS.onSite} projets au maximum. Retirez-en un d'abord.`
    : null;
}

/** Colonnes et valeurs SQL correspondant aux champs validés. */
function toColumns({ image, page, ...values }) {
  const columns = Object.entries(values).map(([column, value]) => [column, value, '']);
  // Le driver enverrait un tableau JavaScript comme un tableau Postgres.
  if (page) columns.push(['page', JSON.stringify(page), '']);
  if (image) {
    columns.push(
      ['image', image.data.toString('base64'), 'base64'],
      ['image_type', image.type, ''],
      ['image_hash', image.hash, '']
    );
  }
  return columns;
}

const placeholder = (encoding, n) => (encoding ? `decode($${n}, '${encoding}')` : `$${n}`);

/** Un projet qui arrive sur le site se place en tête du classeur. */
const FIRST = '(select coalesce(min(position), 0) - 1 from projects)';

export async function createProject(values) {
  const columns = toColumns({ ...values, slug: await freeSlug(values.name) });
  const { rows } = await getPool().query(
    `insert into projects (${columns.map(([name]) => name).join(', ')}, position)
     values (${columns.map(([, , encoding], i) => placeholder(encoding, i + 1)).join(', ')}, ${FIRST})
     returning ${COLUMNS}`,
    columns.map(([, value]) => value)
  );
  return withRev(rows[0]);
}

export async function updateProject(existing, values) {
  const next = { ...values };
  // L'ancre suit le nom d'un brouillon, pas celui d'un projet déjà partagé.
  if (next.name && next.name !== existing.name && !existing.on_site) {
    next.slug = await freeSlug(next.name, existing.id);
  }
  const columns = toColumns(next);
  if (columns.length === 0) return getProject(existing.id);

  const sets = columns.map(([name, , encoding], i) => `${name} = ${placeholder(encoding, i + 1)}`);
  if (next.on_site && !existing.on_site) sets.push(`position = ${FIRST}`);

  const { rows } = await getPool().query(
    `update projects set ${sets.join(', ')} where id = $${columns.length + 1}
     returning ${COLUMNS}`,
    [...columns.map(([, value]) => value), existing.id]
  );
  if (next.page) await dropUnusedImages();
  return withRev(rows[0]) ?? null;
}

/** Enregistre l'ordre du classeur, en une seule requête. */
export async function orderProjects(ids) {
  await getPool().query(
    `update projects set position = wanted.n
     from unnest($1::bigint[]) with ordinality as wanted(id, n)
     where projects.id = wanted.id and projects.position <> wanted.n`,
    [ids]
  );
  return listProjects();
}

export async function deleteProject(id) {
  const { rowCount } = await getPool().query('delete from projects where id = $1 and not on_site', [id]);
  if (rowCount > 0) await dropUnusedImages();
  return rowCount > 0;
}
