/**
 * Lecture d'une image envoyée par l'administration.
 *
 * Le type vient de ses premiers octets, et non de ce qu'annonce le client.
 */
import { createHash } from 'node:crypto';
import { LIMITS } from '../../src/lib/project-format.js';

function imageType(data) {
  if (data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP')
    return 'image/webp';
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg';
  if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  return null;
}

/** `{ image: { type, data, hash } }`, ou `{ error }` en clair. */
export function readImage(base64) {
  const data = Buffer.from(String(base64 ?? ''), 'base64');
  const type = imageType(data);
  if (!type) return { error: 'Cette image est illisible. Formats acceptés : WebP, JPEG, PNG.' };
  if (data.length > LIMITS.image) return { error: 'Cette image est trop lourde.' };
  return { image: { type, data, hash: createHash('sha256').update(data).digest('hex') } };
}
