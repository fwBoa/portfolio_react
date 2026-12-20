/**
 * Met en ligne tout ce qui est enregistré : POST /api/publish
 *
 * Le build lit la base : projets, CV et notes publiées partent d'un coup.
 */
import { triggerDeploy } from './_lib/deploy.js';
import { route, fail } from './_lib/handler.js';

export default route(
  async (req, res) => {
    const deploy = await triggerDeploy();
    return deploy.triggered
      ? res.status(200).json({ ok: true })
      : fail(res, 502, `Le site n'a pas pu être relancé. ${deploy.reason}`);
  },
  { auth: true, method: 'POST' }
);
