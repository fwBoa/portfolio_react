/**
 * Projets — administration.
 *
 *   GET    /api/projects       liste (brouillons compris)
 *   GET    /api/projects?id=   un projet, texte long inclus
 *   POST   /api/projects       création
 *   PATCH  /api/projects?id=   mise à jour des champs fournis
 *   PUT    /api/projects       ordre du classeur : { order: [ids] }
 *   DELETE /api/projects?id=   suppression d'un brouillon
 *
 * Rien de tout cela ne change le site : c'est `/api/publish` qui le
 * reconstruit, une fois tous les changements faits.
 */
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  orderProjects,
  refusalForSite,
  updateProject,
  validateProjectInput,
} from '../_lib/projects-admin.js';
import { route, fail, parseBody, queryId } from '../_lib/handler.js';

export default route(
  async (req, res) => {
    const id = queryId(req);
    if (req.query?.id !== undefined && id === null) {
      return fail(res, 400, 'Identifiant invalide.');
    }

    if (req.method === 'GET' && !id) {
      return res.status(200).json({ projects: await listProjects() });
    }

    if (req.method === 'PUT') {
      const order = parseBody(req)?.order;
      if (!Array.isArray(order) || !order.every((n) => Number.isInteger(Number(n)))) {
        return fail(res, 400, 'Ordre invalide.');
      }
      return res.status(200).json({ projects: await orderProjects(order.map(Number)) });
    }

    const body = ['POST', 'PATCH'].includes(req.method) ? parseBody(req) : {};
    if (!body) return fail(res, 400, 'Corps de requête illisible.');

    if (req.method === 'POST') {
      const { errors, values } = validateProjectInput({ ...body, name: body.name ?? '' });
      const refusal = errors[0] ?? (await refusalForSite(null, values));
      if (refusal) return fail(res, 400, refusal);
      return res.status(201).json({ project: await createProject(values) });
    }

    if (!['GET', 'PATCH', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST, PATCH, PUT, DELETE');
      return fail(res, 405, 'Méthode non autorisée.');
    }

    const existing = id && (await getProject(id));
    if (!existing) return fail(res, 404, 'Projet introuvable.');

    if (req.method === 'PATCH') {
      const { errors, values } = validateProjectInput(body);
      const refusal = errors[0] ?? (await refusalForSite(existing, values));
      if (refusal) return fail(res, 400, refusal);
      return res.status(200).json({ project: await updateProject(existing, values) });
    }

    if (req.method === 'DELETE') {
      return (await deleteProject(id))
        ? res.status(200).json({ ok: true })
        : fail(res, 400, 'Retirez le projet du site avant de le supprimer.');
    }

    return res.status(200).json({ project: existing });
  },
  { auth: true }
);
