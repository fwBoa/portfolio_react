/**
 * Image d'un projet, brouillon compris.
 *
 * GET /api/projects/image?id=&v=
 *
 * Le site public sert ses images en fichiers statiques : cette route n'existe
 * que pour l'administration. `v` est l'empreinte de l'image : l'adresse change
 * avec elle, le navigateur peut donc la garder.
 */
import { getProjectImage } from '../_lib/projects-admin.js';
import { route, fail, queryId } from '../_lib/handler.js';

export default route(
  async (req, res) => {
    const id = queryId(req);
    const image = id && (await getProjectImage(id));
    if (!image) return fail(res, 404, 'Image introuvable.');

    res.setHeader('Content-Type', image.type);
    if (req.query.v) res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    return res.status(200).send(image.data);
  },
  { auth: true, method: 'GET' }
);
