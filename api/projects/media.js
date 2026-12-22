/**
 * Images de la page d'un projet.
 *
 *   GET  /api/projects/media?hash=   une image
 *   POST /api/projects/media         dépôt : { data } en base64 → { hash }
 *
 * Une par requête : une fonction Vercel ne reçoit que 4,5 Mo. Le projet
 * enregistré ensuite les désigne par leur empreinte.
 */
import { readImage } from '../_lib/images.js';
import { getPageImage, savePageImage } from '../_lib/page-images.js';
import { route, fail, parseBody } from '../_lib/handler.js';

export default route(
  async (req, res) => {
    if (req.method === 'GET') {
      const image = await getPageImage(String(req.query?.hash ?? ''));
      if (!image) return fail(res, 404, 'Image introuvable.');
      res.setHeader('Content-Type', image.type);
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      return res.status(200).send(image.data);
    }

    if (req.method === 'POST') {
      const { image, error } = readImage(parseBody(req)?.data);
      if (error) return fail(res, 400, error);
      const saved = await savePageImage(image);
      return saved ? res.status(201).json(saved) : fail(res, 400, 'Cette image est illisible.');
    }

    res.setHeader('Allow', 'GET, POST');
    return fail(res, 405, 'Méthode non autorisée.');
  },
  { auth: true }
);
