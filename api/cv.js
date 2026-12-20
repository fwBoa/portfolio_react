/**
 * CV téléchargeable — administration.
 *
 *   GET /api/cv          nom, taille et date du CV enregistré (null : celui du dépôt)
 *   GET /api/cv?file=1   le PDF enregistré
 *   PUT /api/cv          remplacement : { name, data } (PDF en base64)
 *
 * Le site le sert à une adresse fixe, /cv.pdf, après la mise en ligne.
 */
import { readSiteFile } from '../src/lib/files.js';
import { LIMITS } from '../src/lib/project-format.js';
import { getFileInfo, saveFile } from './_lib/files-admin.js';
import { route, fail, parseBody } from './_lib/handler.js';

export default route(
  async (req, res) => {
    if (req.method === 'GET' && req.query?.file) {
      const data = await readSiteFile('cv');
      if (!data) return fail(res, 404, 'Aucun CV enregistré.');
      res.setHeader('Content-Type', 'application/pdf');
      return res.status(200).send(data);
    }

    if (req.method === 'GET') return res.status(200).json({ cv: await getFileInfo('cv') });

    if (req.method === 'PUT') {
      const body = parseBody(req);
      const data = Buffer.from(String(body?.data ?? ''), 'base64');
      // La signature, et non l'extension : c'est ce que téléchargeront les visiteurs.
      if (data.subarray(0, 5).toString('latin1') !== '%PDF-') {
        return fail(res, 400, 'Ce fichier n’est pas un PDF.');
      }
      if (data.length > LIMITS.cv) return fail(res, 400, 'Ce PDF est trop lourd : 3 Mo au maximum.');
      const name = String(body.name ?? '').trim().slice(0, 120) || 'cv.pdf';
      return res.status(200).json({ cv: await saveFile('cv', name, data) });
    }

    res.setHeader('Allow', 'GET, PUT');
    return fail(res, 405, 'Méthode non autorisée.');
  },
  { auth: true }
);
